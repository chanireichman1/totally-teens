export function fmtDate(d?: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) {
  if (!d) return '';
  return new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-US', opts);
}
export const dayLabel = (d?: string) => fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' });
export const nis = (n?: number) => `${Number(n || 0) < 0 ? '−' : ''}₪${Math.abs(Number(n || 0)).toLocaleString('en-US')}`;

/** Link to an activity in the schedule (opens it on its day). */
export const actHref = (a: { id: string; fields: { Date?: string } }) => `/admin/schedule?${a.fields.Date ? `day=${a.fields.Date}&` : ''}edit=${a.id}`;
