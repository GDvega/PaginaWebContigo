import { useEffect, useState } from 'react';

/** Connectivity is a hint, never proof that a write reached the server. */
export function ConnectionNotice() {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener('online', update); window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  return <div role="status" aria-live="polite" className={offline ? 'connection-notice' : 'sr-only'}>{offline && <><strong>Sin conexión a internet.</strong> Conserva esta página abierta. Los registros no se envían automáticamente: cuando vuelva la conexión, revisa el resultado y vuelve a intentar guardar.</>}</div>;
}
