const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const WEEKDAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function todayISO(now = new Date()): string {
  return toISODate(now)
}

export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

export function diffDays(from: string, to: string): number {
  const a = parseISODate(from).getTime()
  const b = parseISODate(to).getTime()
  return Math.round((b - a) / 86_400_000)
}

export function weekdayMon0(iso: string): number {
  const day = parseISODate(iso).getDay()
  return day === 0 ? 6 : day - 1
}

export function startOfWeekMonday(iso: string): string {
  return addDays(iso, -weekdayMon0(iso))
}

export function weekdayShort(iso: string): string {
  return WEEKDAYS[weekdayMon0(iso)] ?? 'Mon'
}

export function weekdayLong(iso: string): string {
  return WEEKDAYS_LONG[weekdayMon0(iso)] ?? 'Monday'
}

export function formatShortDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function formatLongDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })
}

export function formatWeekRange(start: string, end: string): string {
  return `${formatShortDate(start)} – ${formatShortDate(end)}`
}

export function defaultRaceDate(weeks: number, now = new Date()): string {
  const monday = startOfWeekMonday(toISODate(now))
  const raceWeekMonday = addDays(monday, (weeks - 1) * 7)
  return addDays(raceWeekMonday, 5)
}

export function clampDateToPlan(iso: string, start: string, end: string): string {
  if (iso < start) return start
  if (iso > end) return end
  return iso
}
