export const DEMO_AMBULANCE_ESTIMATE = '15–20 minutos';

export function formatSosTimestamp(timestamp: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima', dateStyle: 'medium', timeStyle: 'short', hour12: false,
  }).format(new Date(timestamp));
}
