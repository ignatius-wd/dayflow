import { useState } from 'react'
import { useStore } from '../lib/store'
import {
  DAY,
  addDays,
  dayKey,
  fmtTime,
  healthHint,
  healthLabel,
  startOfDay,
  startOfWeek,
  statsForRange,
  weekLabel,
} from '../lib/time'
import type { AppUI } from '../lib/ui'

function clampPct(value: number): number {
  return Math.max(0, Math.min(100, value))
}

function Gauge({ score }: { score: number | null }) {
  const value = clampPct(score ?? 0)
  return (
    <div className="gauge">
      <svg viewBox="0 0 200 112" aria-hidden="true">
        <path className="gauge-track" d="M18 98a82 82 0 0 1 164 0" pathLength={100} />
        <path
          className="gauge-fill"
          d="M18 98a82 82 0 0 1 164 0"
          pathLength={100}
          strokeDasharray={`${value} 100`}
        />
      </svg>
      <div className="gauge-center">
        <span className="gauge-score">{score === null ? '–' : score}</span>
        <span className="gauge-unit">health</span>
      </div>
    </div>
  )
}

interface Bar {
  label: string
  value: number
  total: number
  active: boolean
}

function BarChart({ bars }: { bars: Bar[] }) {
  return (
    <div className="chart">
      {bars.map((bar, index) => (
        <div className={`bar-col${bar.active ? ' is-active' : ''}`} key={`${bar.label}-${index}`}>
          <span className="bar-value">{bar.value}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ height: `${bar.total ? Math.max(6, bar.value) : 4}%` }} />
          </div>
          <span className="bar-label">{bar.label}</span>
        </div>
      ))}
    </div>
  )
}

export default function DashboardView({ ui }: { ui: AppUI }) {
  const { tasks } = useStore()
  const [scope, setScope] = useState<'day' | 'week'>('day')
  const now = Date.now()

  const dayStart = startOfDay(now)
  const weekStart = startOfWeek(now)
  const dayStats = statsForRange(tasks, dayStart, dayStart + DAY, now)
  const weekStats = statsForRange(tasks, weekStart, weekStart + 7 * DAY, now)
  const stats = scope === 'day' ? dayStats : weekStats
  const label = scope === 'day' ? healthLabel(stats.score) : weekLabel(weekStats)

  const dailyBars: Bar[] = Array.from({ length: 7 }, (_, i) => {
    const start = addDays(dayStart, i - 6)
    const s = statsForRange(tasks, start, start + DAY, now)
    return {
      label: new Date(start).toLocaleDateString([], { weekday: 'narrow' }),
      value: s.completion,
      total: s.total,
      active: dayKey(start) === dayKey(now),
    }
  })

  const weeklyBars: Bar[] = Array.from({ length: 6 }, (_, i) => {
    const start = addDays(weekStart, (i - 5) * 7)
    const s = statsForRange(tasks, start, start + 7 * DAY, now)
    return {
      label: `${new Date(start).getDate()}/${new Date(start).getMonth() + 1}`,
      value: s.completion,
      total: s.total,
      active: start === weekStart,
    }
  })

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const start = addDays(weekStart, i)
    return { start, stats: statsForRange(tasks, start, start + DAY, now) }
  })

  const pendingAll = tasks.filter((t) => !t.completedAt).length

  return (
    <div className="view">
      <div className="segmented">
        <button className={scope === 'day' ? 'is-active' : ''} onClick={() => setScope('day')}>
          Today
        </button>
        <button className={scope === 'week' ? 'is-active' : ''} onClick={() => setScope('week')}>
          This week
        </button>
      </div>

      <section className="card hero-card">
        <div className="hero-top">
          <div>
            <p className="eyebrow">{scope === 'day' ? 'Daily health' : 'Weekly health'}</p>
            <h2 className="hero-title">{label}</h2>
          </div>
          <span className="hero-pill">
            {stats.done}/{stats.total} done
          </span>
        </div>
        <Gauge score={stats.score} />
        <p className="hero-hint">{healthHint(stats)}</p>
        <div className="stat-row">
          <div className="stat">
            <span className="stat-value">{stats.onTime}</span>
            <span className="stat-label">On time</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.late}</span>
            <span className="stat-label">Late</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.overdue}</span>
            <span className="stat-label">Overdue</span>
          </div>
        </div>
      </section>

      <div className="counter-row">
        <div className="card counter-card">
          <span className="counter-num">{scope === 'day' ? dayStats.total : weekStats.total}</span>
          <span className="counter-label">{scope === 'day' ? 'Tasks today' : 'Tasks this week'}</span>
        </div>
        <div className="card counter-card">
          <span className="counter-num">{scope === 'day' ? dayStats.done : weekStats.done}</span>
          <span className="counter-label">Completed</span>
        </div>
        <div className="card counter-card">
          <span className="counter-num">{scope === 'day' ? dayStats.upcoming : weekStats.upcoming}</span>
          <span className="counter-label">Pending</span>
        </div>
      </div>

      <section className="card chart-card">
        <div className="section-head">
          <h2>{scope === 'day' ? 'Daily progress' : 'Weekly progress'}</h2>
          <span className="section-sub">% of tasks done</span>
        </div>
        <BarChart bars={scope === 'day' ? dailyBars : weeklyBars} />
      </section>

      <section className="card week-card">
        <div className="section-head">
          <h2>Week in summary</h2>
          <span className="badge-auto">{weekLabel(weekStats)}</span>
        </div>
        <p className="week-sub">
          {weekStats.done} of {weekStats.total} tasks done · score {weekStats.score ?? '–'}
        </p>
        <div className="week-rows">
          {weekDays.map(({ start, stats: s }) => {
            const pct = s.total ? Math.round((s.done / s.total) * 100) : 0
            return (
              <div className={`week-row${dayKey(start) === dayKey(now) ? ' is-today' : ''}`} key={start}>
                <span className="week-row-day">
                  {new Date(start).toLocaleDateString([], { weekday: 'short' })}
                </span>
                <span className="week-row-bar">
                  <span style={{ width: `${pct}%` }} />
                </span>
                <span className="week-row-count">
                  {s.done}/{s.total}
                </span>
              </div>
            )
          })}
        </div>
        <div className="week-foot">
          <span>{weekStats.overdue} overdue</span>
          <span>{weekStats.late} late</span>
          <span>{weekStats.onTime} on time</span>
        </div>
      </section>

      <div className="dash-cta">
        <button className="btn btn-primary pressable" onClick={() => ui.openAdd()}>
          Add today&apos;s task
        </button>
        <p className="foot-note">
          {pendingAll} pending tasks · saved on this device · updated {fmtTime(now)}
        </p>
      </div>
      <p className="foot-note soft">Each task scores 100 at best. Overdue tasks cost 24 points, late tasks 12, and waiting tasks 3.</p>
    </div>
  )
}
