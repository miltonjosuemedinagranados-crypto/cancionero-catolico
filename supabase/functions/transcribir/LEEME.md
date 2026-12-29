# Activar "Transcribir foto con IA" (gratis, con Gemini)

1. Entra a aistudio.google.com/apikey con tu cuenta Google y toca "Crear clave de API". No pide tarjeta.
2. Supabase -> Edge Functions -> Secrets -> agrega `GEMINI_API_KEY` con esa clave.
3. Supabase -> Edge Functions -> Deploy a new function (editor del panel) -> nombre `transcribir` -> pega `index.ts`.
4. En la función, desactiva "Verify JWT" y despliega.

El plan gratis tiene límite diario. La transcripción no es perfecta: revisa y corrige el ABC.
