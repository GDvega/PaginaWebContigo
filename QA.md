# Comprobación de la versión móvil adaptable

Revisión: 1 de diciembre de 2026. Entorno local con API real y dos bases PostgreSQL de demostración. No se utilizaron datos de personas reales.

## Reproducción

Con los servicios iniciados mediante `tools/runtime/Start-Project.ps1`, instalar las dependencias de `frontend` con `npm ci`. Se requiere Google Chrome. Ejecutar:

```powershell
npm.cmd test --prefix frontend
npm.cmd run lint --prefix frontend
npm.cmd run build --prefix frontend
npm.cmd run test:e2e --prefix frontend
npm.cmd audit --prefix frontend
```

La configuración de Playwright está en `frontend/playwright.config.ts`. El informe HTML y sus adjuntos se generan en `output/final-2026-12-01/playwright-report`; el JSON, en `output/final-2026-12-01/results.json`. Los resultados generados, datos y documentos de presentación no se versionan.

## Cobertura y límites

| Comprobación | Evidencia y alcance |
|---|---|
| Navegación | Acceso público, privacidad, ayuda, página inexistente, enlaces antiguos y regreso a la tarea después del login. |
| Medicación | Respuesta de toma, confirmación con foco y cancelación de corrección. Esta prueba intercepta respuestas HTTP y no acredita una toma clínica real. |
| Medición | Validación cruzada, corrección, modo guiado y completo, misma operación tras reintento y conservación de valores. La prueba de fallo de red utiliza respuestas controladas. |
| Persistencia | Una lectura sintética se guarda en la API real y aparece por identificador en la respuesta que consulta una sesión independiente de cuidador y en su tabla de mediciones. |
| SOS | Una solicitud sintética se envía a la API real, aparece en el dashboard de otro contexto de navegador con paciente y hora, y la confirmación no contiene formulario. No acredita despacho de ambulancia. |
| Accesibilidad automatizada | axe-core con etiquetas WCAG 2.0/2.1 A y AA en páginas públicas, secciones del cuidador, revisión de medición y lectura al 200 % con alto contraste. Se conservan resultados completos, incluidos avisos que requieren revisión. |
| Interacción | Teclado, foco de revisión/confirmación, Escape y retorno al abrir/cerrar opciones, gesto con botones equivalentes, orientación horizontal y ausencia de desbordamiento de página a 320px. |
| Adaptación | Chrome de escritorio, emulación Pixel 7 y tableta. No son tres motores diferentes ni tres dispositivos físicos. |
| Sin conexión | Aviso por texto y conservación de entradas en la pestaña abierta. No hay promesa de trabajo offline completo ni envío automático posterior. |

Resultado local: 85 pruebas unitarias y 35 pruebas de navegador aprobadas; 4 omitidas deliberadamente para no repetir las escrituras reales de SOS y medición en cada tamaño. Compilación, revisión estática y tipos de las pruebas sin errores. Auditoría npm: 0 vulnerabilidades conocidas en las dependencias instaladas. La compilación conserva un aviso de tamaño de algunos paquetes; no es un error de ejecución.

Una revisión automática sin infracciones detectadas no acredita conformidad total. Se ejecutaron además 18 mediciones con zoom nativo confirmado mediante chrome.tabs.setZoom/getZoom y diez estados con el espaciado de WCAG 1.4.12, incluido texto al 200 % y ancho de 320px: sin desbordamiento de página ni controles recortados en el alcance geométrico medido. Se inspeccionaron capturas de revisión y diálogo. Falta comprobar el flujo nuevo con lector de pantalla real, dispositivo físico y participantes diversos. NVDA portátil se cerró antes de iniciar y no generó anuncios: el intento no cuenta como prueba aprobada.

## Decisiones de diseño comprobadas

| Antes | Después |
|---|---|
| El marco de teléfono limitaba la app a un ancho fijo en escritorio. | Una columna en móvil y dos columnas de tareas en pantallas amplias; el simulador conserva su marco. |
| Las mediciones mostraban ambos números a la vez. | Se puede elegir un número por paso o todos los campos, manteniendo valores y revisión final. |
| Una recarga fallida podía sustituir el formulario completo. | Un fallo de actualización ordinario conserva el contenido ya recibido y permite reintentar; denegaciones 401/403/404 no mantienen esa vista. |
| Una ruta desconocida acababa en el portal sin explicar lo ocurrido. | Se muestra una página no encontrada con enlaces de recuperación. |

Se aplicaron las tres guías solicitadas; las decisiones están en `DESIGN.md`. Impeccable señaló tres usos de tipografías frecuentes: se conservaron por continuidad de la interfaz. El control comercial de Taste produjo 44 hallazgos en su primera ejecución, varios por exigir alturas de pantalla exactas, animación decorativa y quitar pies de imagen. No se declara aprobado ese control ni se eliminaron los avisos de demostración para satisfacerlo. Se corrigieron el contraste de texto secundario del landing, la inclinación de su vista ilustrativa y la alineación de columnas; prevalece el requisito de reflujo y claridad del producto.

## Referencias de implementación

- [Playwright: aserciones que esperan el estado visible](https://playwright.dev/docs/test-assertions).
- [W3C: alternativas a gestos basados en trayectorias](https://www.w3.org/WAI/WCAG21/Understanding/pointer-gestures.html).
- [W3C: alcance y límites de las herramientas de evaluación](https://www.w3.org/WAI/test-evaluate/tools/selecting/).

## Comprobaciones complementarias

Con las dependencias del frontend instaladas y Chromium de Playwright disponible (desde frontend, npx playwright install chromium), ejecutar node tools/runtime/verify-v4-zoom.mjs y node tools/runtime/verify-v4-spacing.mjs. Ambos trabajan sobre el servidor local y guardan evidencia en output/final-2026-12-01. El control de zoom intercepta las escrituras de demostración y confirma el factor real mediante la extensión de pruebas; no sustituye el zoom por CSS.

La versión de código decc5c8 se publicó y verificó en paginawebcontigo.vercel.app: tres recorridos Playwright de navegación pública, retorno tras login y dashboard aprobados; frontend HTTP 200 y API UP con PostgreSQL. Esta comprobación pública no ejecutó escrituras de medición ni SOS.
