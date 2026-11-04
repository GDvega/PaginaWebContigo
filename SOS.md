# Alertas SOS

El SOS registra una solicitud directa del paciente y la muestra en el dashboard de las cuentas autorizadas. La clínica y los datos pertenecen a una demostración. La estimación de 15–20 minutos es simulada y no moviliza una ambulancia real.

## Flujo actual

1. El paciente pulsa «SOS · Pedir auxilio» una vez.
2. La API persiste la alerta con paciente, identificador y fecha y hora.
3. La aplicación muestra la confirmación. «Entendido» cierra el diálogo y devuelve el foco al botón.
4. El dashboard recibe la solicitud y presenta el paciente y su hora, incluso cuando las actualizaciones ordinarias están en pausa.

Si el envío falla, «Reintentar envío» conserva el identificador para evitar duplicados. El modo offline registra únicamente una alerta local en el dispositivo.

## API y compatibilidad

- `POST /api/v1/patients/{patientId}/alerts/sos`: registra la solicitud.
- El backend aplica autorización por paciente y publica los eventos después de confirmar la transacción.
- Los endpoints antiguos de `support-sessions` se retiraron y devuelven HTTP 404. El SOS ya no incluye chat, llamadas ni temporizadores de conversación.
- Las migraciones históricas de Flyway se conservan para mantener compatibles las bases existentes.

## Comprobación

Con frontend y backend activos, abre sesiones separadas de paciente y cuidador. Envía un SOS y comprueba que la misma hora aparece en ambas vistas. Prueba también un reintento y la recepción durante una pausa del dashboard.

La prueba automatizada de integración usa Playwright y cuentas sintéticas:

```powershell
npm.cmd ci --prefix tools/apf3
node tools/apf3/wcag-closure-2026-11-04/verify-sos.mjs
```

Esta prueba escribe alertas de demostración. Sus capturas y resultados quedan en `output/`, excluido de Git. No debe ejecutarse contra datos reales.

`RetiredSupportEndpointsTest` comprueba que las rutas antiguas no vuelvan a exponerse. Las pruebas de telemetría cubren persistencia y autorización. La comprobación manual completa de los anuncios del SOS con lectores de pantalla sigue pendiente.
