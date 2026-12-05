// Elegir fotos (cámara o archivos) y prepararlas. Acepta cualquier formato de imagen.
const ACCEPT = 'image/*,.heic,.heif,.avif,.webp,.bmp,.gif,.tif,.tiff,.png,.jpg,.jpeg';

export function elegirImagenes({ camara = false } = {}) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = ACCEPT;
    input.multiple = !camara;
    if (camara) input.setAttribute('capture', 'environment');
    input.style.display = 'none';
    document.body.appendChild(input);
    const limpiar = () => {
      if (document.body.contains(input)) document.body.removeChild(input);
    };
    input.onchange = () => {
      const archivos = Array.from(input.files || []);
      limpiar();
      resolve(archivos);
    };
    input.addEventListener('cancel', () => {
      limpiar();
      resolve([]);
    });
    input.click();
  });
}

function cargarImg(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      res(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error('No se pudo leer la imagen'));
    };
    img.src = url;
  });
}

// Reduce fotos grandes (la cámara da 4000+ px) y las pasa a JPEG, respetando la orientación.
// Si el navegador no puede decodificar el formato (p. ej. HEIC en Chrome), guarda el archivo tal cual.
export async function prepararImagen(file, max = 2600, calidad = 0.88) {
  try {
    const bmp = typeof createImageBitmap === 'function' ? await createImageBitmap(file) : await cargarImg(file);
    const w = bmp.width || bmp.naturalWidth;
    const h = bmp.height || bmp.naturalHeight;
    const k = Math.min(1, max / Math.max(w, h));
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * k);
    cv.height = Math.round(h * k);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', calidad));
    if (blob) return blob;
  } catch (e) {}
  return file;
}

// Elegir archivos de partitura digital (.abc, .musicxml, .xml) y leerlos como texto.
export function elegirPartituraDigital() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.abc,.musicxml,.xml,text/xml,application/xml,text/plain';
    input.multiple = true;
    input.style.display = 'none';
    document.body.appendChild(input);
    const limpiar = () => {
      if (document.body.contains(input)) document.body.removeChild(input);
    };
    input.onchange = async () => {
      const archivos = Array.from(input.files || []);
      limpiar();
      const salida = [];
      for (const f of archivos) {
        const texto = await f.text();
        const nombre = f.name.toLowerCase();
        if (nombre.endsWith('.abc') || /^\s*X:\s*\d+/m.test(texto)) salida.push({ tipo: 'abc', fuente: texto });
        else if (/<score-partwise|<score-timewise/.test(texto)) salida.push({ tipo: 'musicxml', fuente: texto });
      }
      resolve(salida);
    };
    input.addEventListener('cancel', () => {
      limpiar();
      resolve([]);
    });
    input.click();
  });
}
