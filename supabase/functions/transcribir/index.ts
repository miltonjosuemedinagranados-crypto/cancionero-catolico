// Edge Function "transcribir": foto de partitura -> texto ABC (usa la API de Anthropic).
// Desactiva "Verify JWT" en la función: aquí se valida la sesión a mano.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resp = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY') || req.headers.get('apikey') || '';
    const auth = req.headers.get('Authorization') || '';
    const u = await fetch(url + '/auth/v1/user', { headers: { apikey: anon, Authorization: auth } });
    if (!u.ok) return resp({ error: 'Inicia sesión para usar la transcripción.' }, 401);

    const { imagenes } = await req.json();
    if (!Array.isArray(imagenes) || !imagenes.length || imagenes.length > 4) return resp({ error: 'Envía de 1 a 4 imágenes.' }, 400);
    const key = Deno.env.get('GEMINI_API_KEY');
    if (!key) return resp({ error: 'Falta el secreto GEMINI_API_KEY.' }, 500);

    const partes: unknown[] = imagenes.map((b: string) => ({ inline_data: { mime_type: 'image/jpeg', data: b } }));
    partes.push({
      text:
        'Transcribe esta partitura a notación ABC (abcjs). Reglas: incluye X:1, T: (título si se ve), M:, L:, Q: si aparece, K: (tono). ' +
        'Pon los acordes entre comillas antes de la nota, p. ej. "Am"C2. Pon la letra en líneas w: debajo de cada pentagrama. ' +
        'Si hay varias páginas, continúa en un solo tune. Si hay varias voces, transcribe solo la melodía principal (voz superior). ' +
        'No inventes lo que no se vea. Responde ÚNICAMENTE con el ABC, sin explicaciones ni bloques de código.',
    });
    const modelos = [Deno.env.get('GEMINI_MODEL'), 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite'].filter(Boolean) as string[];
    let d: any = null;
    let ultimoError = '';
    let saturado = false;
    const inicio = Date.now();
    for (const m of modelos) {
      if (Date.now() - inicio > 100000) break; // la función tiene un límite de tiempo; se responde antes de que se corte
      const ctl = new AbortController();
      const reloj = setTimeout(() => ctl.abort(), 45000);
      try {
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
          method: 'POST',
          signal: ctl.signal,
          headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: partes }], generationConfig: { temperature: 0.1, maxOutputTokens: 8000 } }),
        });
        const j = await r.json();
        if (r.ok) { d = j; break; }
        if (r.status === 429 || r.status === 503 || r.status === 500) saturado = true;
        ultimoError = (j && j.error && j.error.message) || ultimoError;
        if (r.status === 401 || r.status === 403) break; // clave inválida: no tiene caso seguir
      } catch (e) {
        saturado = true; // tardó demasiado o se cortó la conexión
      } finally {
        clearTimeout(reloj);
      }
    }
    if (!d) {
      return resp({ error: saturado ? 'El servicio de IA está saturado por alta demanda. Espera un minuto y vuelve a intentar.' : ultimoError || 'Error de la IA.' }, 503);
    }
    let abc = (((d.candidates || [])[0] || {}).content || {}).parts?.map((p: { text?: string }) => p.text || '').join('') || '';
    abc = abc.replace(/^```[a-z]*\n?/i, '').replace(/```\s*$/, '').trim();
    return resp({ abc });
  } catch (e) {
    return resp({ error: String((e as Error).message || e) }, 500);
  }
});
