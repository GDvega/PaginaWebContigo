import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake } from 'lucide-react';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { useAuth } from '../../context/AuthContext';
import './ContigoLandingPage.css';

const features = [
  { title: 'Seguir tu tratamiento', text: 'Mira qué medicamento te toca, a qué hora y marca si lo tomaste.', image: 'guia-tratamiento.jpg', alt: 'Un blíster de pastillas y un vaso de agua sobre una mesa de casa.' },
  { title: 'Anotar tus mediciones', text: 'Anota tu presión o tu peso. Puedes escribir un número a la vez.', image: 'blood_pressure.jpg', alt: 'Tensiómetro para medir la presión en casa.' },
  { title: 'Acompañar como cuidador', text: 'Consulta las tomas, la última medición y la próxima cita de la persona que cuidas.', image: 'guia-acompanar.jpg', alt: 'Una cuidadora y un adulto mayor consultan juntos el teléfono.' },
  { title: 'Leer con comodidad', text: 'Haz las letras más grandes o aumenta el contraste desde Opciones de lectura.', image: 'guia-lectura.png', alt: 'Vista del selector de tamaño de texto, con opciones del 100 al 200 por ciento.', preview: true },
  { title: 'Comunicarte por escrito', text: 'Elige una frase o escribe tu mensaje para mostrárselo a quien está contigo.', image: 'guia-comunicacion.png', alt: 'Vista de las frases disponibles con «Necesito ayuda» seleccionada.', preview: true },
  { title: 'Enviar un SOS de prueba', text: 'Pulsa SOS para avisar al cuidador. Su panel muestra la hora de la alerta. La atención es simulada.', image: 'guia-sos.png', alt: 'Vista del botón SOS de prueba de la aplicación.', preview: true },
];

export function ContigoLandingPage() {
  const { user } = useAuth();
  const patient = user?.role === 'ROLE_PATIENT';
  return <div className="contigo-home">
    <PublicHeader />
    <main id="main-content" tabIndex={-1} data-page-path="/landing">
      <section id="hero" className="home-cover" aria-labelledby="contigo-hero-title">
        <img className="home-cover-image" src="/images/contigo-en-casa.jpg" width="1600" height="900" alt="" />
        <div className="home-width home-cover-inner"><div className="home-copy">
          <h1 id="contigo-hero-title">Tu cuidado, <br/><em>día a día.</em></h1>
          <p>Registra tus medicamentos y mediciones desde casa. Tu cuidador puede consultar cómo vas.</p>
          <div className="home-access" id="para-quien">
            {user ? <Link className="home-entry" to={patient ? '/patient-app' : '/dashboard'} data-testid="btn-hero-access-web">{patient ? 'Volver a mi aplicación' : 'Volver a mi panel'}<ArrowRight aria-hidden="true" /></Link> : <>
              <Link className="home-entry" to="/login?cuenta=patient_dacio" data-testid="btn-hero-access-web">Entrar como paciente<ArrowRight aria-hidden="true" /></Link>
              <Link className="home-entry home-secondary" to="/login?cuenta=caregiver_demo">Entrar como cuidador<ArrowRight aria-hidden="true" /></Link>
            </>}
          </div>
        </div>
        </div>
      </section>
      <section id="como-funciona" className="home-guide" aria-labelledby="home-guide-title">
        <div className="home-width home-guide-grid" id="beneficios">
          <h2 id="home-guide-title">¿Qué puedes hacer en CONTIGO?</h2>
          <div className="home-stories">
            {features.map(({ title, text, image, alt, preview }) => <article className="home-story" key={image}>
              <div className="home-story-copy"><h3>{title}</h3><p>{text}</p></div>
              <div className={preview ? 'home-story-image home-story-preview' : 'home-story-image'}>
                <img src={`/images/${image}`} alt={alt} loading="lazy" decoding="async" />
              </div>
            </article>)}
          </div>
          <Link className="home-help" to="/accessibility">Consultar la ayuda de accesibilidad <ArrowRight size={18} aria-hidden="true"/></Link>
        </div>
      </section>
    </main>
    <footer className="home-footer"><div className="home-width"><div><strong><HeartHandshake aria-hidden="true"/>CONTIGO</strong><small>Demostración académica con datos ficticios.</small></div><nav aria-label="Enlaces al pie de CONTIGO"><Link to="/clinic">Portal de la clínica</Link><Link to="/privacy">Privacidad</Link></nav></div></footer>
  </div>;
}

