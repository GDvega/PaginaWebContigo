# Herramientas de comprobación de accesibilidad

Scripts de Playwright, axe, teclado, zoom y lector de pantalla para comprobar la interfaz. La carpeta conserva su nombre histórico `apf3` para mantener compatibles las rutas de los scripts. Los informes académicos y generadores de presentaciones no forman parte del repositorio.

## Preparación

Requiere Node.js compatible con el frontend, Google Chrome y los servicios del proyecto activos. Desde la raíz:

```powershell
npm.cmd ci --prefix tools/apf3
```

## Comprobaciones actuales

```powershell
# Pantallas, estados, reflujo y axe con datos sintéticos
node tools/apf3/wcag-closure-2026-11-04/run.mjs

# Navegación, semántica y distribución complementarias
node tools/apf3/wcag-closure-2026-11-04/probes.mjs

# Persistencia y recepción del SOS con la API real local
node tools/apf3/wcag-closure-2026-11-04/verify-sos.mjs
```

El recorrido general identifica los guardados interceptados como fixtures. La prueba SOS usa cuentas sintéticas y escribe alertas en la base local. No ejecutar las pruebas contra datos reales. Las capturas y resultados JSON se generan en `output/`, excluido de Git.

`native-zoom.mjs` y `native-zoom-extension/` permiten comprobar el zoom real de Chromium mediante `chrome.tabs.setZoom` y `getZoom`. Requieren instalar Chromium con Playwright. El escalado interno del producto y el espaciado CSS son comprobaciones distintas.

`screen-reader/` contiene utilidades de NVDA. Los recorridos en `wcag-closure-2026-11-04/nvda.mjs` y `nvda-live-sos.mjs` necesitan una instancia de NVDA y su registro de voz. No se consideran aprobados sin observar los anuncios correspondientes.

## Alcance

Cero infracciones de axe no acredita conformidad WCAG AA. Los resultados incompletos requieren inspección manual. Queda pendiente completar el orden de lectura del cuidador, el contraste no textual de todos los estados, la caducidad de sesión y vinculación, los nombres y valores de todos los controles y los anuncios del SOS demorado.

Los scripts de fechas anteriores conservan comprobaciones históricas. Algunos recorridos de chat SOS corresponden a una función retirada y no forman parte de la verificación actual. Los recorridos técnicos no generan ni sustituyen pruebas con participantes.
