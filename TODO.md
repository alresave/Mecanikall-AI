# Pendientes · Mecanikall AI

> Actualización 2026-12-17: el código vigente de la función web y sus pendientes se mantienen en el repositorio **Mecanikall**. Esta copia de `mecanikall-ai` quedó desactualizada y no debe desplegarse. Se eligió retirar el bot y la API de WhatsApp; el contacto manual entre cliente y taller se conserva.

Prioridades: **P0** atención inmediata; **P1** alta; **P2** media; **P3** futura o condicionada.

## Chat web y OpenAI

- [x] Usar OpenAI como proveedor del prediagnóstico web y desplegar `mecanikall-ai` en Supabase.
- [x] Probar en producción, mediante el servicio, una sesión anónima y una conversación de dos turnos con prediagnóstico. Falta validar visualmente el chat en un navegador.
- [ ] **P1** Validar visualmente el estado de error del chat web. El 2026-12-15 se validaron inicio, dos turnos, carga y reinicio en la versión publicada y se corrigieron los formularios.
- [ ] **P1** Agregar pruebas del comportamiento conversacional: una pregunta principal por mensaje, conservación del contexto, datos incompletos y advertencias ante peligro. La prueba anterior de una pregunta no cumplió consistentemente la instrucción; no asumir que ya está resuelta para el chat web.
- [ ] **P1** Verificar el control de abuso y los límites de uso del chat antes de ampliar su exposición pública.
- [ ] **P1** Definir qué datos de conversación conserva el sistema web, sus plazos de retención y el procedimiento de eliminación de acuerdo con el aviso de privacidad; implementar lo que corresponda.

## Mejoras de IA propuestas

- [x] Corregir y desplegar el tiempo de llegada del taller al cliente en los borradores de oferta. Pasaron dos pruebas unitarias y una prueba del servicio en producción confirmó el texto con 30 minutos.
- [ ] **P1** Validar con casos representativos las preguntas adaptadas, la especialidad orientativa y los borradores de oferta y explicación, incluidos errores y datos ausentes.
- [x] Desplegar las preguntas adaptadas, la clasificación orientativa y las acciones para redactar ofertas y explicar diagnósticos el 2026-12-13. La clasificación no asigna talleres.

- [x] Generar un resumen orientativo para el taller al crear una solicitud; conservar los datos originales y pedir al cliente autorización para incluir sus mensajes del chat.
- [ ] **P1** Validar visualmente en un ticket completo que el resumen llegue al taller, sea fiel a los datos aportados y no impida crear la solicitud cuando la IA falle.
- [ ] **P1** Comprobar que las preguntas adaptadas a los síntomas mantengan las advertencias de seguridad y no repitan datos.
- [ ] **P2** Evaluar la clasificación orientativa de fallas por especialidad y medir su utilidad antes de usarla para seleccionar talleres.
- [ ] **P3** Evaluar soporte multimodal para describir fotos y audio, sus límites, costos, privacidad y validación con talleres antes de implementarlo.
- [ ] **P3** Evaluar recomendaciones y recordatorios de mantenimiento basados en servicios registrados; definir consentimiento, canal y frecuencia antes de enviar mensajes.
- [ ] **P3** Evaluar análisis agregado de solicitudes, abandonos y tiempos de respuesta con controles de privacidad.

## Integración anterior de WhatsApp · retirada pendiente

El chat web es el canal elegido y se decidió retirar el bot y la API de WhatsApp. Las funciones, la cola y la configuración históricas aún pueden existir en producción; no se ha verificado su estado. Inventariar recursos y datos antes de desactivar funciones, programación o secretos, y definir la conservación de los datos históricos.

- [x] Decidir retirar la integración automática del bot y la API de WhatsApp, manteniendo los enlaces de contacto manual.
- [ ] **P2** Inventariar el estado real de funciones, cron, secretos y datos del bot en Supabase y Meta; preparar un plan de retirada antes de modificar producción.
- [ ] **P2** Definir la retención y eliminación de los datos históricos de WhatsApp conforme al aviso de privacidad.

## Antecedentes comprobados

- [x] Se registraron los secretos de WhatsApp en Supabase; su validez no se ha comprobado.
- [x] La conexión de OpenAI responde y `whatsapp-ai` se desplegó anteriormente; esto no confirma la entrega por WhatsApp.
