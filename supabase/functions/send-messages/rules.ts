// तारीख और phone के नियम (server पर)

/** भारत में आज की तारीख, YYYY-MM-DD */
export function indiaToday(now = new Date()): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export function isSaturday(day: string): boolean {
  return new Date(day + 'T00:00:00Z').getUTCDay() === 6;
}

/** 29 Feb वाले बच्चे का birthday साधारण साल में 28 Feb को */
export function isBirthday(dob: string, day: string): boolean {
  const y = Number(day.slice(0, 4));
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const md = day.slice(5);
  const born = dob.slice(5);
  return born === md || (!leap && born === '02-29' && md === '02-28');
}

export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, '').replace(/^0+/, '');
  return d.length === 10 ? '91' + d : d;
}
