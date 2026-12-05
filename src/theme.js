import { Platform } from 'react-native';

// Identidad Coro Laetare: azul marino #142B45, dorado #B8955A, negro #17191C, crema #F7F4EE, gris #68717A
export const c = {
  bg: '#142B45',
  deep: '#17191C',
  card: '#1C3858',
  card2: '#244669',
  border: '#2F4F74',
  text: '#F7F4EE',
  muted: '#A9B3BF', // gris de la marca (#68717A) aclarado para que se lea sobre el azul
  gris: '#68717A',
  gold: '#B8955A',
  onGold: '#142B45',
  danger: '#E5645A',
};

// Cormorant Garamond (títulos) y Montserrat (texto) — se cargan desde Google Fonts en App.js
export const serif = Platform.select({
  web: "'Cormorant Garamond', Georgia, 'Times New Roman', serif",
  default: 'serif',
});
export const sans = Platform.select({
  web: "Montserrat, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  default: undefined,
});
export const mono = Platform.select({ web: '"Courier New", Courier, monospace', default: 'monospace' });

export const MAXW = 900;
export const pagina = { width: '100%', maxWidth: MAXW, alignSelf: 'center' };
