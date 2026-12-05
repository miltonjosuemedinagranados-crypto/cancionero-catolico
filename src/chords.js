// Acordes: detección de líneas de acordes, transposición y notación Do Re Mi <-> ABC.
const LAT = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const AME = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const BASE = [0, 2, 4, 5, 7, 9, 11];

const SOST = {
  latino: ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'],
  americano: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
};
const BEM = {
  latino: ['Do', 'Reb', 'Re', 'Mib', 'Mi', 'Fa', 'Solb', 'Sol', 'Lab', 'La', 'Sib', 'Si'],
  americano: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'],
};

const SUF =
  '(?:(?:m(?:aj|in)?|M|dim|aug|sus|add|\\+|°|º|ø|-)?(?:[0-9]{1,2})?' +
  '(?:(?:sus|add|maj|m|dim|aug)[0-9]{0,2}|[#b][0-9]{1,2}|\\([^)]*\\)|\\+)*)';
const ROOT = '(Do|Re|Mi|Fa|Sol|La|Si|[A-G])';
const ACC = '([#b♯♭]?)';
const RE = new RegExp('^' + ROOT + ACC + '(' + SUF + ')(?:/' + ROOT + ACC + ')?$');

const esBemol = (a) => a === 'b' || a === '♭';
const idxRaiz = (r) => {
  const i = LAT.indexOf(r);
  return i >= 0 ? i : AME.indexOf(r);
};
const pc = (r, a) => (BASE[idxRaiz(r)] + (a === '#' || a === '♯' ? 1 : esBemol(a) ? -1 : 0) + 12) % 12;
const mod12 = (n) => ((n % 12) + 12) % 12;

export function parseAcorde(t) {
  const m = RE.exec(t);
  if (!m) return null;
  return {
    raiz: pc(m[1], m[2]),
    bem: esBemol(m[2]),
    suf: m[3] || '',
    bajo: m[4] ? pc(m[4], m[5]) : null,
    bemBajo: esBemol(m[5]),
  };
}

export function formatear(a, semitonos, notacion) {
  const n = notacion === 'americano' ? 'americano' : 'latino';
  const nom = (pcv, bem) => (bem ? BEM[n] : SOST[n])[mod12(pcv + semitonos)];
  return nom(a.raiz, a.bem) + a.suf + (a.bajo !== null ? '/' + nom(a.bajo, a.bemBajo) : '');
}

export function esLineaAcordes(linea) {
  const t = linea.trim();
  if (!t) return false;
  const toks = t.split(/\s+/);
  return toks.some((x) => RE.test(x)) && toks.every((x) => RE.test(x) || /^[|:()x0-9\-–]+$/.test(x));
}

// Cambia los acordes de una línea conservando la alineación de las columnas.
export function transponerLinea(linea, semitonos, notacion) {
  let out = '';
  let pos = 0;
  let shift = 0;
  const re = /\S+/g;
  let m;
  while ((m = re.exec(linea))) {
    const gap = linea.slice(pos, m.index);
    const a = parseAcorde(m[0]);
    const nuevo = a ? formatear(a, semitonos, notacion) : m[0];
    const ng = Math.max(m.index === 0 ? 0 : 1, gap.length - shift);
    out += ' '.repeat(ng) + nuevo;
    shift += ng - gap.length + (nuevo.length - m[0].length);
    pos = m.index + m[0].length;
  }
  return out;
}

export function transponerTono(tono, semitonos, notacion) {
  if (!tono) return '';
  const a = parseAcorde(tono.trim());
  return a ? formatear(a, semitonos, notacion) : tono;
}

// ---- Funciones de transposición ampliadas ----
export const nombresNotas = (notacion) => (notacion === 'americano' ? SOST.americano : SOST.latino);

// Instrumentos transpositores: semitonos que se suben en la partitura escrita respecto al sonido real.
export const INSTRUMENTOS = [
  { id: 'c', nombre: 'En Do', detalle: 'voz, guitarra, piano, flauta, violín', semis: 0 },
  { id: 'bb', nombre: 'Si♭', detalle: 'trompeta, clarinete, saxo tenor', semis: 2 },
  { id: 'eb', nombre: 'Mi♭', detalle: 'saxo alto', semis: 9 },
  { id: 'f', nombre: 'Fa', detalle: 'corno francés', semis: 7 },
];

// Raíz (0-11) y sufijo de un tono ("Lam" -> {raiz: 9, suf: 'm'}); null si no se entiende.
export function infoTono(tono) {
  const a = tono ? parseAcorde(tono.trim()) : null;
  return a ? { raiz: a.raiz, suf: a.suf } : null;
}

// Semitonos (entre -5 y 6) para llevar un tono a otra raíz.
export function semitonosHacia(tono, raizDestino) {
  const i = infoTono(tono);
  if (!i) return 0;
  const d = mod12(raizDestino - i.raiz);
  return d > 6 ? d - 12 : d;
}

export const raizTransportada = (tono, semitonos) => {
  const i = infoTono(tono);
  return i ? mod12(i.raiz + semitonos) : null;
};
