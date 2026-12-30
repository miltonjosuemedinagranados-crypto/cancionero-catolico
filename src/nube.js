// Cliente mínimo de Supabase con fetch (sin dependencias): sesión, REST, RPC y Storage.
import { SUPABASE_URL as URL_BASE, SUPABASE_KEY as KEY } from './config';

// Identificador sencillo: correo, teléfono o nombre de usuario. Teléfono y usuario se guardan
// internamente como un correo "cc.<dato>@gmail.com" (Supabase exige formato de correo y dominio real).
export function identificador(texto) {
  const t = (texto || '').trim().toLowerCase();
  if (t.includes('@')) return t;
  const solo = t.replace(/[^a-z0-9]/g, '');
  const digitos = t.replace(/[\s()+-]/g, '');
  return 'cc.' + (/^\d{6,}$/.test(digitos) ? digitos : solo) + '@gmail.com';
}
export const verIdentificador = (email) => {
  const m = /^cc\.(.+)@gmail\.com$/.exec(email || '');
  return m ? m[1] : email;
};

const CLAVE_SESION = 'cc_sesion';
let sesion = null;
try {
  sesion = JSON.parse(localStorage.getItem(CLAVE_SESION) || 'null');
} catch (e) {}

const oyentes = new Set();
export const alCambiarSesion = (f) => {
  oyentes.add(f);
  return () => oyentes.delete(f);
};
function fijarSesion(s) {
  sesion = s;
  try {
    if (s) localStorage.setItem(CLAVE_SESION, JSON.stringify(s));
    else localStorage.removeItem(CLAVE_SESION);
  } catch (e) {}
  oyentes.forEach((f) => f(s));
}
export const sesionActual = () => sesion;

const traducir = (msg) => {
  const m = (msg || '').toLowerCase();
  if (m.includes('invalid login')) return 'Correo o contraseña incorrectos.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Ese correo, teléfono o usuario ya está registrado. Inicia sesión.';
  if (m.includes('password') && m.includes('6')) return 'La contraseña debe tener al menos 6 caracteres.';
  if (m.includes('valid email') || m.includes('invalid email')) return 'Escribe un correo, un teléfono (solo números) o un usuario sin espacios.';
  if (m.includes('código inv') || m.includes('codigo inv')) return 'Ese código de invitación no existe.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'Sin conexión con el servidor. Revisa tu internet.';
  return msg || 'Ocurrió un error.';
};

async function pedir(ruta, { metodo = 'GET', cuerpo, cabeceras = {}, token, crudo } = {}) {
  let r;
  try {
    r = await fetch(URL_BASE + ruta, {
      method: metodo,
      headers: {
        apikey: KEY,
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(cuerpo !== undefined && !(cuerpo instanceof Blob) ? { 'Content-Type': 'application/json' } : {}),
        ...cabeceras,
      },
      body: cuerpo === undefined ? undefined : cuerpo instanceof Blob ? cuerpo : JSON.stringify(cuerpo),
    });
  } catch (e) {
    throw new Error(traducir(e.message));
  }
  if (crudo && r.ok) return r;
  const txt = await r.text();
  let dato = null;
  try {
    dato = txt ? JSON.parse(txt) : null;
  } catch (e) {}
  if (!r.ok) {
    const msg = dato && (dato.msg || dato.message || dato.error_description || dato.error || dato.hint);
    const err = new Error(traducir(msg || 'Error ' + r.status));
    err.status = r.status;
    throw err;
  }
  return dato;
}

const aSesion = (d) => ({
  access_token: d.access_token,
  refresh_token: d.refresh_token,
  expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
  user: { id: d.user.id, email: d.user.email },
});

export async function registrar(texto, password) {
  const email = identificador(texto);
  const d = await pedir('/auth/v1/signup', { metodo: 'POST', cuerpo: { email, password } });
  if (!d || !d.access_token) throw new Error('Tu cuenta se creó, pero Supabase pide confirmar el correo. Desactiva "Confirm email" en Authentication → Sign In / Providers → Email.');
  fijarSesion(aSesion(d));
}

export async function entrar(texto, password) {
  const email = identificador(texto);
  const d = await pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email, password } });
  fijarSesion(aSesion(d));
}

export function salir() {
  fijarSesion(null);
}

async function tokenValido() {
  if (!sesion) throw new Error('Inicia sesión.');
  if (sesion.expires_at - Math.floor(Date.now() / 1000) < 60) {
    try {
      const d = await pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: sesion.refresh_token } });
      fijarSesion(aSesion(d));
    } catch (e) {
      if (e.status === 400 || e.status === 401) fijarSesion(null);
      throw e;
    }
  }
  return sesion.access_token;
}

export async function rest(ruta, opc = {}) {
  return pedir('/rest/v1' + ruta, { ...opc, token: await tokenValido() });
}
export const rpc = (nombre, args) => rest('/rpc/' + nombre, { metodo: 'POST', cuerpo: args || {} });

export async function subirFoto(ruta, blob) {
  await pedir('/storage/v1/object/fotos/' + ruta, {
    metodo: 'POST',
    cuerpo: blob,
    cabeceras: { 'Content-Type': blob.type || 'application/octet-stream', 'x-upsert': 'true' },
    token: await tokenValido(),
  });
}
export async function bajarFoto(ruta) {
  const r = await pedir('/storage/v1/object/authenticated/fotos/' + ruta, { token: await tokenValido(), crudo: true });
  return r.blob();
}
export async function borrarFotos(rutas) {
  if (!rutas.length) return;
  await pedir('/storage/v1/object/fotos', { metodo: 'DELETE', cuerpo: { prefixes: rutas }, token: await tokenValido() });
}

// Transcribe fotos de partitura a ABC con la función "transcribir" (Edge Function de Supabase + IA).
export async function transcribir(imagenes) {
  const token = await tokenValido();
  let r;
  try {
    r = await fetch(URL_BASE + '/functions/v1/transcribir', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ imagenes }),
    });
  } catch (e) {
    throw new Error('No se pudo contactar la transcripción (tardó demasiado o la función no está activa). Prueba con una sola foto, más pequeña, o inténtalo en un minuto.');
  }
  const txt = await r.text();
  let d = null;
  try { d = JSON.parse(txt); } catch (e) {}
  if (r.status === 404) throw new Error('La transcripción con IA aún no está activada. Pídele al administrador que siga los pasos de supabase/functions/transcribir/LEEME.md.');
  if (!r.ok) throw new Error((d && (d.error || d.message)) || 'No se pudo transcribir (' + r.status + ').');
  return d.abc;
}
