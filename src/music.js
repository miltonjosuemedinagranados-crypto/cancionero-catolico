// Construye texto ABC a partir de las notas del compositor.
export const LETRAS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const COMPASES = { '4/4': 16, '3/4': 12, '2/4': 8, '6/8': 12, '3/8': 6 };
export const DURACIONES = [
  { id: 16, nombre: 'Redonda' },
  { id: 8, nombre: 'Blanca' },
  { id: 4, nombre: 'Negra' },
  { id: 2, nombre: 'Corchea' },
  { id: 1, nombre: 'Semicorchea' },
];
export const INSTRUMENTOS_MIDI = [
  { nombre: 'Piano', prog: 0 },
  { nombre: 'Órgano', prog: 19 },
  { nombre: 'Guitarra', prog: 24 },
  { nombre: 'Flauta', prog: 73 },
  { nombre: 'Violín', prog: 40 },
  { nombre: 'Coro', prog: 52 },
];
export const TONOS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Am', 'Em', 'Bm', 'F#m', 'Dm', 'Gm', 'Cm'];

const ORD_SOST = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const ORD_BEM = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
const N_ARM = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Am: 0, Em: 1, Bm: 2, 'F#m': 3, Dm: -1, Gm: -2, Cm: -3 };
// Alteraciones que impone la armadura: { F: '^', ... }
export function mapaTono(tono) {
  const n = N_ARM[tono] || 0;
  const m = {};
  if (n > 0) ORD_SOST.slice(0, n).forEach((l) => { m[l] = '^'; });
  if (n < 0) ORD_BEM.slice(0, -n).forEach((l) => { m[l] = '_'; });
  return m;
}
// Claves: base = nota diatónica (octava*7 + letra) de la línea inferior del pentagrama.
export const CLAVES = [
  { id: 'treble', nombre: 'Sol', base: 30 },
  { id: 'bass', nombre: 'Fa', base: 18 },
  { id: 'alto', nombre: 'Do (alto)', base: 24 },
  { id: 'tenor', nombre: 'Do (tenor)', base: 22 },
];

// alt: '^' sostenido, '_' bemol, '=' becuadro, '' = lo que diga la armadura
const semAlt = (n, km) => (n.alt === '^' ? 1 : n.alt === '_' ? -1 : n.alt === '=' ? 0 : km && km[n.letra] === '^' ? 1 : km && km[n.letra] === '_' ? -1 : 0);
export const midiDe = (n, km) => 12 * (n.oct + 1) + BASE[n.letra] + semAlt(n, km);

function pitchAbc(n, km) {
  const o = n.oct;
  let l = o >= 5 ? n.letra.toLowerCase() : n.letra;
  if (o >= 6) l += "'".repeat(o - 5);
  if (o <= 3) l += ','.repeat(4 - o);
  const alt = n.alt === '=' ? (km && km[n.letra] ? '=' : '') : n.alt || '';
  return alt + l;
}

const ARTIC = { stac: '.', acento: '!accent!', ferm: '!fermata!', tenuto: '!tenuto!', marc: '!marcato!' };
export const ARTICULACIONES = [
  { id: 'stac', nombre: 'Staccato' },
  { id: 'acento', nombre: 'Acento' },
  { id: 'tenuto', nombre: 'Tenuto' },
  { id: 'marc', nombre: 'Marcato' },
  { id: 'ferm', nombre: 'Calderón' },
];
export const DINAMICAS = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];

function cuerpoVoz(notas, medida, km) {
  const cuerpo = [];
  const idxs = [];
  let pos = 0;
  notas.forEach((n, k) => {
    let resto = n.dur;
    let primera = true;
    while (resto > 0) {
      const trozo = Math.min(resto, medida - pos);
      resto -= trozo;
      const ligar = n.tipo === 'n' && (resto > 0 || n.liga);
      const num = trozo === 1 ? '' : String(trozo);
      if (n.tipo === 'r') cuerpo.push('z' + num);
      else {
        const deco = primera ? (n.din ? '!' + n.din + '!' : '') + (n.art && ARTIC[n.art] ? ARTIC[n.art] : '') : '';
        cuerpo.push((primera && n.acorde ? '"' + n.acorde.replace(/"/g, '') + '"' : '') + deco + pitchAbc(n, km) + num + (ligar ? '-' : ''));
      }
      idxs.push(k);
      primera = false;
      pos += trozo;
      if (pos >= medida) {
        cuerpo.push('|');
        idxs.push(-1);
        pos = 0;
      }
    }
  });
  if (cuerpo.length && cuerpo[cuerpo.length - 1] === '|') cuerpo[cuerpo.length - 1] = '|]';
  else if (cuerpo.length) {
    cuerpo.push('|]');
    idxs.push(-1);
  } else {
    cuerpo.push('z' + medida, '|]');
    idxs.push(-1, -1);
  }
  return { cuerpo, idxs };
}

// pent: [{ clave, prog, notas: [{tipo:'n', letra, oct, alt, dur, acorde, art, din, liga} | {tipo:'r', dur}] }]
// Devuelve { abc, mapa } con mapa = [{ v, idx, ini, fin }] (posición de cada símbolo en el texto ABC).
export function construirAbcMapa({ titulo, compas, tono, bpm, pent, letra }) {
  const medida = COMPASES[compas] || 16;
  const km = mapaTono(tono);
  const lista = pent && pent.length ? pent : [{ clave: 'treble', prog: 0, notas: [] }];
  let txt = 'X:1\nT:' + (titulo || 'Sin título') + '\nM:' + compas + '\nL:1/16\nQ:1/4=' + bpm + '\n';
  if (lista.length === 2) txt += '%%score {1 2}\n';
  else if (lista.length > 2) txt += '%%score ' + lista.map((_, i) => i + 1).join(' ') + '\n';
  lista.forEach((p, i) => { txt += 'V:' + (i + 1) + ' clef=' + (p.clave || 'treble') + '\n'; });
  txt += 'K:' + tono + '\n';
  const mapa = [];
  lista.forEach((p, v) => {
    txt += 'V:' + (v + 1) + '\n%%MIDI program ' + (p.prog || 0) + '\n';
    const { cuerpo, idxs } = cuerpoVoz(p.notas || [], medida, km);
    cuerpo.forEach((t, i) => {
      if (idxs[i] >= 0) mapa.push({ v, idx: idxs[i], ini: txt.length, fin: txt.length + t.length });
      txt += t + ' ';
    });
    txt += '\n';
    if (v === 0 && letra && letra.trim()) txt += 'w: ' + letra.trim().replace(/\n+/g, ' ') + '\n';
  });
  return { abc: txt, mapa };
}
export const construirAbc = (p) => construirAbcMapa(p).abc;
