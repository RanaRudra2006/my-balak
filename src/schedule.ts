export type Repeat = 'once' | 'weekly';
const WEEK = 7 * 86_400_000;

/** DD/MM/YYYY and 24-hour HH:MM (phone's local time) -> Date, or null if invalid */
export function parseWhen(date: string, time: string): Date | null {
  const d = date.trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  const t = time.trim().match(/^(\d{1,2})[:.](\d{2})$/);
  if (!d || !t || +t[1] > 23 || +t[2] > 59) return null;
  const out = new Date(+d[3], +d[2] - 1, +d[1], +t[1], +t[2]);
  return out.getDate() === +d[1] && out.getMonth() === +d[2] - 1 ? out : null;
}

/** Next time this message is due */
export function nextSend(sendAt: string, repeat: Repeat, now = Date.now()): Date {
  let at = new Date(sendAt).getTime();
  if (repeat === 'weekly' && at < now) at += Math.ceil((now - at) / WEEK) * WEEK;
  return new Date(at);
}
