// Secciones de la pantalla de inicio. Las fotos van en public/secciones/ (misa.jpg, adoracion.jpg, ...).
// Si una foto no existe se muestra solo el color de fondo.
export const secciones = [
  { id: 'misa', nombre: 'Misa', color: '#B8955A', imagen: '/secciones/misa.jpg' },
  { id: 'adoracion', nombre: 'Adoración', subtitulo: 'Hora Santa y Santísimo', color: '#F7F4EE', imagen: '/secciones/adoracion.jpg' },
  { id: 'marianos', nombre: 'Marianos', color: '#8FA3BF', imagen: '/secciones/marianos.jpg' },
  { id: 'hakuna', nombre: 'Hakuna', color: '#F7F4EE', imagen: '/secciones/hakuna.jpg' },
  { id: 'alabanza', nombre: 'Alabanza', color: '#68717A', imagen: '/secciones/alabanza.jpg' },
  { id: 'otros', nombre: 'Otros cantos', color: '#8FA3BF', imagen: '/secciones/otros.jpg' },
];

export const momentosPorTipo = {
  misa: ['Entrada', 'Piedad', 'Gloria', 'Aclamación', 'Ofertorio', 'Santo', 'Cordero', 'Comunión', 'Salida'],
  adoracion: ['Exposición', 'Alabanza', 'Meditación', 'Bendición', 'Reserva'],
  otro: ['Cantos'],
};
