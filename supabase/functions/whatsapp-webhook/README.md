# Webhook de WhatsApp Cloud API

## 1. Aplicar la migración

```bash
supabase db push
```

## 2. Configurar secretos

```bash
supabase secrets set \
  WHATSAPP_VERIFY_TOKEN='un-secreto-largo-y-unico' \
  WHATSAPP_APP_SECRET='app-secret-de-meta' \
  WHATSAPP_ACCESS_TOKEN='token-permanente-de-meta' \
  SUPABASE_SERVICE_ROLE_KEY='tu-service-role-key' \
  OPENAI_API_KEY='tu-clave-openai'
```

`SUPABASE_URL` existe automáticamente en Edge Functions. Si tu entorno no la inyecta, defínela también como secreto. No expongas nunca `SUPABASE_SERVICE_ROLE_KEY` en cliente, frontend ni repositorio.

## 3. Desplegar ambas funciones

```bash
supabase functions deploy whatsapp-ai --no-verify-jwt
supabase functions deploy whatsapp-webhook --no-verify-jwt
```

## 4. Configurar Meta

En *Meta for Developers → WhatsApp → Configuration* registra:

- Callback URL: `https://<PROJECT_REF>.supabase.co/functions/v1/whatsapp-webhook`
- Verify token: el mismo valor de `WHATSAPP_VERIFY_TOKEN`.
- Suscripción: `messages`.

Meta firma cada POST con `X-Hub-Signature-256`; la función la valida antes de leer el evento. Solo procesa mensajes de texto entrantes y descarta reintentos duplicados mediante el ID de mensaje de Meta.
