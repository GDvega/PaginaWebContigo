"""Build a scoped audit record from executed technical checks."""
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'output/wcag-closure-2026-11-04'


def read(name):
    return json.loads((OUT / name).read_text(encoding='utf-8'))


audit = read('final/audit.json')
probes = read('supplemental/probes.json')
zoom = read('native-zoom/native-zoom.json')
contrast = read('contrast/results.json')
nvda = read('nvda-resume/traversal.json')
sos = read('sos-api/local/verification.json')
delayed = read('nvda-live-sos/verification.json')
assert all(item['complete'] for item in [audit, probes, zoom, contrast, nvda, sos])
assert all(check['passed'] for check in audit['checks'])
assert not audit['errors'] and not audit['blockedWrites']
assert contrast['summary']['reviewRequired'] == 0
assert not sos['errors'] and sos['microphoneCalls'] == 0
for filename, digest in audit['sourceHashes'].items():
    assert hashlib.sha256((ROOT / filename).read_bytes()).hexdigest() == digest, filename

P = 'Sin fallo en muestra'
R = 'Parcial'
N = 'No aplica en muestra'
decisions = {
    '1.1.1': (P, 'Alternativas de imágenes y gráficas inspeccionadas. Las lecturas tienen tabla o texto.', ['final/audit.json', 'supplemental/probes.json']),
    '1.2.1': (N, 'No se encontró audio ni vídeo pregrabado. La síntesis parte de texto visible.', ['final/audit.json']),
    '1.2.2': (N, 'La muestra no contiene vídeo pregrabado con audio.', ['final/audit.json']),
    '1.2.3': (N, 'No hay contenido multimedia sincronizado pregrabado en las pantallas revisadas.', ['final/audit.json']),
    '1.2.4': (N, 'El SOS actual registra alertas. Se retiró la conversación de voz. No hay vídeo en directo.', ['retired-endpoints.json', 'sos-api/local/verification.json']),
    '1.2.5': (N, 'No hay vídeo pregrabado que requiera audiodescripción en la muestra.', ['final/audit.json']),
    '1.3.1': (P, 'Encabezados, etiquetas, grupos, tablas y unidades revisados. Se retiraron tres nombres ARIA de elementos genéricos.', ['final/audit.json', 'nvda-resume/traversal.json']),
    '1.3.2': (R, 'El orden del DOM, teclado y títulos se inspeccionó. Falta la lectura exhaustiva de dosis, cantidades y fechas del cuidador.', ['nvda-resume/traversal.json', 'nvda-resume/treatment-aria.yml', 'nvda-resume/appointments-aria.yml']),
    '1.3.3': (P, 'Las referencias arriba y abajo se complementan con sistólica, diastólica y mmHg. NVDA anunció los valores de revisión.', ['nvda-resume/traversal.json']),
    '1.3.4': (P, 'Paciente y mediciones se revisaron en vertical y horizontal, incluyendo texto ampliado.', ['final/audit.json', 'supplemental/probes.json']),
    '1.3.5': (P, 'El acceso identifica usuario y contraseña con autocomplete. Las lecturas domésticas llevan etiquetas específicas.', ['final/audit.json']),
    '1.4.1': (P, 'Tomas, errores, estados, citas y SOS incluyen texto. Las series de gráficas tienen leyendas y valores.', ['final/audit.json']),
    '1.4.2': (P, 'Voz opcional iniciada por el usuario, modo sin sonido y control de detener en Comunicarme. SOS sin acceso al micrófono.', ['final/audit.json', 'sos-api/local/verification.json']),
    '1.4.3': (P, 'Se revisaron 42 nodos indeterminados de contraste. Pasaron 38 textos visibles y se excluyeron cuatro elementos del fondo de un modal activo.', ['contrast/results.json']),
    '1.4.4': (P, 'Zoom nativo al 200 % confirmado mediante chrome.tabs.getZoom. Sin desbordamientos documentales ni botones detectados como recortados.', ['native-zoom/native-zoom.json']),
    '1.4.5': (P, 'Los textos operativos son HTML o SVG. Las fotos llevan identificación como referencias.', ['final/audit.json']),
    '1.4.10': (P, 'Reflujo a 320 CSS px. Pasó además la combinación adicional de 320 px y texto interno al 200 %. Tablas con desplazamiento propio.', ['final/audit.json', 'supplemental/probes.json']),
    '1.4.11': (R, 'Se revisaron límites de campos y foco de la muestra. Falta completar el inventario de contrastes no textuales de todos los estados.', ['supplemental/probes.json', 'final/audit.json']),
    '1.4.12': (P, 'Se aplicaron interlineado 1,5, letras 0,12 em, palabras 0,16 em y párrafos 2 em en las vistas revisadas.', ['final/audit.json']),
    '1.4.13': (N, 'No se encontró contenido personalizado que aparezca exclusivamente al pasar el puntero o recibir foco.', ['final/audit.json']),
    '2.1.1': (P, 'Tab, Enter, Escape y los campos permiten los recorridos técnicos revisados. Se probaron diálogos y menú del cuidador.', ['final/audit.json', 'nvda-resume/traversal.json']),
    '2.1.2': (P, 'Los diálogos contienen el foco y permiten salir. Se comprobó retorno al activador y cierre del menú.', ['final/audit.json']),
    '2.1.4': (N, 'No se encontraron atajos globales de un carácter. El teclado usa controles nativos y Escape.', ['final/audit.json']),
    '2.2.1': (R, 'La conversación SOS temporizada se retiró. Falta la revisión manual completa de expiración de autenticación y vinculación en tareas largas.', ['retired-endpoints.json', 'final/audit.json']),
    '2.2.2': (P, 'Se conserva la pausa de actualizaciones ordinarias. La prueba API confirmó que el SOS se recibe durante esa pausa.', ['sos-api/local/verification.json', 'final/audit.json']),
    '2.3.1': (P, 'No se observaron destellos repetidos. Las gráficas desactivan animación y se ofrece reducción de movimiento.', ['final/audit.json']),
    '2.4.1': (P, 'Se conservaron enlaces de salto y el destino de contenido del paciente. El teclado alcanzó los controles principales.', ['final/audit.json']),
    '2.4.2': (P, 'Se comprobaron títulos específicos y el foco de una ruta con carga demorada.', ['final/audit.json']),
    '2.4.3': (P, 'Al cerrar vinculación el foco retorna a un control visible. Se probaron 24 pasos dentro del modal y 36 en lectura.', ['final/audit.json', 'supplemental/probes.json']),
    '2.4.4': (P, 'Menús y enlaces describen su destino. Se comprobaron las redirecciones de dos enlaces antiguos.', ['final/audit.json', 'supplemental/probes.json']),
    '2.4.5': (P, 'Navegación, migas y enlaces contextuales. Preferencias incorpora una segunda vía desde Mi cuenta, comprobada con teclado.', ['final/audit.json']),
    '2.4.6': (P, 'Encabezados y etiquetas identifican tareas. Se distinguen revisar, guardar y corregir.', ['final/audit.json', 'nvda-resume/traversal.json']),
    '2.4.7': (P, 'Se comprobó foco visible de 3 px en recorrido Tab y se conservaron capturas de menús y formularios.', ['final/audit.json']),
    '2.5.1': (N, 'La muestra funciona mediante activaciones simples, sin gestos multipunto ni trayectorias.', ['final/audit.json']),
    '2.5.2': (P, 'Las acciones de la muestra usan click y controles nativos. La activación se produce al completar la pulsación.', ['final/audit.json']),
    '2.5.3': (P, 'El botón Salir expone el nombre Salir de CONTIGO. Se revisaron los nombres de los botones de paciente.', ['supplemental/probes.json', 'nvda-resume/traversal.json']),
    '2.5.4': (N, 'No hay acciones por sacudir o inclinar. La vibración opcional es una salida.', ['final/audit.json']),
    '3.1.1': (P, 'Las pantallas y estados revisados exponen el idioma español.', ['final/audit.json']),
    '3.1.2': (N, 'El contenido revisado está en español, con unidades y nombres propios aislados.', ['final/audit.json']),
    '3.2.1': (P, 'El foco por sí solo no registra datos ni cambia de página en los controles inspeccionados.', ['final/audit.json']),
    '3.2.2': (P, 'La edición conserva el contexto. El guardado de mediciones y existencias requiere confirmación explícita.', ['final/audit.json']),
    '3.2.3': (P, 'El cuidador comparte navegación común y herramientas de lectura y comunicación.', ['final/audit.json']),
    '3.2.4': (P, 'Los controles repetidos conservan nombres y ubicaciones en los módulos revisados.', ['final/audit.json']),
    '3.3.1': (P, 'Los errores de presión y existencias identifican campos, conservan datos y exponen aria-invalid y descripciones.', ['final/audit.json', 'supplemental/probes.json', 'nvda-resume/traversal.json']),
    '3.3.2': (P, 'Campos con etiquetas, unidades y ejemplos. Pulso opcional identificado y vinculación con instrucciones de PIN.', ['final/audit.json', 'nvda-resume/traversal.json']),
    '3.3.3': (P, 'Errores con instrucciones para corregir y reintentar. NVDA anunció la relación inválida entre sistólica y diastólica.', ['nvda-resume/traversal.json', 'final/audit.json']),
    '3.3.4': (P, 'Medición y existencias incluyen revisión y corrección. Se recorrió la corrección de respuesta de toma mediante fixture.', ['final/audit.json', 'nvda-resume/traversal.json']),
    '4.1.1': (P, 'Se inspeccionaron identificadores y referencias ARIA en la muestra. Se conserva el criterio de la versión 2.1 solicitada.', ['final/audit.json']),
    '4.1.2': (R, 'Se retiraron tres aria-label sobre elementos genéricos y se observaron nombres y estados con NVDA. Falta la lectura exhaustiva del cuidador y otros lectores.', ['final/audit.json', 'nvda-resume/traversal.json']),
    '4.1.3': (R, 'NVDA anunció confirmaciones de toma, corrección y medición. Se mantienen regiones vivas para el SOS. La prueba adicional con respuesta SOS demorada quedó sin anuncios observables.', ['nvda-resume/traversal.json', 'nvda-live-sos/verification.json']),
}
previous = json.loads((ROOT / 'output/wcag-audit-2026-11-04/auditoria-datos.json').read_text(encoding='utf-8'))
assert len(decisions) == len(previous['criteria']) == 50
criteria = []
for original in previous['criteria']:
    status, result, evidence = decisions[original['id']]
    for filename in evidence:
        assert (OUT / filename).is_file(), filename
    criteria.append({
        **{key: original[key] for key in ['id', 'name', 'level', 'core', 'principle']},
        'status': status, 'result': result, 'evidence': evidence,
        'severity': 'Por determinar mediante comprobación pendiente' if status == R else 'Sin fallo confirmado en la muestra',
        'priority': 'Alta' if original['id'] in ['2.2.1', '4.1.3'] else 'Media' if status == R else 'Cubierto en muestra',
        'affectedProfiles': ['Usuarios de lector de pantalla'] if original['id'] in ['1.3.2', '4.1.2', '4.1.3'] else ['Perfiles aplicables a cada pantalla'],
        'scope': 'Versión local, pantallas y estados ejecutados de paciente y cuidador',
    })

screens = audit['screens'] + probes['extraScreens']
violations = sum(len(screen['axe']['violations']) for screen in screens)
assert violations == 0
tests = [ET.parse(filename).getroot() for filename in (ROOT / 'backend/target/surefire-reports').glob('TEST-*.xml')]
backend = {name: sum(int(suite.attrib[name]) for suite in tests) for name in ['tests', 'failures', 'errors']}
assert backend['failures'] == backend['errors'] == 0
stats = {
    'screens': len(screens), 'layouts': len(audit['layouts']) + len(probes['layouts']),
    'automatedViolations': violations, 'keyboardChecks': len(audit['checks']),
    'native200Captures': sum(item['native']['zoomFactor'] == 2 for item in zoom['measurements']),
    'contrast': contrast['summary'], 'nvdaSteps': len(nvda['events']),
    'nvdaSpeechRecords': sum(len(event['speech']) for event in nvda['events']),
    'backend': backend, 'criteria': dict(Counter(criterion['status'] for criterion in criteria)),
    'coreCriteria': sum(criterion['core'] for criterion in criteria),
}
record = {
    'generatedAt': datetime.now(timezone.utc).isoformat(), 'origin': 'http://127.0.0.1:3001',
    'scope': 'Comprobación técnica local del código actual y matriz de alcance. Las sesiones con participantes están pendientes.',
    'conformance': 'Evaluación parcial. La muestra no acredita conformidad integral WCAG 2.1 AA.',
    'stats': stats, 'criteria': criteria,
    'decisions': ['Se retiraron los endpoints, servicios, entidades y repositorios de conversaciones SOS.',
                  'La migración V10 y sus tablas históricas se conservan para respetar el historial Flyway y datos existentes.',
                  'Las respuestas de toma y medición en NVDA son fixtures. El SOS se verificó también con API y PostgreSQL reales en una prueba separada.',
                  'Los anuncios NVDA proceden del lector real. La prueba adicional de SOS demorado quedó inconclusa y se registra como pendiente.'],
    'limitations': ['Sin participantes nuevos ni resultados SUS o SEQ.',
                    'Falta lectura exhaustiva de valores del cuidador y comprobación en otras combinaciones de navegador y lector.',
                    'Falta revisión completa de límites de tiempo y contrastes no textuales.',
                    'No se publicó esta revisión en Vercel durante este cierre.'],
}
(OUT / 'matriz-wcag.json').write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding='utf-8')
rows = ['# Matriz de comprobación WCAG 2.1 AA', '', record['conformance'], '',
        '| Criterio | Nivel | Núcleo | Resultado | Comprobación | Evidencia |',
        '|---|---|---|---|---|---|']
for criterion in criteria:
    links = ', '.join(f'[{Path(file).name}]({file})' for file in criterion['evidence'])
    rows.append(f"| {criterion['id']} {criterion['name']} | {criterion['level']} | {'Sí' if criterion['core'] else 'No'} | {criterion['status']} | {criterion['result']} | {links} |")
(OUT / 'MATRIZ-WCAG.md').write_text('\n'.join(rows) + '\n', encoding='utf-8')
(OUT / 'source-hashes.json').write_text(json.dumps(audit['sourceHashes'], indent=2), encoding='utf-8')
print(json.dumps(stats, ensure_ascii=False))
