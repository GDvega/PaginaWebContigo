# CONTIGO: sistema de interfaz

Aplicación de seguimiento con datos sintéticos. Conserva la marca verde, fondo claro y los espacios separados de paciente y cuidador. Prioridad: lectura y acciones comprensibles para personas mayores, con acceso por teclado, lector y controles táctiles. No es una clínica real.

## Jerarquía y dispositivos

- Paciente: saludo, accesos a tareas, medicación, medición y citas. En móvil una columna; desde 48rem de espacio disponible, medicamento y medición se alinean en dos columnas. El teléfono decorativo se reserva al simulador, no limita la aplicación.
- Cuidador: título, avisos SOS completos, paciente seleccionado, resumen y detalle. Los avisos no se descartan ni se ocultan para simplificar la página.
- Acciones: verde para continuar/guardar, borde para corregir/volver y rojo para SOS. Las etiquetas nombran la acción; no se comunican estados solo por color.
- Tipografía: Plus Jakarta Sans para títulos; Inter y alternativas del sistema para lectura. Texto en rem, reflujo sin reducir la fuente para hacerla caber. Mantener controles de al menos 44px, 56px en acciones principales.
- Colores principales: acción `#0f4c3a`, texto `#172b3b`, secundario `#506472`, borde de controles `#74887e`, superficie blanca. Alto contraste: superficie blanca, texto `#111`, acción `#06452f` y foco azul.

## Interacción

La medición guiada presenta un número cada vez. Siguiente valida; Volver conserva. El gesto horizontal solo cambia el paso sobre su zona indicada, nunca guarda. Los botones ofrecen la misma operación sin gesto. «Todos los campos» mantiene los valores y la revisión final. Guardar espera al servidor; el fallo conserva valores e identificador idempotente.

El SOS registra la alerta con un toque. No solicita llenar formularios. La hora es real; ambulancia y llegada son simuladas y están etiquetadas. No añadir llamadas, chat o diagnósticos.

Movimiento: transiciones de color/sombra de 150ms, sin animar el foco ni retrasar el teclado. Hover solo para puntero fino. Respetar reducción de movimiento del sistema y de la app.

## Guías aplicadas

- [Taste](https://github.com/Leonxlnx/taste-skill): textos concretos, bordes alineados, escala consistente y revisión renderizada. Sus plantillas comerciales con alturas rígidas, shaders y animaciones obligatorias no se trasladan al flujo asistencial: prevalecen el reflujo y la accesibilidad solicitados.
- [Emil Kowalski](https://github.com/emilkowalski/skills): respuestas discretas de controles, foco inmediato, movimiento con propósito y comportamiento táctil sin hover persistente.
- [Impeccable](https://github.com/pbakaus/impeccable): adaptación por contexto, reducción de contenido repetido y comprobación de estados, contraste y tamaños.

Las skills se instalaron en el equipo de desarrollo; no forman parte de los recursos enviados al paciente. Los ensayos Playwright se mantienen en `frontend/e2e`. La evidencia generada se guarda en `output/`, fuera de Git.
