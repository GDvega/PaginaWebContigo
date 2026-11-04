# Publicación de CONTIGO

La aplicación está publicada en [paginawebcontigo.vercel.app](https://paginawebcontigo.vercel.app). El frontend y la API Spring Boot se ejecutan en Vercel, con dos bases PostgreSQL administradas por Neon. La configuración verificada corresponde al entorno Production del equipo `gdvegas-projects` y al proyecto `paginawebcontigo`.

## Arquitectura publicada

El directorio raíz del proyecto de Vercel es la raíz del repositorio. `vercel.json` define el frontend Vite en `frontend` y el backend Java 21 como servicio de contenedor en `backend/Dockerfile.vercel`. Las solicitudes `/api/*` llegan al backend. El resto llega al frontend con soporte para enlaces directos a sus páginas.

El frontend utiliza `VITE_USE_MOCKS=false` y `VITE_API_BASE_URL=/api/v1`. Ambos servicios comparten el dominio HTTPS. El backend escucha en `0.0.0.0:8080`. La opción de Java `-XX:TieredStopAtLevel=1` reduce el tiempo de arranque del contenedor.

Se usan dos recursos Neon con el plan Free y región `iad1`, `contigo-data` para CONTIGO y `contigo-clinic` para la clínica ficticia. Las diez migraciones Flyway de CONTIGO y los tres scripts SQL de la clínica se aplicaron al preparar la publicación. Los datos son sintéticos. El conector clínico usa `contigo_clinic_reader`, con acceso de lectura a las tres vistas de integración. Se comprobó que esa cuenta carece de permiso de inserción en la tabla de pacientes.

Vercel Services y el runtime de contenedores se publicaron como capacidades Beta. Los servicios gratuitos pueden suspenderse por inactividad y el primer acceso puede tardar varios segundos. Consultar sus condiciones y límites en la documentación oficial. [Vercel Services](https://vercel.com/docs/services), [contenedores de Vercel](https://vercel.com/docs/functions/runtimes/container), [planes de Neon](https://neon.com/pricing)

## Variables del entorno Production

Los valores privados permanecen en el alojamiento. Los archivos `.runtime`, `.vercel` y los archivos locales de entorno están excluidos del repositorio y del paquete de despliegue.

| Uso | Variables |
|---|---|
| Servidor | `PORT=8080`, `SERVER_ADDRESS=0.0.0.0`, `SERVER_FORWARD_HEADERS_STRATEGY=framework` |
| Base CONTIGO | `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SPRING_DATASOURCE_DRIVER=org.postgresql.Driver`, `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=3` |
| Autenticación | `JWT_SECRET` |
| Proveedor clínico | `CLINICAL_PROVIDER_MODE=database`, `CLINIC_ORGANIZATION_ID=clinic_demo` |
| Base clínica | `CLINIC_DB_URL`, `CLINIC_DB_USERNAME`, `CLINIC_DB_PASSWORD`, `CLINIC_DB_DRIVER=org.postgresql.Driver` |
| Sincronización | `CLINIC_SYNC_ENABLED=true`, `CLINIC_SYNC_ON_STARTUP=true`, `CLINIC_SYNC_INTERVAL_MS=60000` |
| Frontend | `VITE_USE_MOCKS=false`, `VITE_API_BASE_URL=/api/v1` |

Las conexiones JDBC requieren TLS mediante `sslmode=require`. Las contraseñas se configuran por separado. La instalación de Neon también mantiene sus propias variables de conexión. Para reproducir la preparación, `tools/runtime/Prepare-VercelDatabases.py` y `tools/runtime/Publish-VercelEnvironment.py` utilizan archivos privados locales y la autenticación de la CLI de Vercel.

## Actualizar la publicación

Vincular la CLI al equipo `gdvegas-projects` y al proyecto `paginawebcontigo`. Confirmar el destino antes de publicar. Los cambios del frontend requieren una nueva compilación para incorporar sus variables Vite.

```powershell
vercel deploy --prod --skip-domain --scope gdvegas-projects
vercel curl /api/v1/health --deployment <URL-del-despliegue> --scope gdvegas-projects
vercel promote <URL-del-despliegue-verificado> --scope gdvegas-projects
```

Comprobar después el dominio público sin credenciales de Vercel. La salud esperada es JSON con `status=UP` y `storage=postgresql`. El script `tools/runtime/Test-PublicDeployment.ps1` realiza esa comprobación HTTP. Para conservar una evidencia nueva, indicar su ruta con `-EvidencePath`.

## Verificación después de publicar

Comprobar login, rutas directas de paciente y cuidador, datos sincronizados y autorización por paciente. En el flujo SOS actual, una pulsación registra una alerta con paciente y hora. La confirmación muestra una estimación simulada de 15–20 minutos. El dashboard debe recibirla también cuando sus actualizaciones ordinarias estén en pausa. No hay chat ni audio de atención en este flujo.

La prueba de integración del [SOS](SOS.md) puede apuntar al dominio público mediante `CONTIGO_VERIFY_URL`. Usa cuentas sintéticas y genera alertas de demostración, por lo que debe ejecutarse únicamente en el entorno previsto.

Los scripts guardan resultados y capturas en `output/`, excluido de Git. Subir un commit a GitHub no acredita por sí mismo que Vercel haya publicado esa versión: comprobar el despliegue y el dominio después de actualizarlo. La ejecución local sigue disponible mediante `tools/runtime/Start-Project.ps1`, con los puertos 3001, 8081 y 55432.
