import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function AccessibilityPage() {
  const { user } = useAuth();
  return <main data-page-path="/accessibility" className="max-w-3xl mx-auto p-5 sm:p-8 space-y-6">
    <Link className="btn-secondary" to={user ? user.role === 'ROLE_PATIENT' ? '/patient-app' : '/dashboard' : '/landing'}>Volver a CONTIGO</Link>
    <h1 className="text-3xl font-heading font-bold">Accesibilidad y ayuda de CONTIGO</h1>
    <p>Queremos que puedas registrar tus respuestas y consultar tu seguimiento con claridad. CONTIGO es un prototipo académico de teleasistencia. Los datos del modo demostración son ficticios.</p>
    <section className="space-y-3"><h2 className="section-title">Cómo usar la aplicación</h2>
      <p>En «Mis mediciones» puedes elegir «Paso a paso» para escribir un número a la vez o «Todos los campos» para ver el formulario completo. Ambas opciones permiten revisar, corregir y guardar la misma lectura. Los botones «Siguiente» y «Volver» hacen lo mismo que el gesto de deslizar sobre la zona indicada.</p>
      <ul className="list-disc pl-6 space-y-2"><li>Abre «Opciones de lectura» para ampliar el texto hasta el 200 % o activar alto contraste.</li><li>Usa Tab y Mayús + Tab para recorrer los controles, y Enter o espacio para activarlos. El borde de foco indica dónde estás.</li><li>El enlace «Saltar al contenido principal» permite omitir la navegación repetida.</li><li>En la app paciente, abre «Tomas registradas hoy» para revisar o corregir una respuesta. Las instrucciones clínicas solo las modifica la clínica.</li><li>Las confirmaciones y los errores aparecen por escrito. La lectura por voz es opcional.</li></ul>
    </section>
    <section className="space-y-3"><h2 className="section-title">Escuchar, hablar y comunicarse</h2>
      <ul className="list-disc pl-6 space-y-3">
        <li><strong>Si no escuchas o prefieres leer:</strong> activa «Modo sin sonido» en «Opciones de lectura». Las instrucciones, confirmaciones y errores se muestran por escrito. Puedes activar vibración opcional si tu dispositivo la admite.</li>
        <li><strong>Si tienes dificultades para hablar:</strong> abre «Comunicarme», elige una frase o escribe un mensaje y muéstralo en grande. La persona que está contigo puede responder en el mismo dispositivo. También puedes pedir que se lea tu mensaje en voz alta cuando el sonido esté activado.</li>
        <li><strong>Para pedir ayuda a distancia:</strong> pulsa «SOS · Pedir auxilio». El primer toque registra una alerta para la clínica de demostración. La confirmación muestra la hora y una estimación simulada de llegada de ambulancia de 15–20 minutos.</li>
        <li><strong>Si necesitas mayor precisión:</strong> activa «Controles más grandes». «Reducir animaciones» limita el movimiento de la interfaz. También puedes ampliar el texto, activar alto contraste y usar el teclado.</li>
      </ul>
      <p>El tablero «Comunicarme» permite mostrar mensajes a una persona cercana. Sus textos se borran al cerrarlo. El SOS guarda la solicitud y su hora en el servidor. La vibración y las voces dependen del dispositivo. Siempre puedes consultar las confirmaciones por escrito.</p>
    </section>
    <section className="space-y-3"><h2 className="section-title">Ayuda y SOS de demostración</h2><p>Al pulsar SOS se envía la alerta directamente. «SOS enviado» confirma el registro. «Entendido» cierra la confirmación y devuelve el foco al botón SOS. El dashboard muestra el paciente y la fecha y hora de la solicitud.</p><p>Si falla el envío, aparece «Reintentar envío». El reintento conserva el identificador de la solicitud para evitar duplicados. La estimación de 15–20 minutos es simulada. Este proyecto académico no moviliza ambulancias reales.</p><p>Para practicar la recepción del aviso, abre la cuenta paciente y una cuenta autorizada del dashboard en sesiones de navegador diferentes. En modo demostración local, la alerta se guarda en el dispositivo.</p></section>
    <section className="space-y-3"><h2 className="section-title">Estado de accesibilidad</h2>
      <p><strong>Objetivo:</strong> WCAG 2.1 nivel AA en los flujos de paciente y cuidador de la versión académica v4.0, incluida la medición guiada y su alternativa de formulario completo.</p>
      <p><strong>Estado:</strong> parcialmente conforme y en evaluación. No se declara conformidad AA. Las comprobaciones automáticas y técnicas no sustituyen la revisión de todos los criterios aplicables ni las sesiones con personas que utilizan tecnologías de apoyo.</p>
      <p><strong>Comprobaciones documentadas:</strong> se conservan revisiones técnicas de las pantallas de paciente y cuidador, recorridos con teclado y texto ampliado. Las herramientas de comunicación tienen un registro de comprobaciones separado de la entrega APF3 anterior. Son pruebas con datos sintéticos; falta validarlas con personas sordas, con dificultades para hablar y con otras necesidades de acceso. Se repitieron las comprobaciones de zoom nativo al 200 % y se observaron anuncios reales de NVDA en parte del recorrido del paciente. La revisión de presión anuncia sistólica, diastólica y unidad. Falta completar el recorrido del cuidador con el lector y la revisión manual integral.</p>
      <p><strong>Limitaciones conocidas:</strong> las voces dependen del navegador; algunas fotografías de medicamentos no están disponibles; las gráficas disponen de valores en texto; faltan la validación con participantes y la revisión completa de los criterios aplicables.</p>
      <p>La v4.0 conserva las comprobaciones del APF3 como antecedentes, no como certificación de los componentes nuevos. El recorrido completo de la medición guiada con un lector de pantalla y la validación humana siguen pendientes. Última revisión de esta declaración: 1 de diciembre de 2026.</p>
      <p><strong>Plan de mejora:</strong> cerrar la revisión manual de los criterios aplicables, completar Figma y Stark y validar las tareas con personas diversas que usen sus tecnologías de apoyo. El equipo actualizará esta declaración con las barreras que permanezcan después de esas pruebas.</p>
    </section>
    <section className="space-y-3"><h2 className="section-title">Reportar una barrera</h2><p>Puedes <a className="underline font-semibold" href="https://github.com/GDvega/PaginaWebContigo/issues/new" target="_blank" rel="noopener noreferrer">abrir una incidencia en el repositorio del equipo (se abre en otra pestaña)</a>. Indica la pantalla, qué intentabas hacer y qué ocurrió. Evita incluir información médica, contraseñas o datos personales. GitHub puede pedir una cuenta.</p></section>
    <Link to="/login" className="btn-primary">Ir al acceso de CONTIGO</Link>
    <Link to="/privacy" className="btn-secondary">Leer la declaración de privacidad</Link>
  </main>;
}
