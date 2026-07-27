# Mecanikall AI para WhatsApp

Agente de pre-diagnóstico automotriz para WhatsApp, implementado con Supabase Edge Functions, OpenAI y WhatsApp Cloud API de Meta.

El agente recopila los datos del vehículo paso a paso, identifica riesgos, entrega posibles causas y costos orientativos en MXN, y recomienda talleres verificados. No sustituye una inspección física.

## Arquitectura

```text
Cliente de WhatsApp
        │
        ▼
Meta WhatsApp Cloud API ──► whatsapp-webhook
                                  │
                                  ├──► PostgreSQL: whatsapp_messages
                                  │
                                  ▼
                            whatsapp-ai ──► OpenAI
                                  │
                                  ▼
Meta WhatsApp Cloud API ◄── respuesta al cliente
```

## Contenido

- `system_prompt.txt`: prompt completo y ejemplo de conversación.
- `supabase/functions/whatsapp-ai`: agente, validación de historial y respuesta JSON.
- `supabase/functions/whatsapp-webhook`: webhook seguro de Meta, envío de mensajes y persistencia.
- `supabase/migrations`: tabla de historial conversacional.

## Requisitos

- Cuenta y proyecto de [Supabase](https://supabase.com/).
- [Supabase CLI](https://supabase.com/docs/guides/cli).
- [Deno](https://deno.com/) 2 o superior.
- Una clave de API de OpenAI con acceso al modelo configurado.
- Una app de Meta con producto **WhatsApp** y acceso a WhatsApp Cloud API.
- Un número de teléfono de WhatsApp asociado a la app de Meta.

## 1. Preparar Supabase

Inicia sesión y vincula el directorio a tu proyecto:

```bash
supabase login
supabase link --project-ref TU_PROJECT_REF
```

Aplica la migración que crea la tabla de historial:

```bash
supabase db push
```

## 2. Configurar secretos

Genera un token de verificación largo y aleatorio. Después configura todos los secretos en Supabase:

```bash
supabase secrets set \
  OPENAI_API_KEY='tu-clave-openai' \
  OPENAI_MODEL='gpt-4o' \
  WHATSAPP_VERIFY_TOKEN='un-secreto-largo-y-unico' \
  WHATSAPP_APP_SECRET='app-secret-de-meta' \
  WHATSAPP_ACCESS_TOKEN='token-permanente-de-meta' \
  SUPABASE_SERVICE_ROLE_KEY='tu-service-role-key'
```

Variables opcionales:

```bash
supabase secrets set \
  WHATSAPP_GRAPH_VERSION='v22.0' \
  ALLOWED_ORIGINS='https://tu-panel.example.com'
```

No agregues estas claves a Git ni las expongas en una aplicación móvil o web. `SUPABASE_SERVICE_ROLE_KEY` tiene privilegios administrativos y solo debe existir dentro de Edge Functions.

## 3. Desplegar las funciones

```bash
supabase functions deploy whatsapp-ai --no-verify-jwt
supabase functions deploy whatsapp-webhook --no-verify-jwt
```

`whatsapp-webhook` valida las solicitudes con la firma HMAC de Meta. El agente no está abierto directamente a usuarios: el webhook lo invoca con la clave de servicio.

## 4. Configurar Meta WhatsApp Cloud API

En **Meta for Developers → Tu app → WhatsApp → Configuration**:

1. En *Callback URL*, usa:

   ```text
   https://TU_PROJECT_REF.supabase.co/functions/v1/whatsapp-webhook
   ```

2. En *Verify token*, escribe exactamente el valor usado en `WHATSAPP_VERIFY_TOKEN`.
3. Guarda la configuración y completa la validación.
4. Suscríbete al campo **messages**.
5. Copia desde Meta los valores de `App Secret`, `Access Token` y configura los secretos del paso 2.

Meta hará una solicitud `GET` de verificación. Después enviará cada mensaje entrante por `POST`, firmado en el encabezado `X-Hub-Signature-256`.

## 5. Probar el agente sin Meta

Puedes probar primero la función de IA con el endpoint de Supabase:

```bash
curl -X POST 'https://TU_PROJECT_REF.supabase.co/functions/v1/whatsapp-ai' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer TU_SERVICE_ROLE_KEY' \
  --data '{
    "sessionId": "wa_52_5512345678",
    "messages": [
      { "role": "user", "content": "Mi coche hace un rechinido al frenar" }
    ]
  }'
```

La respuesta contiene:

```json
{
  "reply": "Texto listo para enviar por WhatsApp",
  "phase": "collecting",
  "missingFields": ["vehicle", "powertrain", "symptom", "mobility"],
  "urgency": null,
  "shouldOfferWorkshop": false
}
```

Cuando el agente tenga vehículo, síntoma y movilidad, `phase` será `diagnosis` y añadirá el disclaimer obligatorio.

## Desarrollo local

Valida los tipos antes de desplegar:

```bash
deno check supabase/functions/whatsapp-ai/index.ts supabase/functions/whatsapp-webhook/index.ts
```

Para servir funciones localmente, consulta los secretos locales mediante un archivo `.env` que no se incluya en Git:

```bash
supabase functions serve --env-file .env.local
```

Ejemplo de `.env.local`:

```dotenv
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4o
WHATSAPP_VERIFY_TOKEN=...
WHATSAPP_APP_SECRET=...
WHATSAPP_ACCESS_TOKEN=...
SUPABASE_SERVICE_ROLE_KEY=...
```

## Seguridad y operación

- El webhook acepta solo eventos firmados por Meta.
- Los mensajes de Meta se deduplican por `wa_message_id` para evitar respuestas repetidas.
- Se conservan los últimos 12 mensajes para limitar costo y contexto enviado al modelo.
- La información de chat puede incluir datos personales. Define una política de retención y elimina o anonimiza historiales conforme a tu aviso de privacidad y regulación aplicable.
- Antes de producción, usa un token de sistema/permanente de Meta y rota las credenciales periódicamente.
- Para alto volumen, pasa el procesamiento a una cola: Meta espera una respuesta rápida al webhook y puede reintentar solicitudes que fallen.
- Monitorea errores y costos de OpenAI y configura alertas en Supabase/Meta.

## Flujo de conversación

1. Marca, modelo y año.
2. Motor o transmisión, si el conductor lo conoce.
3. Síntoma y contexto.
4. Si el vehículo rueda seguro o está varado.
5. Posibles causas, urgencia, rango de costo y conexión con taller.

El diagnóstico siempre es orientativo y termina con: “Este es un pre-diagnóstico basado en IA. Requiere inspección física con escáner por un técnico certificado.”
