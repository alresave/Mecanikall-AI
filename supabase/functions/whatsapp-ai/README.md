# Mecanikall AI — Edge Function

Configura y despliega:

```bash
supabase secrets set OPENAI_API_KEY=... OPENAI_MODEL=gpt-4o
supabase functions deploy whatsapp-ai
```

El endpoint acepta un historial de una sola sesión, ordenado de antiguo a reciente. El último mensaje debe ser de usuario:

```json
{
  "sessionId": "wa_52_5512345678",
  "messages": [{ "role": "user", "content": "Mi coche rechina al frenar" }]
}
```

`reply` está listo para enviar a WhatsApp. `phase`, `urgency` y `shouldOfferWorkshop` permiten controlar el flujo. Antes de exponerlo públicamente, protege el endpoint mediante JWT o verificación de firma del proveedor de WhatsApp.
