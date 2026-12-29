# Activar "Transcribir foto con IA"

1. En console.anthropic.com crea una API key y carga un poco de saldo (cada foto cuesta centavos).
2. Supabase → Edge Functions → Secrets → agrega `ANTHROPIC_API_KEY` con esa clave.
3. Supabase → Edge Functions → Deploy a new function (editor en el panel) → nombre `transcribir` → pega `index.ts`.
4. En la función, desactiva "Verify JWT" y despliega.

La transcripción de fotos no es perfecta: siempre revisa y corrige el ABC.
