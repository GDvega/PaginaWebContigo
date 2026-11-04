import { useEffect, useId, useRef, useState } from 'react';
import { Ambulance, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertEvent, User } from '../../types';
import { serviceFor } from '../../services/apiClient';
import { errorMessage } from '../../hooks/useAction';
import { useAppDialogFrame } from '../../hooks/useAppDialogFrame';
import { requestVibration } from '../../services/accessibleFeedback';
import { DEMO_AMBULANCE_ESTIMATE, formatSosTimestamp } from '../../domain/sos';
import styles from './PatientHelp.module.css';

type Props = { actor: User; patientId: string };

export function PatientHelp(props: Props) {
  return <SosRequest key={`${props.actor.id}:${props.patientId}`} {...props} />;
}

function SosRequest({ actor, patientId }: Props) {
  const [open, setOpen] = useState(false);
  const [alert, setAlert] = useState<AlertEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const operation = useRef<string>();
  const lock = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const client = useQueryClient();
  const id = useId();
  useAppDialogFrame(dialog, open);

  useEffect(() => {
    if (open && !dialog.current?.open) { dialog.current?.showModal(); heading.current?.focus(); }
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  async function requestHelp() {
    if (lock.current) return;
    lock.current = true;
    setOpen(true); setBusy(true); setError(''); setAlert(null);
    operation.current ??= crypto.randomUUID();
    try {
      const recorded = await serviceFor(actor).sos(patientId, operation.current);
      setAlert(recorded); operation.current = undefined;
      requestVibration();
      void client.invalidateQueries({ queryKey: ['patient-view'] });
      void client.invalidateQueries({ queryKey: ['sos-alerts'] });
    } catch (cause) { setError(errorMessage(cause)); }
    finally { lock.current = false; setBusy(false); }
  }

  const close = () => { if (!lock.current) setOpen(false); };

  return <>
    <button ref={trigger} type="button" className={styles.trigger} data-testid="patient-sos" aria-haspopup="dialog" aria-busy={busy} disabled={busy} onClick={() => void requestHelp()}>
      <ShieldAlert size={30} aria-hidden="true" />
      <span><strong>SOS · Pedir auxilio</strong><small>Enviar alerta a la clínica</small></span>
    </button>
    <dialog ref={dialog} data-testid="sos-dialog" className={styles.dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
      onCancel={event => { event.preventDefault(); close(); }}
      onClose={() => { setOpen(false); trigger.current?.focus(); }}>
      <p className={styles.eyebrow}>Clínica de demostración</p>
      <div className={styles.resultIcon} aria-hidden="true">{alert ? <CheckCircle2 size={34} /> : <ShieldAlert size={34} />}</div>
      <h2 ref={heading} tabIndex={-1} id={`${id}-title`}>{alert ? 'SOS enviado' : error ? 'No se pudo enviar el SOS' : 'Enviando SOS…'}</h2>
      <p id={`${id}-description`} className={styles.description}>{alert ? 'Tu solicitud de auxilio quedó registrada para la clínica y su panel de atención.' : error ? 'La solicitud no está confirmada. Puedes volver a intentarlo.' : 'Estamos registrando tu solicitud de auxilio.'}</p>
      {busy && <p role="status" className={styles.status}>Enviando la alerta…</p>}
      <div role="status" aria-atomic="true" className={styles.confirmation} data-testid="sos-confirmation">{alert && <>
        <p className={styles.requestTime}>Solicitado el <time dateTime={alert.timestamp}>{formatSosTimestamp(alert.timestamp)}</time></p>
        <div className={styles.arrival}><Ambulance size={29} aria-hidden="true" /><div><span>Tiempo estimado de ambulancia</span><strong>{DEMO_AMBULANCE_ESTIMATE}</strong></div></div>
        <p className={styles.demoNote}>Estimación simulada. Esta demostración no moviliza una ambulancia real.</p>
      </>}</div>
      {error && <div role="alert" className={styles.error}><p>{error}</p><button type="button" disabled={busy} onClick={() => void requestHelp()}>Reintentar envío</button></div>}
      <button type="button" className={styles.back} data-testid="sos-close" disabled={busy} onClick={close}>{alert ? 'Entendido' : 'Volver'}</button>
    </dialog>
  </>;
}
