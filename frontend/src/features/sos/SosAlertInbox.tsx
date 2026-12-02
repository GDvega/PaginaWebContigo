import { useId } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePatient } from '../../context/PatientContext';
import { serviceFor } from '../../services/apiClient';
import { ApiError } from '../../services/http/apiTransport';
import type { AlertEvent } from '../../types';
import { formatSosTimestamp } from '../../domain/sos';
import styles from './SosAlertInbox.module.css';

export function SosAlertInbox() {
  const { user } = useAuth();
  const { patients } = usePatient();
  const client = useQueryClient();
  const id = useId();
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
      return alerts.filter(alert => alert.type === 'PANIC_BUTTON' && !alert.isResolved)
        .sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp));
    },
    retry: false, refetchInterval: 3000, refetchIntervalInBackground: true,
  });

  if (!user || user.role === 'ROLE_PATIENT') return null;
  const alerts = query.data ?? [];
  return <section className={`${styles.inbox} ${alerts.length ? styles.urgent : ''}`} aria-labelledby={`${id}-title`} data-testid="sos-alerts">
    <div className={styles.heading}>
      <BellRing size={23} aria-hidden="true" />
      <div><h2 id={`${id}-title`}>Alertas SOS</h2><p role="status">{alerts.length ? `${alerts.length} ${alerts.length === 1 ? 'solicitud de auxilio' : 'solicitudes de auxilio'}` : query.isPending && patients.length ? 'Comprobando alertas…' : 'Sin solicitudes de auxilio pendientes'}</p></div>
    </div>
    {query.error && <div role="alert" className={styles.error}><p>No se pudo actualizar las alertas SOS.</p><button type="button" onClick={() => void query.refetch()}>Volver a comprobar</button></div>}
    <ul className={styles.list} aria-live="polite" aria-relevant="additions">{alerts.map(alert => <li key={alert.id} data-testid="sos-alert" data-alert-id={alert.id}>
      <ShieldAlert size={24} aria-hidden="true" />
      <div><strong>{alert.patientName || patients.find(patient => patient.id === alert.patientId)?.fullName || 'Paciente'}</strong><p>Solicitó auxilio con el botón SOS.</p><time dateTime={alert.timestamp}>Solicitado el {formatSosTimestamp(alert.timestamp)}</time></div>
    </li>)}</ul>
  </section>;
}
