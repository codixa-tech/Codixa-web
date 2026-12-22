// The SLA clock in the browser: same rules as backend/support/sla.py (keep the two in step).
// Working hours are Sunday to Thursday, 09:00-17:00 Cairo time, except official holidays.
const TZ = 'Africa/Cairo';
export const OPEN = 9;
export const CLOSE = 17;
const HOUR = 3600e3;
const BDAY = (CLOSE - OPEN) * HOUR;

export const PRIORITIES = ['urgent', 'medium', 'low'];
export const TARGETS = {
  urgent: { response: 2 * HOUR, resolve: 8 * HOUR, escalate: null },
  medium: { response: 8 * HOUR, resolve: 3 * BDAY, escalate: BDAY },
  low: { response: BDAY, resolve: 7 * BDAY, escalate: 3 * BDAY },
};

const fmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });

/** Cairo wall clock of an instant, encoded as a UTC timestamp so it can be compared and formatted. */
function wall(ms) {
  const p = Object.fromEntries(fmt.formatToParts(ms).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) + (ms % 1000);
}

/** The instant at which Cairo clocks show this wall time. */
function instant(w) {
  const guess = w - (wall(w) - w);
  return guess - (wall(guess) - w);
}

const DAY = 24 * HOUR;
const startOfDay = (w) => Math.floor(w / DAY) * DAY;

/** One calendar day in Cairo: `date` (YYYY-MM-DD), its opening hours, and whether the clock runs at all. */
function dayAt(d, holidays) {
  const date = new Date(d).toISOString().slice(0, 10);
  const holiday = holidays.includes(date);
  const weekend = new Date(d).getUTCDay() > 4;
  return { date, holiday, works: !holiday && !weekend, open: instant(d + OPEN * HOUR), close: instant(d + CLOSE * HOUR) };
}

/** Calendar days in Cairo, starting with the day of `from`. */
export function days(from, count, holidays = []) {
  const first = startOfDay(wall(from));
  return Array.from({ length: count }, (_, i) => dayAt(first + i * DAY, holidays));
}

/** The moment `ms` of working time have passed since `start`. */
export function addWork(start, ms, holidays = []) {
  let left = ms;
  for (let d = startOfDay(wall(start)); ; d += DAY) {
    const day = dayAt(d, holidays);
    if (!day.works) continue;
    const begin = Math.max(start, day.open);
    const available = day.close - begin;
    if (available <= 0) continue;
    if (left <= available) return begin + left;
    left -= available;
  }
}

/** Is the clock running at this moment? If not, `next` is when it starts again. */
export function clockNow(now, holidays = []) {
  const [today] = days(now, 1, holidays);
  const running = today.works && now >= today.open && now < today.close;
  return { running, next: running ? null : addWork(now, 0, holidays) };
}

export function deadlines(createdAt, priority, holidays = []) {
  const t = TARGETS[priority];
  return { response: addWork(createdAt, t.response, holidays), resolve: addWork(createdAt, t.resolve, holidays) };
}

/** Format an instant in Cairo time. */
export const cairo = (ms, locale, opts) => new Intl.DateTimeFormat(locale, { timeZone: TZ, ...opts }).format(ms);
