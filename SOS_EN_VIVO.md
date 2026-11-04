# SOS de CONTIGO

El paciente pulsa SOS y la aplicación registra inmediatamente una solicitud de auxilio mediante POST /api/v1/patients/{patientId}/alerts/sos. La confirmación muestra la hora del servidor y una estimación simulada de ambulancia de 15–20 minutos. Entendido cierra el aviso.

El dashboard muestra el paciente y la fecha y hora de cada solicitud pendiente, incluso si se consulta otro paciente. La actualización utiliza eventos y una consulta de respaldo cada tres segundos. La lectura de alertas mantiene los permisos de paciente y cuidador.

El identificador de operación se conserva al reintentar una respuesta perdida para recuperar la misma alerta. El flujo funciona con API y PostgreSQL o con el servicio de demostración local.

La estimación de ambulancia pertenece al escenario académico. La clínica de este proyecto es ficticia y el prototipo registra las solicitudes en CONTIGO.

## Comprobación

Abrir una sesión de paciente y otra de cuidador. Pulsar SOS una vez, comprobar la confirmación y cotejar el paciente y el instante registrado en el dashboard. Cerrar el aviso y recargar el dashboard para confirmar persistencia. Repetir con texto ampliado.

Los registros anteriores de conversación, mensajes y voz documentan versiones históricas. El flujo vigente usa la alerta directa descrita aquí.
