const WITA_TIMEZONE = 'Asia/Makassar';

const witaFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: WITA_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function formatDateObjToWita(date: Date): string {
  if (Number.isNaN(date.getTime())) return '';
  const parts = witaFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const hh = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day} ${hh}:${map.minute}`;
}

/**
 * Mengonversi timestamp dari server (umumnya ISO UTC `+00:00` atau `Z`)
 * ke format standar WITA (`YYYY-MM-DD HH:mm`, Asia/Makassar / UTC+8).
 * String pendek `YYYY-MM-DD HH:mm` tanpa detik/zona waktu dianggap sudah lokal WITA agar tidak tergeser dua kali.
 */
export function formatToWitaDateTime(ts?: string | Date | null): string {
  if (!ts) return '';
  if (ts instanceof Date) return formatDateObjToWita(ts);

  const raw = String(ts).trim();
  if (!raw) return '';

  // Sudah berformat 'YYYY-MM-DD HH:mm' tanpa detik atau offset -> biarkan apa adanya
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(raw)) {
    return raw;
  }

  // Hanya tanggal 'YYYY-MM-DD' -> biarkan apa adanya
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  let normalized = raw;
  const hasExplicitTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
  if (!hasExplicitTz && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(raw)) {
    normalized = raw.replace(' ', 'T') + 'Z';
  } else if (hasExplicitTz && raw.includes(' ')) {
    normalized = raw.replace(' ', 'T');
  }

  const parsed = new Date(normalized);
  if (!Number.isNaN(parsed.getTime())) {
    return formatDateObjToWita(parsed);
  }

  return raw.includes('T') ? raw.replace('T', ' ').substring(0, 16) : raw;
}

/** Waktu saat ini dalam zona waktu WITA (`YYYY-MM-DD HH:mm`). */
export function nowWitaDateTime(): string {
  return formatDateObjToWita(new Date());
}

/** Mengurai timestamp WITA (`YYYY-MM-DD HH:mm`) atau ISO string menjadi objek Date yang akurat. */
export function parseWitaTimestampToDate(ts?: string | null): Date | null {
  if (!ts) return null;
  const raw = String(ts).trim();
  if (!raw) return null;

  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(raw)) {
    const d = new Date(`${raw.replace(' ', 'T')}:00+08:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const hasExplicitTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
  const normalized = !hasExplicitTz && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(raw)
    ? raw.replace(' ', 'T') + 'Z'
    : raw.replace(' ', 'T');
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}
