import { text, type Row } from './agentivity';

const NAMES: Record<string, string> = {
  planning: 'Team planning', 'awaiting approval': 'Waiting for an adviser', 'waiting for client': 'Waiting for the client',
  booked: 'Booked', 'on trip': 'On the road', done: 'Back home', cancelled: 'Cancelled',
};
export const statusName = (s: unknown) => NAMES[text(s).toLowerCase()] ?? (text(s) || 'Planning');
export const statusTone = (s: unknown) => {
  const k = text(s).toLowerCase();
  return k === 'booked' ? 'ok' : k === 'on trip' ? 'road' : k.includes('wait') || k.includes('approval') ? 'wait' : 'plan';
};

/** The trip to show for a client: the next one still to come, else the latest. */
export function headlineTrip(trips: Row[]) {
  const now = new Date().toISOString().slice(0, 10);
  const coming = trips.filter((t) => text(t.endDate) >= now).sort((a, b) => text(a.startDate).localeCompare(text(b.startDate)));
  return coming[0] ?? [...trips].sort((a, b) => text(b.startDate).localeCompare(text(a.startDate)))[0];
}
