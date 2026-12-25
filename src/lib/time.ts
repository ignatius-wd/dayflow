import type { Task } from './types'

export const MINUTE = 60_000
export const HOUR = 3_600_000
export const DAY = 86_400_000

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export function startOfDay(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function addDays(ts: number, days: number): number {
  const d = new Date(ts)
  d.setDate(d.getDate() + days)
  return d.getTime()
}

export function addMonths(ts: number, months: number): number {
  const d = new Date(ts)
  d.setDate(1)
  d.setMonth(d.getMonth() + months)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function startOfWeek(ts: number): number {
  const base = startOfDay(ts)
  const offset = (new Date(base).getDay() + 6) % 7
  return addDays(base, -offset)
}

export function startOfMonth(ts: number): number {
  const d = new Date(ts)
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function dayKey(ts: number): string {
  const d = new Date(ts)
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function fmtMonthYear(ts: number): string {
  const d = new Date(ts)
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export function fmtShortDate(ts: number): string {
  return new Date(ts).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
}

export function fmtDayHeading(ts: number, now = Date.now()): string {
  const day = startOfDay(ts)
  const diff = Math.round((day - startOfDay(now)) / DAY)
  const relative =
    diff === 0 ? 'Today'
    : diff === 1 ? 'Tomorrow'
    : diff === -1 ? 'Yesterday'
    : new Date(day).toLocaleDateString([], { weekday: 'long' })
  return `${relative} · ${new Date(day).toLocaleDateString([], { month: 'short', day: 'numeric' })}`
}

export function fmtWeekRange(start: number): string {
  const end = addDays(start, 6)
  const a = new Date(start)
  const b = new Date(end)
  const left = `${MONTHS[a.getMonth()].slice(0, 3)} ${a.getDate()}`
  const right =
    a.getMonth() === b.getMonth()
      ? `${b.getDate()}`
      : `${MONTHS[b.getMonth()].slice(0, 3)} ${b.getDate()}`
  return `${left} – ${right}`
}

export function fmtCountdown(ms: number): string {
  const total = Math.max(0, ms)
  const minutes = Math.round(total / MINUTE)
  if (minutes < 60) return `${Math.max(1, minutes)}m`
  const hours = Math.floor(minutes / 60)
  const restMinutes = minutes % 60
  if (hours < 24) return restMinutes ? `${hours}h ${restMinutes}m` : `${hours}h`
  const days = Math.floor(hours / 24)
  const restHours = hours % 24
  return restHours ? `${days}d ${restHours}h` : `${days}d`
}

/** Short label for the due chip on a card. */
export function dueText(dueAt: number, now = Date.now()): string {
  const diff = dueAt - now
  if (diff < 0) return `Overdue ${fmtCountdown(-diff)}`
  if (diff < 40 * MINUTE) return `Due in ${fmtCountdown(diff)}`
  if (dayKey(dueAt) === dayKey(now)) return `${fmtTime(dueAt)} · ${fmtCountdown(diff)} left`
  const tomorrow = addDays(startOfDay(now), 1)
  if (dayKey(dueAt) === dayKey(tomorrow)) return `Tomorrow · ${fmtTime(dueAt)}`
  return `${fmtShortDate(dueAt)} · ${fmtTime(dueAt)}`
}

export function toLocalInput(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number) => `${n}`.padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function fromLocalInput(value: string): number | null {
  if (!value) return null
  const ts = new Date(value).getTime()
  return Number.isFinite(ts) ? ts : null
}

export interface RangeStats {
  total: number
  done: number
  onTime: number
  late: number
  overdue: number
  upcoming: number
  score: number | null
  completion: number
}

export function statsForRange(tasks: Task[], from: number, to: number, now = Date.now()): RangeStats {
  const items = tasks.filter((t) => t.dueAt >= from && t.dueAt < to)
  let done = 0
  let onTime = 0
  let late = 0
  let overdue = 0
  let upcoming = 0
  for (const t of items) {
    if (t.completedAt) {
      done += 1
      if (t.completedAt <= t.dueAt) onTime += 1
      else late += 1
    } else if (t.dueAt < now) {
      overdue += 1
    } else {
      upcoming += 1
    }
  }
  const total = items.length
  const score =
    total === 0
      ? null
      : Math.max(0, Math.min(100, Math.round(100 - overdue * 24 - late * 12 - upcoming * 3)))
  return {
    total,
    done,
    onTime,
    late,
    overdue,
    upcoming,
    score,
    completion: total ? Math.round((done / total) * 100) : 0,
  }
}

export function healthLabel(score: number | null): string {
  if (score === null) return 'No tasks yet'
  if (score >= 90) return 'Excellent'
  if (score >= 75) return 'Doing good'
  if (score >= 55) return 'Average'
  if (score >= 35) return 'Needs work'
  return 'Poor'
}

export function healthHint(stats: RangeStats): string {
  if (stats.total === 0) return 'Add a task to start your day.'
  if (stats.overdue > 0) return `${stats.overdue} overdue. Clear them to lift your score.`
  if (stats.late > 0) return `${stats.late} finished late. A little earlier next time.`
  if (stats.done === stats.total) return 'Everything is done. Strong day.'
  return `${stats.upcoming} still open. Keep the pace.`
}

export function weekLabel(stats: RangeStats): string {
  if (stats.total === 0) return 'No tasks this week'
  if (stats.done === stats.total && stats.late === 0) return 'Perfect week'
  if ((stats.score ?? 0) >= 85) return 'Good week'
  if ((stats.score ?? 0) >= 65) return 'Steady week'
  if ((stats.score ?? 0) >= 45) return 'Average week'
  return 'Rough week'
}
