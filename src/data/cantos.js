// =====================================================================
// CANTOS INCLUIDOS (ninguno). Vacío: los cantos los agrega el equipo desde la app (Agregar canto nuevo).
//
//  id         texto único sin espacios ni acentos (ej. 'hazme-bendicion')
//  titulo     título
//  autor      autor o grupo (opcional)
//  secciones  ids de src/data/secciones.js: ['misa', 'adoracion', ...]
//  tono       tono original: 'La', 'Sol', 'Rem'... (o 'A', 'G', 'Em')
//  letra      texto con los acordes en la línea de arriba, alineados (como en tu app)
//  partitura  [] o lista de páginas:
//               { tipo: 'imagen',   fuente: '/partituras/mi-canto-1.png' }
//               { tipo: 'pdf',      fuente: '/partituras/mi-canto.pdf' }
//               { tipo: 'musicxml', fuente: '/partituras/mi-canto.musicxml' }
//               { tipo: 'abc',      fuente: 'X:1\nK:C\nCDEF|' }
//             (archivos dentro de public/partituras/). Las fotos que agregues desde
//             la app se guardan en el navegador y no necesitan estar aquí.
// =====================================================================

const L = (...lineas) => lineas.join('\n');

export const cantosBase = [];
