# Pendientes · Mecanikall AI

## Chat web y OpenAI

- [x] Usar OpenAI como proveedor del prediagnóstico web y desplegar `mecanikall-ai` en Supabase.
- [x] Probar en producción, mediante el servicio, una sesión anónima y una conversación de dos turnos con prediagnóstico. Falta validar visualmente el chat en un navegador.
- [ ] Probar en la interfaz web el inicio, la continuación y el reinicio de una conversación, incluidos los estados de carga y error.
- [ ] Agregar pruebas del comportamiento conversacional: una pregunta principal por mensaje, conservación del contexto, datos incompletos y advertencias ante peligro. La prueba anterior de una pregunta no cumplió consistentemente la instrucción; no asumir que ya está resuelta para el chat web.
- [ ] Verificar el control de abuso y los límites de uso del chat antes de ampliar su exposición pública.
- [ ] Definir qué datos de conversación conserva el sistema web, sus plazos de retención y el procedimiento de eliminación de acuerdo con el aviso de privacidad; implementar lo que corresponda.

## Mejoras de IA propuestas

- [x] Generar un resumen orientativo para el taller al crear una solicitud; conservar los datos originales y pedir al cliente autorización para incluir sus mensajes del chat.
- [ ] Validar visualmente en un ticket completo que el resumen llegue al taller, sea fiel a los datos aportados y no impida crear la solicitud cuando la IA falle.
- [ ] Adaptar las preguntas del asistente a los síntomas reportados, manteniendo advertencias de seguridad y evitando repetir datos.
- [ ] Evaluar la clasificación orientativa de fallas por especialidad y medir su utilidad antes de usarla para seleccionar talleres.
- [ ] Evaluar soporte multimodal para describir fotos y audio, sus límites, costos, privacidad y validación con talleres antes de implementarlo.
- [ ] Evaluar recomendaciones y recordatorios de mantenimiento basados en servicios registrados; definir consentimiento, canal y frecuencia antes de enviar mensajes.
- [ ] Evaluar análisis agregado de solicitudes, abandonos y tiempos de respuesta con controles de privacidad.

## Integración anterior de WhatsApp · decisión pendiente

El chat web es el canal elegido. Las funciones, la cola y la configuración de WhatsApp aún existen; no se ha verificado que estén desactivadas en producción. Conservar estos pendientes solo si se decide mantener o reactivar el canal. Si se retira, inventariar los recursos y datos antes de desactivar funciones, programación y secretos; definir la conservación de datos históricos.

- [ ] Decidir si se retira o conserva la integración de WhatsApp y documentar el estado real de sus recursos en producción.
- [ ] Si se conserva: configurar el webhook en Meta y la suscripción `messages`; validar los secretos ya registrados.
- [ ] Si se conserva: probar recepción y respuesta de extremo a extremo, duplicados, reintentos y conciliación de entregas `uncertain`.
- [ ] Si se conserva: configurar alertas para `failed`, `uncertain` y acumulación de `queued`.
- [ ] Definir la retención de los datos históricos de WhatsApp antes de programar su eliminación, tanto si el canal se conserva como si se retira.

## Antecedentes comprobados

- [x] Se registraron los secretos de WhatsApp en Supabase; su validez no se ha comprobado.
- [x] La conexión de OpenAI responde y `whatsapp-ai` se desplegó anteriormente; esto no confirma la entrega por WhatsApp.
