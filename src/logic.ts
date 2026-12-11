// Date and phone helpers (app)

const pad = (n: number) => String(n).padStart(2, '0');

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const showDate = (iso: string) => iso.split('-').reverse().join('/');

/** DD/MM/YYYY -> YYYY-MM-DD, null if invalid or in the future */
export function parseDob(text: string, now = new Date()): string | null {
  const m = text.trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [+m[1], +m[2], +m[3]];
  const date = new Date(y, mo - 1, d);
  if (y < 1900 || date.getDate() !== d || date.getMonth() !== mo - 1 || date > now) return null;
  return toISO(date);
}

/** Next birthday (today counts). 29 Feb falls on 28 Feb in normal years */
export function nextBirthday(dob: string, now = new Date()): Date {
  const [, m, d] = dob.split('-').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const inYear = (y: number) => {
    const x = new Date(y, m - 1, d);
    return x.getMonth() === m - 1 ? x : new Date(y, m - 1, d - 1);
  };
  const thisYear = inYear(today.getFullYear());
  return thisYear >= today ? thisYear : inYear(today.getFullYear() + 1);
}

export function daysToBirthday(dob: string, now = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((nextBirthday(dob, now).getTime() - today.getTime()) / 86_400_000);
}

export const ageOn = (dob: string, on: Date) => on.getFullYear() - Number(dob.slice(0, 4));

export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, '').replace(/^0+/, '');
  return d.length === 10 ? '91' + d : d;
}

export const validPhone = (p: string) => /^\d{11,15}$/.test(waNumber(p));
