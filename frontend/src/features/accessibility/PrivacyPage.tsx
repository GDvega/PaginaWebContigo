import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function PrivacyPage() {
  const { user } = useAuth();
  return <main data-page-path="/privacy" className="max-w-3xl mx-auto p-5 sm:p-8 space-y-6">
    <Link className="btn-secondary" to={user ? user.role === 'ROLE_PATIENT' ? '/patient-app' : '/dashboard' : '/landing'}>Volver a CONTIGO</Link>
    <h1 className="text-3xl font-heading font-bold">Privacidad en esta demostración</h1>
    <p>CONTIGO es un proyecto universitario. Usa las cuentas y los datos ficticios disponibles; no ingreses información de salud de una persona real.</p>
    <section className="space-y-3"><h2 className="section-title">Qué se guarda</h2><p>El servidor conserva las respuestas de toma, mediciones, existencias, vínculos y alertas SOS con su fecha y hora. Los registros permiten que paciente y cuidador consulten el mismo seguimiento.</p><p>Las preferencias de lectura se guardan en este navegador. Las credenciales de sesión se guardan en la pestaña y se eliminan al cerrar sesión.</p></section>
    <section className="space-y-3"><h2 className="section-title">Voz y comunicación</h2><p>«Comunicarme» muestra texto a una persona cercana. Los mensajes se borran al cerrar el tablero o cambiar de página. La lectura en voz alta es opcional y utiliza las voces del navegador; algunas pueden depender del proveedor del sistema. No escribas datos sensibles para leerlos en voz alta.</p><p>La aplicación no activa el micrófono, la cámara ni la ubicación. No reconoce medicamentos con inteligencia artificial y no genera diagnósticos. Las fotografías son referencias visuales, no una identificación médica.</p></section>
    <section className="space-y-3"><h2 className="section-title">Quién puede consultar los registros</h2><p>El paciente y los cuidadores vinculados acceden mediante una sesión. Las bases de datos no se conectan directamente al navegador. En la instalación local, los registros se guardan en PostgreSQL en esta computadora. La versión publicada utiliza Vercel y PostgreSQL en Neon.</p><p>Las cuentas de demostración son públicas y compartidas: cualquier persona que entre con ellas puede ver sus registros sintéticos. No son adecuadas para guardar información confidencial.</p></section>
    <section className="space-y-3"><h2 className="section-title">Conservación y solicitudes</h2><p>Los registros de demostración permanecen hasta que el equipo los retire. No hay borrado automático programado ni un plazo de conservación aprobado para uso clínico real. Antes de un piloto real, el equipo debe definir responsables, plazos, consentimientos y un canal privado para ejercer derechos sobre los datos.</p><p>Para una consulta general puedes <a className="underline font-semibold" href="https://github.com/GDvega/PaginaWebContigo/issues/new" target="_blank" rel="noopener noreferrer">abrir una incidencia pública en GitHub (otra pestaña)</a>. No incluyas nombres, documentos, contraseñas ni información médica. Este canal requiere una cuenta y no sirve para solicitudes confidenciales.</p></section>
    <section className="space-y-3"><h2 className="section-title">Límites del SOS</h2><p>La alerta y su hora se registran en el dashboard de demostración. El tiempo de llegada de ambulancia es simulado: no existe atención clínica ni se moviliza una ambulancia.</p></section>
    <p>Versión académica v4.0 · Revisado el 1 de diciembre de 2026.</p>
    <Link className="btn-secondary" to="/accessibility">Consultar accesibilidad y ayuda</Link>
  </main>;
}
