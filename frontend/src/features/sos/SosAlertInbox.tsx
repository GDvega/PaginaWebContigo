import { useId, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, ShieldAlert, Trash2 } from 'lucide-react';
import type { AlertEvent } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { usePatient } from '../../context/PatientContext';
import { serviceFor } from '../../services/apiClient';
import { ApiError } from '../../services/http/apiTransport';
import { formatSosTimestamp } from '../../domain/sos';
import styles from './SosAlertInbox.module.css';

export function SosAlertInbox() {
  const { user } = useAuth();
  const { patients } = usePatient();
  const client = useQueryClient();
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const [undo, setUndo] = useState<AlertEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const patientIds = patients.map(patient => patient.id).sort().join(',');
  const query = useQuery({
    queryKey: ['sos-alerts', user?.id, user?.organizationId, patientIds],
    enabled: !!user && user.role !== 'ROLE_PATIENT' && patients.length > 0,
    queryFn: async ({ signal }) => {
      const alerts: AlertEvent[] = [];
      const api = serviceFor(user!);
      // Keep HTTP/1.1 connections available for navigation and the selected patient's stream.
      for (let offset = 0; offset < patients.length; offset += 3) {
        signal.throwIfAborted();
        const batch = await Promise.all(patients.slice(offset, offset + 3).map(async patient => {
          try { return await api.alerts(patient.id, signal); }
          catch (error) {
            if (!(error instanceof ApiError && error.status === 403)) throw error;
            void client.invalidateQueries({ queryKey: ['patients'] }, { cancelRefetch: false });
            return [];
          }
        }));
        alerts.push(...batch.flat());
      }
      return alerts.filter(alert => (alert.type === 'PANIC_BUTTON' || alert.type === 'PRESSURE_RANGE') && !alert.isResolved && alert.notificationStatus !== 'DISMISSED')
        .sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp));
    },
    retry: false, refetchInterval: 3000, refetchIntervalInBackground: true,
  });

  if (!user || user.role === 'ROLE_PATIENT') return null;
  const alerts = query.data ?? [];
  async function changeNotifications(items: AlertEvent[], restoring = false) {
    if (!user || busy || !items.length) return;
    setBusy(true);
    setNotice('');
    const api = serviceFor(user);
    const succeeded: AlertEvent[] = [];
    const failed: AlertEvent[] = [];
    for (const item of items) {
      try {
        if (restoring) await api.restoreAlert(item.patientId, item.id);
        else await api.dismissAlert(item.patientId, item.id);
        succeeded.push(item);
      } catch { failed.push(item); }
    }
    if (restoring) setUndo(failed);
    else if (succeeded.length) setUndo(succeeded);
    await Promise.all([
      query.refetch(),
      client.invalidateQueries({ queryKey: ['patient-view'] }),
    ]);
    setBusy(false);
    const result = restoring ? 'restaurada' : 'eliminada';
    const count = succeeded.length;
    const feedback = count === 1 ? `1 notificación ${result}.` : `${count} notificaciones ${result}s.`;
    setNotice(failed.length ? `${feedback} No se pudo completar la acción en ${failed.length}. Vuelve a intentarlo.` : feedback);
    heading.current?.focus();
  }
  function clearVisible() {
    const snapshot = [...alerts];
    const target = snapshot.length === 1 ? 'esta notificación' : `estas ${snapshot.length} notificaciones`;
    if (window.confirm(`¿Eliminar ${target} del panel compartido? El historial de solicitudes se conserva.`)) {
      void changeNotifications(snapshot);
    }
  }
  return <section className={`${styles.inbox} ${alerts.length ? styles.urgent : ''}`} aria-labelledby={`${id}-title`} data-testid="sos-alerts">
    <div className={styles.heading}>
      <BellRing size={23} aria-hidden="true" />
      <div><h2 ref={heading} tabIndex={-1} id={`${id}-title`}>Alertas de seguimiento</h2><p role="status">{alerts.length ? `${alerts.length} ${alerts.length === 1 ? 'aviso pendiente' : 'avisos pendientes'}` : query.isPending && patients.length ? 'Comprobando alertas…' : 'Sin avisos pendientes'}</p></div>
      {alerts.length > 0 && <button type="button" className={styles.action} disabled={busy} onClick={clearVisible}>Eliminar todas</button>}
    </div>
    <div className={styles.feedback}><span role="status">{busy ? 'Actualizando notificaciones…' : notice}</span>
      {undo.length > 0 && <button type="button" className={styles.action} disabled={busy} onClick={() => void changeNotifications(undo, true)}>Deshacer</button>}
    </div>
    {query.error && <div role="alert" className={styles.error}><p>No se pudieron actualizar las alertas.</p><button type="button" onClick={() => void query.refetch()}>Volver a comprobar</button></div>}
    <ul className={styles.list} aria-live="polite" aria-relevant="additions">{alerts.map(alert => <li key={alert.id} data-testid={alert.type === 'PRESSURE_RANGE' ? 'pressure-alert' : 'sos-alert'} data-alert-id={alert.id}>
      <ShieldAlert size={24} aria-hidden="true" />
      <div><strong>{alert.patientName || patients.find(patient => patient.id === alert.patientId)?.fullName || 'Paciente'}</strong><p>{alert.type === 'PRESSURE_RANGE' ? `${alert.title}. ${alert.description}` : 'Solicitó auxilio con el botón SOS.'}</p><time dateTime={alert.timestamp}>{alert.type === 'PRESSURE_RANGE' ? 'Medición del' : 'Solicitado el'} {formatSosTimestamp(alert.timestamp)}</time>
        <button type="button" className={styles.action} disabled={busy} aria-label={`Eliminar notificación de ${alert.patientName || 'paciente'} del ${formatSosTimestamp(alert.timestamp)}`} onClick={() => void changeNotifications([alert])}><Trash2 size={16} aria-hidden="true" />Eliminar</button>
      </div>
    </li>)}</ul>
  </section>;
}
