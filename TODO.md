# Pendientes

- [x] Registrar `WHATSAPP_APP_SECRET` en los secretos de Supabase (validez aún no comprobada).
- [x] Registrar `WHATSAPP_ACCESS_TOKEN` en los secretos de Supabase (validez aún no comprobada).
- [ ] Configurar en Meta el webhook `https://rfmtfyrlidtpbugsjrwg.supabase.co/functions/v1/whatsapp-webhook`, usando el valor local de `WHATSAPP_VERIFY_TOKEN` y suscribirse al evento `messages`.
- [x] Agregar créditos de API a la organización de OpenAI asociada a la clave; la conexión ya responde.
- [x] Desplegar la corrección de validación de `whatsapp-ai` y comprobar que OpenAI genere una respuesta en producción.
- [ ] Ajustar y probar la instrucción de una sola pregunta: la prueba solicitó varios datos en un mensaje.
- [ ] Probar de extremo a extremo la recepción de un mensaje de WhatsApp, la respuesta de IA y su entrega al remitente.
- [ ] Probar duplicados, reintentos y el procedimiento para resolver entregas `uncertain` sin enviar respuestas duplicadas.
- [ ] Configurar alertas para trabajos `failed`, `uncertain` y mensajes acumulados en la cola.
- [ ] Definir y programar la política de retención de conversaciones y datos personales.
