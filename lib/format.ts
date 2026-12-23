const APP_TZ = 'Europe/Chisinau';

const getAppDateParts = (date: Date = new Date()): { year: number; month: number; day: number } => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TZ,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);
  return {
    year: Number(parts.find((part) => part.type === 'year')?.value),
    month: Number(parts.find((part) => part.type === 'month')?.value),
    day: Number(parts.find((part) => part.type === 'day')?.value),
  };
};

const nowInAppTz = (): Date => {
  const { year, month, day } = getAppDateParts();
  return new Date(Date.UTC(year, month - 1, day));
};

const toAppTzISO = (date: Date): string => {
  const { year, month, day } = getAppDateParts(date);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).toISOString();
};

export const formatMoney = (amount: number): string => {
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (iso: string): string => {
  const d = new Date(iso);
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: APP_TZ,
  });
};

const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

export const monthKey = (date: Date): string => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

export const monthLabel = (key: string): string => {
  const [y, m] = key.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
};

export const currentMonthKey = (): string => monthKey(nowInAppTz());

export const getMonthRange = (key: string): { start: string; end: string } => {
  const [y, m] = key.split('-').map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 1);
  return {
    start: toAppTzISO(start),
    end: toAppTzISO(end),
  };
};

export const defaultDateForMonth = (monthKeyStr: string): string => {
  const [y, m] = monthKeyStr.split('-').map(Number);
  const now = nowInAppTz();
  const lastDay = new Date(y, m, 0).getDate();
  const day = (y === now.getFullYear() && m === now.getMonth() + 1) ? now.getDate() : lastDay;
  const d = new Date(y, m - 1, Math.min(day, lastDay));
  return toAppTzISO(d).slice(0, 10);
};

export const generateMonthKeys = (count: number): string[] => {
  const keys: string[] = [];
  const now = nowInAppTz();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(monthKey(d));
  }
  return keys;
};

export const getChisinauToday = (): string => {
  const { year, month, day } = getAppDateParts();
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

export const formatDueDate = (dateStr: string): string => {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

// Accepts "YYYY-MM-DD" or "DD.MM.YYYY"; records made today keep the real
// current time instead of a fixed noon timestamp.
export const toChisinauISODate = (dateStr: string): string => {
  const trimmed = dateStr.trim();
  let iso = '';
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const ruMatch = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(trimmed);
  if (isoMatch) {
    iso = trimmed;
  } else if (ruMatch) {
    iso = `${ruMatch[3]}-${ruMatch[2]}-${ruMatch[1]}`;
  } else {
    return new Date().toISOString();
  }
  const [y, m, d] = iso.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  if (!y || !m || !d || m > 12 || d > 31 || parsed.getUTCFullYear() !== y || parsed.getUTCMonth() + 1 !== m || parsed.getUTCDate() !== d) {
    return new Date().toISOString();
  }
  if (iso === getChisinauToday()) return new Date().toISOString();
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).toISOString();
};
