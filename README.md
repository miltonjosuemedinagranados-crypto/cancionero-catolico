# Cancionero Católico – v2 (Cantorial + Partitura + fotos)

Expo / React Native Web. Rehecho con el diseño de tu app: **Cantorial** (secciones con foto, todos los
cantos, notación ABC / Do Re Mi), **Esquemas** (Misa, Adoración, Otro), **Favoritos**, y el detalle del
canto con letra + acordes (tono ±, tamaño de letra, desplazamiento automático) y la nueva pestaña **Partitura**.

## Sin laptop (todo desde el celular)
1. Crea una cuenta en GitHub y un repositorio nuevo (privado) llamado `cancionero-catolico`.
2. En la app de Claude: Configuración → Conectores → GitHub, y da acceso a ese repositorio.
   Claude sube el proyecto (incluye `.eas/workflows/deploy.yml`).
3. En expo.dev (navegador del celular): crea un proyecto → Settings/GitHub → conecta el repositorio →
   copia el **Project ID**; debe ir en `app.json` dentro de `expo.extra.eas.projectId` (y `expo.owner` = tu usuario).
4. Cada cambio en la rama `main` se despliega solo: aparece como un *Deployment* en expo.dev con su URL `.expo.app`.
   La rama `preview` despliega una URL de prueba sin tocar producción.
5. Abre la URL en Chrome del celular y usa "Añadir a pantalla de inicio".

## Probar en local (si tienes computadora)
```bash
cd cancionero-catolico
npx expo install expo react react-dom react-native react-native-web @expo/metro-runtime @expo/vector-icons
npm install
npx expo start --web
```
Si Expo pide ajustes de versiones: `npx expo install --fix`.

## Desplegar
```bash
npx expo export --platform web
npx eas-cli deploy          # vista previa
npx eas-cli deploy --prod   # producción (cancionero-catolico.expo.app)
```
Recomendado: primero despliega como vista previa, compara con tu app y luego pasa a producción.

## Agregar cantos nuevos con fotos (desde la app)
Inicio → **Agregar canto nuevo** → título, autor, tono, secciones → **Tomar foto** (cámara del teléfono) o
**Subir imágenes** (galería/archivos; JPG, PNG, WEBP, HEIC, etc.). Cada foto es una página de la partitura;
se pueden reordenar y quitar. Opcional: pegar la letra con acordes arriba de cada verso.
En el canto, la pestaña **Partitura** muestra todas las páginas; tócalas para ampliarlas con zoom.
El lápiz ✎ del canto permite agregar partitura/letra a cualquier canto existente.

> Los cantos y fotos agregados desde la app se guardan **en ese navegador** (IndexedDB): no se
> sincronizan entre dispositivos y se pierden si borras los datos del sitio.

## Tus 241 cantos
Pega tus cantos en `src/data/cantos.js` (el formato está explicado arriba del archivo; hoy trae 3 ejemplos).
Las fotos de las secciones van en `public/secciones/` (misa.jpg, adoracion.jpg, marianos.jpg, hakuna.jpg,
alabanza.jpg, otros.jpg). Partituras ya hechas (PDF, imagen, MusicXML) van en `public/partituras/`.

## Logos
`assets/logos/`: versiones claras (`-claro.png`) para el fondo oscuro y los originales grises.
Se usan en: pantalla de inicio (splash), cabecera de Cantorial, pie de página de las listas y del canto,
icono y favicon.

## Novedades (v3)

- **Identidad Coro Laetare**: azul marino #142B45, dorado #B8955A, crema #F7F4EE; títulos en Cormorant Garamond y texto en Montserrat (se cargan de Google Fonts); logo en cabecera, splash y pie.
- **Transponer** (botón en cada canto): "Ir a tono" (12 tonos), cejilla 0‑7, instrumento transpositor (Do, Si♭, Mi♭, Fa). Afecta acordes y partituras ABC/MusicXML.
- **Partituras ABC**: reproducir (tempo 40‑200 %, bucle), metrónomo, exportar .abc / .mid / PNG / PDF.
- **Compositor** (Inicio → "Compositor de partituras", ruta /componer): compás, tonalidad, tempo, sonido, notas con duración/alteración/octava, silencios, acordes, letra, compases por línea, deshacer; se guarda como canto.
- **Importar** .abc / .musicxml desde Agregar/Editar canto.

Sin verificar aún en dispositivo real: sonido (abcjs necesita internet para los instrumentos), transposición real de abcjs/OSMD, exportar MIDI/PDF. No se puede transponer ni transcribir fotos/PDF (eso requiere reconocimiento musical con IA).

## v3.1
- Sin cantos precargados: el equipo los agrega desde la app.
- Foto/PDF: botón «Hacer transponible» → /componer/:id (referencia arriba, notas abajo o pegar código ABC).
- Aviso: los cantos se guardan en el navegador de cada persona; no se comparten entre el equipo sin un servidor.
