import type { Category } from './types'
import {
  DAY,
  HOUR,
  MINUTE,
  addDays,
  dayKey,
  startOfDay,
} from './time'

export interface CategoryMeta {
  label: string
  hours: number
  note: string
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  general: { label: 'General', hours: 24, note: '24 hr limit' },
  communication: { label: 'Communication', hours: 3, note: '3 hr limit' },
  work: { label: 'Work', hours: 12, note: '12 hr limit' },
  learning: { label: 'Learning', hours: 16, note: '16 hr limit' },
  assignment: { label: 'Assignment', hours: 48, note: 'You set the limit' },
}

export const CATEGORY_ORDER: Category[] = [
  'general',
  'communication',
  'work',
  'learning',
  'assignment',
]

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
}

const NUM = '(\\d+(?:\\.\\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|a|an|half)'

function toNumber(raw: string): number {
  if (/^\d/.test(raw)) return parseFloat(raw)
  if (raw === 'a' || raw === 'an') return 1
  if (raw === 'half') return 0.5
  return NUMBER_WORDS[raw] ?? 1
}

export interface TimeLimit {
  /** Duration in milliseconds, when the text gives an amount of time. */
  ms?: number
  /** Fixed moment, when the text gives a clock time or a day. */
  dueAt?: number
  label: string
}

const UNITS: { pattern: string; ms: number; label: string }[] = [
  { pattern: '(?:minutes?|mins?|min)', ms: MINUTE, label: 'min' },
  { pattern: '(?:hours?|hrs?|hr)', ms: HOUR, label: 'hr' },
  { pattern: '(?:days?)', ms: DAY, label: 'day' },
  { pattern: '(?:weeks?|wks?)', ms: 7 * DAY, label: 'week' },
  { pattern: '(?:months?|mos?)', ms: 30 * DAY, label: 'month' },
]

const WEEKDAY_RE = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/

const WEEKDAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

const MONTH_NUMBERS: Record<string, number> = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2, april: 3, apr: 3,
  may: 4, june: 5, jun: 5, july: 6, jul: 6, august: 7, aug: 7,
  september: 8, sept: 8, sep: 8, october: 9, oct: 9, november: 10, nov: 10,
  december: 11, dec: 11,
}

const MONTH_NAMES =
  'january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec'

interface DateHit {
  /** Local midnight of the day. */
  ts: number
  /** True for “today”, which moves to tomorrow when its hour is gone. */
  roll: boolean
}

function localDay(year: number, month: number, day: number): number | null {
  if (month < 0 || month > 11 || day < 1 || day > 31) return null
  const date = new Date(year, month, day, 0, 0, 0, 0)
  if (date.getMonth() !== month || date.getDate() !== day) return null
  return date.getTime()
}

function dayWithYear(month: number, day: number, year: number | null, now: number): number | null {
  if (year !== null) return localDay(year, month, day)
  const current = new Date(now).getFullYear()
  const sameYear = localDay(current, month, day)
  if (sameYear !== null && sameYear >= startOfDay(now)) return sameYear
  return localDay(current + 1, month, day)
}

/** Read a fixed day from free text, e.g. “25 Dec”, “2026-12-25”, “next Friday”. */
function findDate(t: string, now: number): DateHit | null {
  const iso = /\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/.exec(t)
  if (iso) {
    const ts = localDay(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10))
    if (ts !== null) return { ts, roll: false }
  }

  const slash = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(t)
  if (slash) {
    let day = parseInt(slash[1], 10)
    let month = parseInt(slash[2], 10)
    if (month > 12 && day <= 12) {
      const swap = day
      day = month
      month = swap
    }
    const rawYear = slash[3]
    const year =
      rawYear === undefined ? null : rawYear.length === 2 ? 2000 + Number(rawYear) : Number(rawYear)
    const ts = dayWithYear(month - 1, day, year, now)
    if (ts !== null) return { ts, roll: false }
  }

  const dashed = /\b(\d{1,2})[.-](\d{1,2})[.-](\d{2,4})\b/.exec(t)
  if (dashed) {
    let day = parseInt(dashed[1], 10)
    let month = parseInt(dashed[2], 10)
    if (month > 12 && day <= 12) {
      const swap = day
      day = month
      month = swap
    }
    const rawYear = dashed[3]
    const year = rawYear.length === 2 ? 2000 + Number(rawYear) : Number(rawYear)
    const ts = dayWithYear(month - 1, day, year, now)
    if (ts !== null) return { ts, roll: false }
  }

  const named = new RegExp(
    `(?:\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?)?(${MONTH_NAMES})\\b(?:\\s+(\\d{1,2})(?:st|nd|rd|th)?)?(?:,?\\s+(\\d{4}))?`,
  ).exec(t)
  if (named) {
    const day = named[3] ? parseInt(named[3], 10) : named[1] ? parseInt(named[1], 10) : null
    if (day !== null) {
      const ts = dayWithYear(
        MONTH_NUMBERS[named[2]],
        day,
        named[4] ? parseInt(named[4], 10) : null,
        now,
      )
      if (ts !== null) return { ts, roll: false }
    }
  }

  const base = startOfDay(now)
  if (/\bday\s+after\s+tomorrow\b/.test(t)) return { ts: addDays(base, 2), roll: false }
  if (/\btomorrow\b/.test(t)) return { ts: addDays(base, 1), roll: false }
  if (/\b(today|tonight|end\s+of\s+day|eod|this\s+evening)\b/.test(t)) {
    return { ts: base, roll: true }
  }
  if (/\bnext\s+week\b/.test(t)) return { ts: addDays(base, 7), roll: false }

  const weekday = WEEKDAY_RE.exec(t)
  if (weekday) {
    const target = WEEKDAY_NAMES.indexOf(weekday[1])
    const current = new Date(now).getDay()
    let delta = (target - current + 7) % 7
    if (delta === 0) delta = 7
    return { ts: addDays(base, delta), roll: false }
  }

  const ordinal = /\bon\s+the\s+(\d{1,2})(?:st|nd|rd|th)\b/.exec(t)
  if (ordinal) {
    const day = parseInt(ordinal[1], 10)
    const today = new Date(now)
    const thisMonth = localDay(today.getFullYear(), today.getMonth(), day)
    if (thisMonth !== null && thisMonth >= base) return { ts: thisMonth, roll: false }
    const next = new Date(today.getFullYear(), today.getMonth() + 1, 1)
    const ts = localDay(next.getFullYear(), next.getMonth(), day)
    if (ts !== null) return { ts, roll: false }
  }

  return null
}

interface ClockHit {
  hour: number
  minute: number
  /** True when nothing said which half of the day it is, e.g. “by 11”. */
  bare?: boolean
}

const MINUTE_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, quarter: 15, half: 30,
  'twenty-five': 25, 'twenty five': 25,
}

const MINUTE_WORD_RE =
  'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|quarter|half|twenty-five|twenty five'

const PERIOD_WORD_RE = 'morning|afternoon|evening|night|tonight|tonite'

function minuteValue(raw: string): number | null {
  if (/^\d+$/.test(raw)) return parseInt(raw, 10)
  const value = MINUTE_WORDS[raw]
  return value === undefined ? null : value
}

function hourWordValue(raw: string): number | null {
  if (/^\d+$/.test(raw)) {
    const value = parseInt(raw, 10)
    return value >= 0 && value <= 24 ? value : null
  }
  const value = NUMBER_WORDS[raw]
  return value === undefined ? null : value
}

/** Turn an hour and a word like “evening” into a 24 hour clock hour. */
function applyPeriod(hour: number, period: string): number {
  const p = period.replace(/\./g, '').toLowerCase()
  const half = hour % 12
  if (p.startsWith('a')) return half
  if (p.startsWith('p')) return hour === 12 ? 12 : half + 12
  if (p === 'morning') return hour === 12 ? 0 : half
  if (p === 'afternoon') return hour === 12 ? 12 : half + 12
  // evening, night, tonight
  return hour === 12 ? 0 : half + 12
}

/**
 * Read a clock time from free text: “3:30 pm”, “16:30”, “430 evening”,
 * “4 in the afternoon”, “5 minutes to midnight”, “quarter past six”, “noon”,
 * “by 11”.
 */
function findClock(t: string): ClockHit | null {
  // “5 minutes to midnight”, “quarter to 6”, “ten before noon”
  const before = new RegExp(
    `\\b(\\d{1,2}|${MINUTE_WORD_RE})\\s*(?:minutes?|mins?)?\\s*(?:to|before|till|until)\\s+(midnight|noon|midday|\\d{1,2}|${MINUTE_WORD_RE})\\b`,
  ).exec(t)
  if (before) {
    const amount = minuteValue(before[1])
    if (amount !== null && amount > 0 && amount < 60) {
      const ref = before[2]
      let anchor: ClockHit | null = null
      if (ref === 'midnight') anchor = { hour: 0, minute: 0 }
      else if (ref === 'noon' || ref === 'midday') anchor = { hour: 12, minute: 0 }
      else {
        const hour = hourWordValue(ref)
        if (hour !== null) anchor = { hour: hour % 24, minute: 0, bare: true }
      }
      if (anchor) {
        const total = (anchor.hour * 60 + anchor.minute - amount + 1440) % 1440
        return { hour: Math.floor(total / 60), minute: total % 60, bare: anchor.bare }
      }
    }
  }

  // “half past 4”, “quarter past six”, “twenty past ten”
  const past = new RegExp(
    `\\b(${MINUTE_WORD_RE})\\s*(?:minutes?\\s*)?(?:past|after)\\s+(\\d{1,2}|${MINUTE_WORD_RE})\\b`,
  ).exec(t)
  if (past) {
    const amount = minuteValue(past[1])
    const hour = hourWordValue(past[2])
    if (amount !== null && hour !== null && amount < 60) {
      return { hour: hour % 24, minute: amount, bare: true }
    }
  }

  const period = `(a\\.?m\\.?|p\\.?m\\.?|${PERIOD_WORD_RE}|o'?clock)`

  // “430 evening”, “1130pm”, “930 in the morning”
  const tight = new RegExp(`\\b(\\d{1,2})([0-5]\\d)\\s*(?:${period})\\b`).exec(t)
  if (tight) {
    const hour = parseInt(tight[1], 10)
    const minute = parseInt(tight[2], 10)
    if (hour <= 24) return { hour: applyPeriod(hour, tight[3]), minute }
  }

  // “3:30 pm”, “4.30 evening”
  const clockPeriod = new RegExp(`\\b(\\d{1,2})[:.]([0-5]\\d)\\s*(?:${period})\\b`).exec(t)
  if (clockPeriod) {
    const hour = parseInt(clockPeriod[1], 10)
    const minute = parseInt(clockPeriod[2], 10)
    if (hour <= 24) return { hour: applyPeriod(hour, clockPeriod[3]), minute }
  }

  // “at 430”, “by 0930”
  const digits = /\b(?:at|by|before|until|till|around|about|@)\s+(\d{3,4})\b/.exec(t)
  if (digits) {
    const value = parseInt(digits[1], 10)
    const hour = Math.floor(value / 100)
    const minute = value % 100
    if (hour <= 24 && minute < 60) return { hour: hour % 24, minute, bare: true }
  }

  // “14:00”, “9:45”
  const h24 = /\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(t)
  if (h24) return { hour: parseInt(h24[1], 10), minute: parseInt(h24[2], 10) }

  // “4 evening”, “4pm”, “12 noon”, “7 in the morning”
  const hourPeriod = new RegExp(
    `\\b(\\d{1,2})\\s*(?:o'?clock\\s*)?(?:in\\s+the\\s+|at\\s+|this\\s+)?(${PERIOD_WORD_RE}|noon|midday|a\\.?m\\.?|p\\.?m\\.?)\\b`,
  ).exec(t)
  if (hourPeriod) {
    const hour = parseInt(hourPeriod[1], 10)
    if (hour <= 24) {
      const word = hourPeriod[2]
      if (word === 'noon' || word === 'midday') {
        return { hour: hour % 12 === 0 ? 12 : hour % 12, minute: 0 }
      }
      return { hour: applyPeriod(hour, word), minute: 0 }
    }
  }

  if (/\b(midday|noon|lunchtime)\b/.test(t)) return { hour: 12, minute: 0 }
  if (/\bmidnight\b/.test(t)) return { hour: 0, minute: 0 }

  // “by 11”, “at 5:30”, “around 7” — the reading is picked from the clock
  const bare = /\b(?:at|by|before|until|till|around|about|@)\s+(\d{1,2})(?::([0-5]\d))?\b(?!\s*[:.\d])/.exec(t)
  if (bare) {
    const hour = parseInt(bare[1], 10)
    if (hour <= 24) {
      return { hour: hour % 24, minute: bare[2] ? parseInt(bare[2], 10) : 0, bare: true }
    }
  }

  // “11ish”, “8 o'clock”
  const ish = /\b(\d{1,2})\s*(?:ish|o'?clock)\b/.exec(t)
  if (ish) {
    const hour = parseInt(ish[1], 10)
    if (hour <= 24) return { hour: hour % 24, minute: 0, bare: true }
  }

  return null
}

function findDuration(t: string): { ms: number; label: string } | null {
  let best: { index: number; ms: number; amount: number; label: string } | null = null
  for (const unit of UNITS) {
    const re = new RegExp(`${NUM}\\s*${unit.pattern}\\b`, 'g')
    const match = re.exec(t)
    if (!match) continue
    const amount = toNumber(match[1])
    if (!Number.isFinite(amount) || amount <= 0) continue
    if (best === null || match.index < best.index) {
      best = { index: match.index, ms: amount * unit.ms, amount, label: unit.label }
    }
  }
  if (!best) return null
  const rounded = Math.round(best.amount * 100) / 100
  return { ms: best.ms, label: `${rounded} ${best.label}${rounded === 1 ? '' : 's'}` }
}

function atDay(base: number, clock: ClockHit): number {
  const date = new Date(base)
  date.setHours(clock.hour, clock.minute, 0, 0)
  return date.getTime()
}

/** For a bare hour, take the next time it comes around: “by 11” at 8pm is 11pm. */
function nextBareHour(now: number, clock: ClockHit): number {
  const points: number[] = []
  for (const offset of [0, 1]) {
    for (const hour of [clock.hour % 24, (clock.hour + 12) % 24]) {
      points.push(atDay(addDays(now, offset), { hour, minute: clock.minute }))
    }
  }
  const future = points.filter((point) => point > now)
  // Take the nearest day, then a daytime hour, so “by 11” at 8pm is 11pm.
  const days = (point: number) =>
    Math.round((startOfDay(point) - startOfDay(now)) / DAY)
  const rank = (point: number) => {
    const hour = new Date(point).getHours()
    return hour >= 7 && hour <= 22 ? 0 : 1
  }
  future.sort((a, b) => days(a) - days(b) || rank(a) - rank(b) || a - b)
  return future[0] ?? points[points.length - 1]
}

/**
 * Read a due moment from free text. It understands a fixed day and clock time
 * (“25 Dec at 3:30 pm”, “2026-12-25 14:00”, “Friday 9am”, “on the 30th”) and
 * relative limits (“in 2 days”, “tomorrow”, “by 5pm”).
 */
export function parseTimeLimit(text: string, now = Date.now()): TimeLimit | null {
  const t = ` ${text.toLowerCase()} `
  const date = findDate(t, now)
  const clock = findClock(t)
  const duration = findDuration(t)

  if (date) {
    let ts: number
    if (clock?.bare) {
      // “Friday at 11” most likely means the morning; “Friday at 3” the afternoon.
      const hour = clock.hour <= 7 ? clock.hour + 12 : clock.hour
      ts = atDay(date.ts, { hour: hour % 24, minute: clock.minute })
    } else {
      ts = atDay(date.ts, clock ?? { hour: 18, minute: 0 })
    }
    if (date.roll && ts <= now) ts = addDays(ts, 1)
    return { dueAt: ts, label: dueLabelFor(ts, now) }
  }

  if (clock) {
    let ts = clock.bare ? nextBareHour(now, clock) : atDay(now, clock)
    if (ts <= now) ts = addDays(ts, 1)
    return { dueAt: ts, label: dueLabelFor(ts, now) }
  }

  if (duration) return { ms: duration.ms, label: duration.label }

  return null
}

interface Rule {
  category: Category
  weight: number
  words: string[]
}

const RULES: Rule[] = [
  {
    category: 'assignment',
    weight: 3,
    words: [
      'assignment', 'homework', 'submit', 'submission', 'hand in', 'turn in',
      'essay', 'thesis', 'dissertation', 'coursework', 'quiz', 'exam', 'midterm',
      'rubric', 'professor', 'lecturer', 'lecture hall', 'coursework', 'lab report',
      'bibliography', 'citation', 'word count', 'marking',
    ],
  },
  {
    category: 'assignment',
    weight: 2,
    words: ['report', 'paper', 'research', 'literature review', 'deadline', 'draft', 'grade'],
  },
  {
    category: 'assignment',
    weight: 1,
    words: ['school', 'college', 'university', 'class', 'module', 'semester', 'term'],
  },
  {
    category: 'work',
    weight: 3,
    words: [
      'client', 'boss', 'manager', 'standup', 'stand-up', 'sprint', 'invoice',
      'payroll', 'kpi', 'office', 'shift', 'colleague', 'coworker', 'ticket',
      'jira', 'pull request', 'deploy', 'deployment', 'code review', 'bug',
      'interview', 'onboarding', 'contract', 'stakeholder', 'quarterly', 'roadmap',
      'deliverable', 'board meeting', 'timesheet',
    ],
  },
  {
    category: 'work',
    weight: 2,
    words: [
      'meeting', 'deck', 'slides', 'project', 'presentation', 'proposal',
      'launch', 'budget', 'hire', 'team', 'department', 'sync', 'briefing',
      'agenda', 'release', 'pipeline', 'requirement', 'spec',
    ],
  },
  {
    category: 'work',
    weight: 1,
    words: ['work', 'job', 'shift handover', 'email thread'],
  },
  {
    category: 'communication',
    weight: 3,
    words: [
      'email', 'e-mail', 'reply', 'respond', 'call back', 'phone call', 'message',
      'whatsapp', 'text', 'dm', 'slack', 'telegram', 'voicemail', 'follow up',
      'follow-up', 'ping', 'catch up', 'letter',
    ],
  },
  {
    category: 'communication',
    weight: 2,
    words: [
      'contact', 'invite', 'remind', 'notify', 'inform', 'introduce', 'call',
      'reply to', 'write to', 'talk to', 'check in', 'confirm',
    ],
  },
  {
    category: 'communication',
    weight: 1,
    words: ['chat', 'ask', 'update'],
  },
  {
    category: 'learning',
    weight: 3,
    words: [
      'study', 'revise', 'learn', 'tutorial', 'course', 'lecture', 'flashcards',
      'practice', 'lesson', 'chapter', 'textbook', 'duolingo', 'language',
      'exam prep', 'notes', 'syllabus', 'certification',
    ],
  },
  {
    category: 'learning',
    weight: 2,
    words: [
      'read', 'watch', 'skill', 'syntax', 'framework', 'algorithm', 'math',
      'statistics', 'python', 'javascript', 'spanish', 'french', 'guitar',
      'documentation', 'book', 'article',
    ],
  },
  {
    category: 'learning',
    weight: 1,
    words: ['video', 'youtube', 'lesson plan', 'research paper'],
  },
  {
    category: 'general',
    weight: 3,
    words: [
      'groceries', 'grocery', 'laundry', 'dishes', 'vacuum', 'doctor', 'dentist',
      'gym', 'workout', 'haircut', 'pharmacy', 'medicine', 'water the plants',
      'walk the dog', 'cook', 'tidy', 'organize', 'renew', 'repair',
      'pick up', 'drop off', 'post office', 'oil change', 'car wash',
    ],
  },
  {
    category: 'general',
    weight: 2,
    words: [
      'clean', 'pay', 'bill', 'appointment', 'booking', 'birthday', 'gift',
      'package', 'buy', 'shop', 'shopping', 'bank', 'atm', 'dinner', 'lunch',
      'breakfast', 'fix', 'return', 'collect',
    ],
  },
  {
    category: 'general',
    weight: 1,
    words: ['house', 'home', 'family', 'friend', 'personal', 'plant'],
  },
]

function escapeRe(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

type ScoreMap = Record<Category, number>

function emptyScores(): ScoreMap {
  return { general: 0, communication: 0, work: 0, learning: 0, assignment: 0 }
}

export interface Detection {
  category: Category
  /** 0 – 99, how sure the rule engine is. */
  confidence: number
  reason: string
  hits: string[]
  limit: TimeLimit | null
}

const TIE_ORDER: Category[] = [
  'assignment',
  'work',
  'communication',
  'learning',
  'general',
]

/** Pick a category from free text. No category is ever chosen by hand. */
export function classify(text: string, now = Date.now()): Detection {
  const t = ` ${text.toLowerCase()} `
  const scores = emptyScores()
  const hits: Record<Category, string[]> = {
    general: [], communication: [], work: [], learning: [], assignment: [],
  }

  for (const rule of RULES) {
    for (const word of rule.words) {
      const re = new RegExp(`\\b${escapeRe(word)}\\b`)
      if (re.test(t)) {
        scores[rule.category] += rule.weight
        if (!hits[rule.category].includes(word)) hits[rule.category].push(word)
      }
    }
  }

  const limit = parseTimeLimit(text, now)
  if (limit && scores.assignment > 0) scores.assignment += 2
  if (/\b(submit|hand in|turn in)\b/.test(t)) scores.assignment += 2
  if (/\bemail\b|\bcall\b|\breply\b/.test(t) && scores.communication > 0) {
    scores.communication += 1
  }

  let category: Category = 'general'
  let best = 0
  for (const candidate of TIE_ORDER) {
    if (scores[candidate] > best) {
      best = scores[candidate]
      category = candidate
    }
  }

  const topHit = hits[category][0]
  const reason = topHit
    ? `Selected from “${topHit}”.`
    : category === 'general'
      ? 'No strong signal, so it stays general.'
      : `Selected from wording in your note.`

  return {
    category,
    confidence: Math.min(99, Math.round(52 + best * 9)),
    reason,
    hits: hits[category],
    limit,
  }
}

interface ActionRule {
  action: string
  stems: string[]
}

/** Action words the summary can start with, in priority order. */
const ACTION_RULES: ActionRule[] = [
  { action: 'Call', stems: ['call', 'phone', 'ring'] },
  { action: 'Pay', stems: ['pay', 'settle', 'transfer', 'deposit'] },
  { action: 'Create', stems: ['create', 'make', 'build', 'set up', 'draft up'] },
  { action: 'Design', stems: ['design', 'sketch', 'draw'] },
  { action: 'Email', stems: ['email', 'e-mail'] },
  { action: 'Reply', stems: ['reply', 'respond', 'answer', 'get back'] },
  { action: 'Send', stems: ['send', 'forward', 'share', 'export'] },
  { action: 'Submit', stems: ['submit', 'hand in', 'turn in', 'upload', 'file'] },
  { action: 'Write', stems: ['write', 'draft', 'type up'] },
  { action: 'Finish', stems: ['finish', 'complete', 'wrap up', 'polish'] },
  { action: 'Buy', stems: ['buy', 'purchase', 'order', 'pick up', 'collect', 'shop for'] },
  { action: 'Book', stems: ['book', 'reserve', 'schedule'] },
  { action: 'Read', stems: ['read', 'review', 'go through', 'look over'] },
  { action: 'Study', stems: ['study', 'revise', 'learn', 'practice', 'practise', 'memorise', 'memorize'] },
  { action: 'Clean', stems: ['clean', 'tidy', 'vacuum', 'wash', 'laundry', 'do the dishes', 'scrub'] },
  { action: 'Water', stems: ['water', 'feed'] },
  { action: 'Walk', stems: ['walk', 'drive', 'take out'] },
  { action: 'Print', stems: ['print', 'scan', 'photocopy'] },
  { action: 'Sign', stems: ['sign', 'stamp'] },
  { action: 'Sort', stems: ['sort', 'declutter', 'clear out'] },
  { action: 'Fix', stems: ['fix', 'repair', 'renew', 'replace', 'install'] },
  { action: 'Prepare', stems: ['prepare', 'plan', 'organise', 'organize', 'arrange', 'set up'] },
  { action: 'Meet', stems: ['meet', 'visit', 'see'] },
  { action: 'Check', stems: ['check', 'confirm', 'verify', 'test', 'audit'] },
  { action: 'Remind', stems: ['remind', 'nudge', 'follow up with'] },
  { action: 'Charge', stems: ['charge', 'plug in', 'top up'] },
  { action: 'Update', stems: ['update', 'refresh', 'edit', 'change'] },
  { action: 'Watch', stems: ['watch', 'view'] },
  { action: 'Cook', stems: ['cook', 'bake', 'meal prep'] },
  { action: 'Attend', stems: ['attend', 'join'] },
  { action: 'Cancel', stems: ['cancel', 'stop', 'undo'] },
  { action: 'Research', stems: ['research', 'investigate', 'find out about'] },
  { action: 'Ask', stems: ['ask', 'request', 'enquire', 'inquire'] },
  { action: 'Message', stems: ['message', 'text', 'whatsapp', 'dm', 'ping'] },
  { action: 'Thank', stems: ['thank'] },
  { action: 'Bring', stems: ['bring', 'carry', 'drop off'] },
  { action: 'Go', stems: ['go', 'head'] },
]

function verbPattern(stem: string): RegExp {
  const parts = stem.split(/\s+/).map((word) => {
    const safe = escapeRe(word)
    if (word.endsWith('y') && word.length > 2) return `${escapeRe(word.slice(0, -1))}(?:y|ies|ied)`
    if (word.endsWith('e')) return `${safe}(?:s|d|es|ed|ing)?`
    return `${safe}(?:s|es|ed|ing)?`
  })
  return new RegExp(`\\b${parts.join('\\s+')}\\b`, 'i')
}

const PERIOD_STRIP =
  'morning|afternoon|evening|night|tonight|tonite|noon|midday|midnight|lunchtime'

/** Remove the day and clock words so only the task itself stays. */
function stripTimePhrases(text: string): string {
  const months = new RegExp(
    `\\b(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?)?(?:${MONTH_NAMES})\\b(?:\\s+\\d{1,2}(?:st|nd|rd|th)?)?(?:,?\\s+\\d{4})?`,
    'gi',
  )
  const periodPattern = `(?:a\\.?m\\.?|p\\.?m\\.?|${PERIOD_STRIP}|o'?clock|ish)`
  return text
    // “5 minutes to midnight”, “quarter past 4”, “ten before noon”
    .replace(
      new RegExp(
        `\\b(?:\\d{1,2}|${MINUTE_WORD_RE})\\s*(?:minutes?|mins?)?\\s*(?:to|before|till|until|past|after)\\s+(?:${PERIOD_STRIP}|\\d{1,2}|${MINUTE_WORD_RE})\\b`,
        'gi',
      ),
      ' ',
    )
    // “430 evening”, “4 in the evening”, “4pm”, “8 o'clock”, “11ish”
    .replace(
      new RegExp(
        `\\b\\d{1,4}\\s*(?:[:.]\\d{2})?\\s*(?:o'?clock\\s*)?(?:in\\s+the\\s+|at\\s+|this\\s+)?${periodPattern}\\b`,
        'gi',
      ),
      ' ',
    )
    .replace(/\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b/g, ' ')
    .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, ' ')
    .replace(/\b\d{1,2}[:.]\d{2}\b/g, ' ')
    .replace(months, ' ')
    .replace(
      /\b(?:the\s+)?(?:today|tonight|this evening|this afternoon|this morning|tomorrow|day after tomorrow|next week|end of day|eod)\b/gi,
      ' ',
    )
    .replace(/\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi, ' ')
    .replace(
      /\b(?:in|within|after)\s+\d+(?:\.\d+)?\s*(?:minutes?|mins?|min|hours?|hrs?|hr|days?|weeks?|months?)\b/gi,
      ' ',
    )
    .replace(/\b(?:due|by|before|until|till|at|around|@|on)\s+(?:the\s+)?(?:\d{1,2}(?:st|nd|rd|th)?|noon|midday|midnight|end\s+of\s+day|eod)\b/gi, ' ')
    .replace(/\b(?:deadline|due)\b\s*(?:is|:)?\s*/gi, ' ')
    .replace(/\bon\s+the\s+\d{1,2}(?:st|nd|rd|th)\b/gi, ' ')
    .replace(/\b(?:this|next|the)\s+weekend\b/gi, ' ')
}

/** Very short clock, e.g. “12pm”, “4:30pm”, “11pm”. */
function shortTime(date: Date): string {
  const hour = date.getHours()
  const minute = date.getMinutes()
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  const period = hour < 12 ? 'am' : 'pm'
  return `${hour12}${minute ? `:${String(minute).padStart(2, '0')}` : ''}${period}`
}

/** Short “by …” label for the summary line. */
function summaryDueLabel(dueAt: number, now: number): string {
  const date = new Date(dueAt)
  const time = shortTime(date)
  if (dayKey(dueAt) === dayKey(now)) return `by ${time}`
  if (dayKey(dueAt) === dayKey(addDays(startOfDay(now), 1))) return `by ${time} tomorrow`
  const days = Math.round((startOfDay(dueAt) - startOfDay(now)) / DAY)
  if (days > 0 && days < 7) {
    return `by ${date.toLocaleDateString([], { weekday: 'short' })} ${time}`
  }
  return `by ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`
}

/** Words that only wrap the real instruction, e.g. “I've been meaning to”. */
const OPENERS: RegExp[] = [
  /^(?:todo|task|note|reminder)\s*[:\-]\s*/i,
  /^i\s+(?:really\s+)?(?:need|have|must|should|want|would\s+like|plan|am\s+trying)\b[^,.:;]*?\bto\s+/i,
  /^i(?:'ve|\s+have)\s+(?:been\s+)?(?:meaning|planning|trying|wanting|hoping)\s+to\s+/i,
  /^(?:please|pls|kindly)\s+/i,
  /^(?:remember|don'?t\s+forget)\s+to\s+/i,
  /^(?:need|got|have)\s+to\s+/i,
  /^make\s+sure\s+(?:to\s+|i\s+)?/i,
  /^(?:just|basically|also|so|anyway|okay|ok|right|and)\b[,:]?\s+/i,
  /^(?:by\s+the\s+way|for\s+my\s+own\s+benefit|for\s+my\s+benefit|for\s+reference|quick\s+note|note\s+to\s+self)\b[,:]?\s*/i,
  /^(?:here(?:'s|\s+is)|this\s+is)\s+(?:the|a|my)?\s*/i,
  /^(?:i\s+)?(?:still\s+)?(?:have\s+to|must)\s+/i,
  /^i\s+(?:have|must|should|will|need)\s+to\s+/i,
  /^remind\s+me\s+to\s+/i,
  /^(?:but|and|then|first|so|next|lastly|finally)\b[,:]?\s+/i,
  /^(?:i\s+)?(?:keep|kept)\s+forgetting\s+to\s+/i,
  /^(?:right\s+)?now\b[,:]?\s*/i,
  /^(?:the\s+bottom\s+line\s+is|the\s+point\s+is|the\s+thing\s+is|truth\s+is|honestly|to\s+be\s+honest)\b[,:]?\s*/i,
]

function stripOpeners(text: string): string {
  let out = text.trim()
  for (let round = 0; round < 8; round += 1) {
    let next = out
    for (const re of OPENERS) next = next.replace(re, '').trim()
    if (next === out) break
    out = next
  }
  return out
}

/** Split a paragraph into the smallest parts that hold one instruction. */
function splitClauses(text: string): string[] {
  return text
    .split(
      /[;!?]+|\s+(?:but|however|although|though|because|so\s+that|which\s+means)\s+|,\s+(?:and\s+)?(?:then\s+)?i\b|,\s+|\s+and\s+(?=(?:then\s+)?[a-z]+(?:s|ed|ing)?\b)|(?<!\bDr)(?<!\bMr)(?<!\bMrs)(?<!\bMs)(?<!\bProf)\.\s+(?=[A-Z])|\.\s*$/i,
    )
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => part.length > 0)
}

const NAME_STOP = new Set([
  'i', 'a', 'an', 'the', 'am', 'pm', 'ok', 'okay', 'today', 'tomorrow', 'tonight',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december',
])

const ROLE_WORDS = [
  'mum', 'mom', 'mother', 'dad', 'father', 'sister', 'brother', 'wife', 'husband',
  'partner', 'girlfriend', 'boyfriend', 'boss', 'manager', 'landlord', 'landlady',
  'doctor', 'dentist', 'nurse', 'teacher', 'professor', 'tutor', 'lecturer',
  'plumber', 'electrician', 'accountant', 'lawyer', 'neighbour', 'neighbor',
  'aunt', 'uncle', 'cousin', 'grandma', 'grandpa', 'friend', 'colleague', 'coworker',
]

// Relatives are said without “the”, other roles need it: “the landlord”.
const NO_ARTICLE = new Set([
  'mum', 'mom', 'mother', 'dad', 'father', 'sister', 'brother', 'wife', 'husband',
  'partner', 'girlfriend', 'boyfriend', 'aunt', 'uncle', 'cousin', 'grandma',
  'grandpa', 'friend', 'colleague', 'coworker',
])

function personLabel(name: string): string {
  if (/^[A-Z]/.test(name)) return name
  return NO_ARTICLE.has(name.toLowerCase()) ? name : `the ${name}`
}

const CONTACT_ACTIONS = new Set([
  'Call', 'Email', 'Reply', 'Message', 'Send', 'Ask', 'Thank', 'Meet', 'Remind', 'Visit',
])

/** Find the people a task talks about, by name or by role. */
function findPeople(text: string): string[] {
  const found: string[] = []
  const nameRe = /\b([A-Z][a-z]{1,19})\b/g
  let match: RegExpExecArray | null
  while ((match = nameRe.exec(text)) !== null) {
    const word = match[1]
    if (NAME_STOP.has(word.toLowerCase())) continue
    const before = text.slice(0, match.index)
    // A word at the very start of the text is probably not a name.
    if (before.trim() === '' || /[.!?]\s*$/.test(before)) continue
    if (!found.includes(word)) found.push(word)
  }
  const lower = text.toLowerCase()
  for (const role of ROLE_WORDS) {
    if (new RegExp(`\\b${role}\\b`).test(lower)) {
      if (!found.some((name) => name.toLowerCase() === role)) found.push(role)
    }
  }
  return found
}

interface ActionHit {
  action: string
  index: number
  length: number
}

function findAction(text: string): ActionHit | null {
  let best: ActionHit | null = null
  let instruction: ActionHit | null = null
  for (const rule of ACTION_RULES) {
    for (const stem of rule.stems) {
      const hit = verbPattern(stem).exec(text)
      if (!hit) continue
      const found = { action: rule.action, index: hit.index, length: hit[0].length }
      if (best === null || hit.index < best.index) best = found
      // The verb of the instruction: at the start, or after “to”.
      const before = text.slice(0, hit.index)
      if ((before.trim() === '' || /\bto\s+$/i.test(before)) &&
          (instruction === null || hit.index < instruction.index)) {
        instruction = found
      }
    }
  }
  return instruction ?? best
}

/** Pick the part of a long note that carries the task, and skip the filler. */
function keyClause(text: string): { clause: string; action: string | null } {
  const clauses = splitClauses(text)
    .map((part) => stripOpeners(part))
    .filter((part) => part.length > 0)
  if (clauses.length === 0) return { clause: stripOpeners(text), action: null }

  let bestClause = clauses[0]
  let bestAction: string | null = null
  let bestScore = -Infinity
  clauses.forEach((clause, index) => {
    const hit = findAction(clause)
    const words = clause.split(/\s+/).filter(Boolean).length
    let score = 0
    if (hit) {
      // An instruction starts with its verb: “send them to the team”.
      const before = clause.slice(0, hit.index).trim()
      score += before.split(/\s+/).filter(Boolean).length <= 2 ? 6 : 1.5
    }
    // “We discussed a lot of things” is talk, not the task.
    if (/^(?:i|we|they|he|she|it|you|there|everyone|someone)\b/i.test(clause)) score -= 3
    score -= index * 0.9
    if (words <= 12) score += 1.5
    else score -= Math.min(4, (words - 12) * 0.35)
    if (/\b(?:maybe|perhaps|thinking|wonder|not\s+sure|i\s+guess|kind\s+of)\b/i.test(clause)) {
      score -= 2
    }
    if (score > bestScore) {
      bestScore = score
      bestClause = clause
      bestAction = hit ? hit.action : null
    }
  })
  return { clause: bestClause, action: bestAction }
}

const STOP_TAIL = new Set([
  'a', 'an', 'the', 'to', 'for', 'about', 'of', 'and', 'with', 'on', 'at', 'by',
  'in', 'from', 'my', 'our', 'your', 'then', 'so', 'as', 'is', 'it',
])

const PREPOSITIONS = new Set([
  'about', 'in', 'on', 'for', 'with', 'from', 'to', 'of', 'at', 'into', 'over', 'near',
])
const FILLER_WORDS = /\b(?:latest|asap|urgent|urgently|quickly|immediately|please)\b/gi
const ARTICLES = /\b(?:the|a|an)\b\s*/gi

function wordsOf(text: string): string[] {
  return text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
}

/**
 * Keep the key point inside the word budget. Filler goes first, then the
 * articles, and only then the tail of the sentence.
 */
function keyPoints(object: string, maxWords: number): string {
  const budget = Math.max(1, maxWords)
  const plain = wordsOf(object.replace(FILLER_WORDS, ' ').replace(/\s{2,}/g, ' '))
  let words = plain.length <= budget ? plain : wordsOf(plain.join(' ').replace(ARTICLES, ''))
  if (words.length > budget) {
    words = words.slice(0, budget)
    // Do not stop in the middle of “about broken …”; go back to the noun.
    for (let i = words.length - 1; i >= 1; i -= 1) {
      const word = words[i].toLowerCase().replace(/[^a-z]/g, '')
      if (PREPOSITIONS.has(word) && words.length - i - 1 < 2) {
        words = words.slice(0, i)
        break
      }
    }
  }
  // Never end on a word that hangs without a noun: “reading the”.
  while (words.length > 1 && STOP_TAIL.has(words[words.length - 1].toLowerCase().replace(/[^a-z]/g, ''))) {
    words.pop()
  }
  return words.join(' ').replace(/[\s,;:.–-]+$/, '')
}

/**
 * Write the line that a collapsed card shows: an action, the key point and the
 * due time, for example “Call Sarah about the lease by 6:00 PM”.
 */
export function summarize(text: string, dueAt?: number, now = Date.now()): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return ''

  const people = findPeople(clean)
  const key = keyClause(clean)
  let rest = stripOpeners(key.clause)

  // The action goes to the front, so take it out of the rest of the line.
  // Words before the verb are usually the speaker: “my boss asked me to …”.
  const hit = findAction(rest)
  const action = hit ? hit.action : key.action ?? 'Do'
  if (hit) rest = rest.slice(hit.index + hit.length)

  let object = stripTimePhrases(rest)
    .replace(/\b(?:because|since|although|though|however|otherwise|in\s+order\s+to|so\s+that|which|but|while|if)\b[\s\S]*$/i, ' ')
    .replace(/\b(?:the\s+bottom\s+line\s+is|the\s+point\s+is|the\s+thing\s+is|honestly)\b[,:]?/gi, ' ')
    .replace(/\b(?:i\s+)?(?:really\s+)?(?:need|have|want|got)\s+to\b/gi, ' ')
    .replace(/\b(?:right\s+)?now\b/gi, ' ')
    .replace(/,\s*(?:it|this|that|there|he|she|they)\b[\s\S]*$/i, ' ')
    .replace(/\b(?:and\s+)?(?:also|then)\b/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/^[\s,;:.–-]+/, '')
    .replace(/[\s,;:.–-]+$/, '')
    .replace(/^(?:that|it|about|and|then)\s+/i, '')
    .replace(/\s+(?:on|at|by|before|until|in|within|for|of|the|to|and)$/i, '')
    .trim()

  // “call him back” — the pronoun becomes the person the note names.
  const pronoun = /^(?:him|her|them|me|us|you)\b\s*(?:back\s*)?/i
  if (pronoun.test(object)) {
    const tail = object.replace(pronoun, '').trim()
    const person = people[0]
    object = person ? `${personLabel(person)}${tail ? ` ${tail}` : ''}` : tail
  }

  // Keep the person in a contact task: “Call Sarah about the lease”.
  const missing = people.find(
    (name) => !new RegExp(`\\b${escapeRe(name)}\\b`, 'i').test(object),
  )
  if (missing && CONTACT_ACTIONS.has(action)) {
    const label = personLabel(missing)
    object = object ? `${label} about ${object}` : label
  }

  if (object) {
    const firstWord = object.split(/\s+/)[0] ?? ''
    const bareWord = firstWord.replace(/[^A-Za-z'-]/g, '')
    const keepsCase =
      /^(?:the|a|an|my|our|your|his|her|their|this|that|it|some)\b/i.test(object) ||
      people.some((name) => name.toLowerCase() === bareWord.toLowerCase()) ||
      new RegExp(`[a-z,;:]\\s+${escapeRe(firstWord)}\\b`).test(clean)
    if (!keepsCase) object = object.charAt(0).toLowerCase() + object.slice(1)
  }

  const when = dueAt !== undefined ? summaryDueLabel(dueAt, now) : ''
  // Hard limit: the action, the key point and the time fit in seven words.
  const whenWords = when ? when.split(/\s+/).filter(Boolean).length : 0
  const objectWords = 7 - 1 - whenWords
  const clipped = keyPoints(object, objectWords)
  const line = `${action}${clipped ? ` ${clipped}` : ''}${when ? ` ${when}` : ''}`
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/[\s,;:.–-]+$/, '')
  return line.charAt(0).toUpperCase() + line.slice(1)
}

export interface Preview {
  detection: Detection
  limit: TimeLimit | null
  needsLimit: boolean
  dueAt: number
  meta: CategoryMeta
}

/**
 * Work out what the app will save for a typed description.
 * `base` is when the clock starts (now, or midnight of a chosen day).
 */
export function previewTask(
  text: string,
  opts: { now?: number; base?: number; dayEnd?: number } = {},
): Preview {
  const now = opts.now ?? Date.now()
  const base = opts.base ?? now
  const detection = classify(text, now)
  const limit = detection.limit
  const meta = CATEGORY_META[detection.category]
  const needsLimit = detection.category === 'assignment' && !limit

  let dueAt = base + meta.hours * HOUR
  if (limit?.dueAt !== undefined) {
    // A fixed day and time in the text always wins, for every category.
    dueAt = limit.dueAt
  } else if (detection.category === 'assignment' && limit?.ms !== undefined) {
    dueAt = base + limit.ms
  }
  if (opts.dayEnd !== undefined && limit?.dueAt === undefined) {
    dueAt = Math.min(dueAt, opts.dayEnd)
  }
  return { detection, limit, needsLimit, dueAt, meta }
}

/** Human label for a due moment, used in the composer and details sheet. */
export function dueLabelFor(dueAt: number, now = Date.now()): string {
  if (dayKey(dueAt) === dayKey(now)) {
    return `today at ${new Date(dueAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
  }
  const tomorrow = addDays(startOfDay(now), 1)
  if (dayKey(dueAt) === dayKey(tomorrow)) {
    return `tomorrow at ${new Date(dueAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
  }
  return new Date(dueAt).toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
