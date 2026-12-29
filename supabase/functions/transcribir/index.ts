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
    const key = Deno.env.get('ANTHROPIC_API_KEY');
    if (!key) return resp({ error: 'Falta el secreto ANTHROPIC_API_KEY.' }, 500);

    const contenido: unknown[] = imagenes.map((b: string) => ({
      type: 'image',
      source: { type: 'base64', media_type: 'image/jpeg', data: b },
    }));
    contenido.push({
      type: 'text',
      text:
        'Transcribe esta partitura a notación ABC (abcjs). Reglas: incluye X:1, T: (título si se ve), M:, L:, Q: si aparece, K: (tono). ' +
        'Pon los acordes entre comillas antes de la nota, p. ej. "Am"C2. Pon la letra en líneas w: debajo de cada pentagrama. ' +
        'Si hay varias páginas, continúa en un solo tune. Si hay varias voces, transcribe solo la melodía principal (voz superior). ' +
        'No inventes lo que no se vea. Responde ÚNICAMENTE con el ABC, sin explicaciones ni bloques de código.',
    });
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 4000, messages: [{ role: 'user', content: contenido }] }),
    });
    const d = await r.json();
    if (!r.ok) return resp({ error: (d && d.error && d.error.message) || 'Error de la IA.' }, 502);
    let abc = ((d.content || []).find((x: { type: string }) => x.type === 'text') || {}).text || '';
    abc = abc.replace(/^```[a-z]*\n?/i, '').replace(/```\s*$/, '').trim();
    return resp({ abc });
  } catch (e) {
    return resp({ error: String((e as Error).message || e) }, 500);
  }
});
