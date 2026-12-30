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

export const midiDe = (n) => 12 * (n.oct + 1) + BASE[n.letra] + (n.alt === '^' ? 1 : n.alt === '_' ? -1 : 0);

function pitchAbc(n) {
  const o = n.oct;
  let l = o >= 5 ? n.letra.toLowerCase() : n.letra;
  if (o >= 6) l += "'".repeat(o - 5);
  if (o <= 3) l += ','.repeat(4 - o);
  return (n.alt || '') + l;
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

// notas: [{tipo:'n', letra, oct, alt, dur, acorde, art, din, liga} | {tipo:'r', dur}]
// Devuelve { abc, mapa } donde mapa = [{ idx, ini }] (posición de cada símbolo dentro del texto ABC).
export function construirAbcMapa({ titulo, compas, tono, bpm, notas, letra, programa }) {
  const medida = COMPASES[compas] || 16;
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
        cuerpo.push((primera && n.acorde ? '"' + n.acorde.replace(/"/g, '') + '"' : '') + deco + pitchAbc(n) + num + (ligar ? '-' : ''));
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
  }
  const cab = ['X:1', 'T:' + (titulo || 'Sin título'), 'M:' + compas, 'L:1/16', 'Q:1/4=' + bpm, '%%MIDI program ' + (programa || 0), 'K:' + tono];
  const encabezado = cab.join('\n') + '\n';
  const mapa = [];
  let off = encabezado.length;
  cuerpo.forEach((t, i) => {
    if (idxs[i] >= 0) mapa.push({ idx: idxs[i], ini: off });
    off += t.length + 1;
  });
  let abc = encabezado + (cuerpo.length ? cuerpo.join(' ') : 'z' + medida + ' |]');
  if (letra && letra.trim()) abc += '\nw: ' + letra.trim().replace(/\n+/g, ' ');
  return { abc, mapa };
}
export const construirAbc = (p) => construirAbcMapa(p).abc;
