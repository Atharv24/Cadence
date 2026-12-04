const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const SHORT_WEEKDAYS_SUN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(key: string, delta: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + delta);
  return toDateKey(date);
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

/**
 * Returns ISO-8601 week key in format YYYY-Www (Monday–Sunday).
 */
export function getWeekKey(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const day = date.getDay() || 7; // Mon=1 .. Sun=7
  date.setDate(date.getDate() + 4 - day); // Nearest Thursday determines ISO week-year
  const isoYear = date.getFullYear();
  const thursdayUtc = Date.UTC(isoYear, date.getMonth(), date.getDate());
  const jan1Utc = Date.UTC(isoYear, 0, 1);
  const dayOfYear = Math.floor((thursdayUtc - jan1Utc) / 86400000) + 1;
  const weekNo = Math.ceil(dayOfYear / 7);
  return `${isoYear}-W${pad2(weekNo)}`;
}

function getWeekMondayKey(weekKey: string): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!match) {
    return getWeekMondayKey(getWeekKey(getTodayKey()));
  }
  const isoYear = Number(match[1]);
  const weekNo = Number(match[2]);
  const jan4 = new Date(isoYear, 0, 4);
  const jan4Day = jan4.getDay() || 7;
  const week1Monday = new Date(isoYear, 0, 4 - (jan4Day - 1));
  week1Monday.setDate(week1Monday.getDate() + (weekNo - 1) * 7);
  return toDateKey(week1Monday);
}

export function shiftWeekKey(weekKey: string, delta: number): string {
  const monday = getWeekMondayKey(weekKey);
  return getWeekKey(addDays(monday, delta * 7));
}

export function getWeekDates(weekKey: string): string[] {
  const monday = getWeekMondayKey(weekKey);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function formatWeekRange(weekKey: string): string {
  const dates = getWeekDates(weekKey);
  const start = parseDateKey(dates[0]);
  const end = parseDateKey(dates[6]);
  const startMonth = SHORT_MONTHS[start.getMonth()];
  const endMonth = SHORT_MONTHS[end.getMonth()];

  if (start.getFullYear() !== end.getFullYear()) {
    return `${startMonth} ${start.getDate()}, ${start.getFullYear()} – ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
  }
  if (start.getMonth() === end.getMonth()) {
    return `${startMonth} ${start.getDate()} – ${end.getDate()}, ${end.getFullYear()}`;
  }
  return `${startMonth} ${start.getDate()} – ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const totalMonths = y * 12 + ((m || 1) - 1) + delta;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12;
  return `${nextYear}-${pad2(nextMonth + 1)}`;
}

export function getMonthDates(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) => `${monthKey}-${pad2(i + 1)}`);
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inMonth: boolean;
}

/**
 * Returns Monday-first calendar grid cells for a given month.
 */
export function getMonthCalendarCells(monthKey: string): CalendarCell[] {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  const leadingEmpty = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const totalCells = Math.ceil((leadingEmpty + daysInMonth) / 7) * 7;

  const firstKey = `${monthKey}-01`;
  const cells: CalendarCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const offset = i - leadingEmpty;
    const dateKey = addDays(firstKey, offset);
    const parsed = parseDateKey(dateKey);
    cells.push({
      dateKey,
      dayNumber: parsed.getDate(),
      inMonth: dateKey.startsWith(monthKey),
    });
  }

  return cells;
}

export function formatDisplayDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${WEEKDAYS[d.getDay()]}, ${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatShortWeekday(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return SHORT_WEEKDAYS_SUN[d.getDay()];
}

export function formatShortMonthDay(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTH_NAMES[(m || 1) - 1]} ${y}`;
}
