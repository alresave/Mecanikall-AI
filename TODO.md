# Pendientes · Mecanikall AI

Prioridades: **P0** atención inmediata; **P1** alta; **P2** media; **P3** futura o condicionada.

## Chat web y OpenAI

- [x] Usar OpenAI como proveedor del prediagnóstico web y desplegar `mecanikall-ai` en Supabase.
- [x] Probar en producción, mediante el servicio, una sesión anónima y una conversación de dos turnos con prediagnóstico. Falta validar visualmente el chat en un navegador.
- [ ] **P1** Probar en la interfaz web el inicio, la continuación y el reinicio de una conversación, incluidos los estados de carga y error.
- [ ] **P1** Agregar pruebas del comportamiento conversacional: una pregunta principal por mensaje, conservación del contexto, datos incompletos y advertencias ante peligro. La prueba anterior de una pregunta no cumplió consistentemente la instrucción; no asumir que ya está resuelta para el chat web.
- [ ] **P1** Verificar el control de abuso y los límites de uso del chat antes de ampliar su exposición pública.
- [ ] **P1** Definir qué datos de conversación conserva el sistema web, sus plazos de retención y el procedimiento de eliminación de acuerdo con el aviso de privacidad; implementar lo que corresponda.

## Mejoras de IA propuestas

- [ ] **P0** Corregir el borrador de ofertas para que el tiempo indique la llegada del taller al cliente. El ajuste está en los archivos locales de ambos repositorios; falta confirmarlo, subirlo, desplegar la función y comprobar el resultado en producción. La prueba anterior lo interpretó como llegada del cliente al taller.
- [ ] **P1** Validar con casos representativos las preguntas adaptadas, la especialidad orientativa y los borradores de oferta y explicación, incluidos errores y datos ausentes.
- [x] Desplegar las preguntas adaptadas, la clasificación orientativa y las acciones para redactar ofertas y explicar diagnósticos el 2026-12-13. La clasificación no asigna talleres.

- [x] Generar un resumen orientativo para el taller al crear una solicitud; conservar los datos originales y pedir al cliente autorización para incluir sus mensajes del chat.
- [ ] **P1** Validar visualmente en un ticket completo que el resumen llegue al taller, sea fiel a los datos aportados y no impida crear la solicitud cuando la IA falle.
- [ ] **P1** Adaptar las preguntas del asistente a los síntomas reportados, manteniendo advertencias de seguridad y evitando repetir datos.
- [ ] **P2** Evaluar la clasificación orientativa de fallas por especialidad y medir su utilidad antes de usarla para seleccionar talleres.
- [ ] **P3** Evaluar soporte multimodal para describir fotos y audio, sus límites, costos, privacidad y validación con talleres antes de implementarlo.
- [ ] **P3** Evaluar recomendaciones y recordatorios de mantenimiento basados en servicios registrados; definir consentimiento, canal y frecuencia antes de enviar mensajes.
- [ ] **P3** Evaluar análisis agregado de solicitudes, abandonos y tiempos de respuesta con controles de privacidad.

## Integración anterior de WhatsApp · decisión pendiente

El chat web es el canal elegido. Las funciones, la cola y la configuración de WhatsApp aún existen; no se ha verificado que estén desactivadas en producción. Conservar estos pendientes solo si se decide mantener o reactivar el canal. Si se retira, inventariar los recursos y datos antes de desactivar funciones, programación y secretos; definir la conservación de datos históricos.

- [ ] **P3** Decidir si se retira o conserva la integración de WhatsApp y documentar el estado real de sus recursos en producción.
- [ ] **P3** Si se conserva: configurar el webhook en Meta y la suscripción `messages`; validar los secretos ya registrados.
- [ ] **P3** Si se conserva: probar recepción y respuesta de extremo a extremo, duplicados, reintentos y conciliación de entregas `uncertain`.
- [ ] **P3** Si se conserva: configurar alertas para `failed`, `uncertain` y acumulación de `queued`.
- [ ] **P3** Definir la retención de los datos históricos de WhatsApp antes de programar su eliminación, tanto si el canal se conserva como si se retira.

## Antecedentes comprobados

- [x] Se registraron los secretos de WhatsApp en Supabase; su validez no se ha comprobado.
- [x] La conexión de OpenAI responde y `whatsapp-ai` se desplegó anteriormente; esto no confirma la entrega por WhatsApp.
