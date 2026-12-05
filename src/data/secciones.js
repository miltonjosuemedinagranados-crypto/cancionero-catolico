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

// Tiempos litúrgicos (segunda cuadrícula del inicio). Fotos opcionales en public/secciones/.
export const tiempos = [
  { id: 'adviento', nombre: 'Adviento', color: '#8E6BBF', imagen: '/secciones/adviento.jpg' },
  { id: 'navidad', nombre: 'Navidad', color: '#B8955A', imagen: '/secciones/navidad.jpg' },
  { id: 'cuaresma', nombre: 'Cuaresma', color: '#8E6BBF', imagen: '/secciones/cuaresma.jpg' },
  { id: 'semana-santa', nombre: 'Semana Santa', color: '#B33A3A', imagen: '/secciones/semana-santa.jpg' },
  { id: 'pascua', nombre: 'Pascua', color: '#F7F4EE', imagen: '/secciones/pascua.jpg' },
  { id: 'ordinario', nombre: 'Tiempo ordinario', color: '#5E8C6A', imagen: '/secciones/ordinario.jpg' },
];

export const todasSecciones = [...secciones, ...tiempos];

export const momentosPorTipo = {
  misa: ['Entrada', 'Piedad', 'Gloria', 'Aclamación', 'Ofertorio', 'Santo', 'Cordero', 'Comunión', 'Salida'],
  adoracion: ['Exposición', 'Alabanza', 'Meditación', 'Bendición', 'Reserva'],
  otro: ['Cantos'],
};
