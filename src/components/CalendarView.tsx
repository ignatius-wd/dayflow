import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import {
  MONTHS,
  WEEKDAYS,
  addDays,
  addMonths,
  dayKey,
  fmtMonthYear,
  fmtWeekRange,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from '../lib/time'
import type { AppUI } from '../lib/ui'
import TaskCard from './TaskCard'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  PlusIcon,
} from './Icons'

interface Props {
  ui: AppUI
  selected: number | null
  onSelect: (day: number | null) => void
}

type Count = { pending: number; total: number; done: number }

export default function CalendarView({ ui, selected, onSelect }: Props) {
  const { tasks } = useStore()
  const now = Date.now()
  const [mode, setMode] = useState<'month' | 'week'>('month')
  const [monthAnchor, setMonthAnchor] = useState(() => startOfMonth(now))
  const [weekAnchor, setWeekAnchor] = useState(() => startOfWeek(now))
  const [openId, setOpenId] = useState<string | null>(null)

  const counts = useMemo(() => {
    const map = new Map<string, Count>()
    for (const task of tasks) {
      const key = dayKey(task.dueAt)
      const entry = map.get(key) ?? { pending: 0, total: 0, done: 0 }
      entry.total += 1
      if (task.completedAt) entry.done += 1
      else entry.pending += 1
      map.set(key, entry)
    }
    return map
  }, [tasks])

  const countFor = (ts: number): Count =>
    counts.get(dayKey(ts)) ?? { pending: 0, total: 0, done: 0 }

  const monthStart = startOfMonth(monthAnchor)
  const gridStart = startOfWeek(monthStart)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekAnchor, i))
  const month = new Date(monthAnchor).getMonth()
  const weekPending = weekDays.reduce((sum, day) => sum + countFor(day).pending, 0)

  const shift = (direction: number) => {
    if (mode === 'month') setMonthAnchor(addMonths(monthAnchor, direction))
    else setWeekAnchor(addDays(weekAnchor, direction * 7))
  }

  const dayTasks =
    selected === null
      ? []
      : tasks
          .filter((t) => startOfDay(t.dueAt) === startOfDay(selected))
          .sort((a, b) => Number(a.completedAt !== null) - Number(b.completedAt !== null) || a.dueAt - b.dueAt)

  const selectedCount: Count =
    selected === null ? { pending: 0, total: 0, done: 0 } : countFor(selected)

  const selectDay = (day: number) => {
    setOpenId(null)
    onSelect(selected !== null && startOfDay(selected) === startOfDay(day) ? null : day)
  }

  return (
    <div className="view">
      <div className="segmented">
        <button className={mode === 'month' ? 'is-active' : ''} onClick={() => setMode('month')}>
          Month
        </button>
        <button className={mode === 'week' ? 'is-active' : ''} onClick={() => setMode('week')}>
          Week
        </button>
      </div>

      <div className="cal-card">
        <div className="cal-head">
          <button className="cal-arrow pressable" onClick={() => shift(-1)} aria-label="Previous">
            <ChevronLeftIcon size={18} />
          </button>
          <div className="cal-title">
            <h2>{mode === 'month' ? fmtMonthYear(monthAnchor) : fmtWeekRange(weekAnchor)}</h2>
            {mode === 'week' && (
              <span className="cal-sub">{weekPending} pending this week</span>
            )}
          </div>
          <button className="cal-arrow pressable" onClick={() => shift(1)} aria-label="Next">
            <ChevronRightIcon size={18} />
          </button>
        </div>

        <div className="cal-weekdays">
          {WEEKDAYS.map((label) => (
            <span key={label}>{label[0]}</span>
          ))}
        </div>

        {mode === 'month' ? (
          <div className="month-grid">
            {cells.map((day) => {
              const count = countFor(day)
              const out = new Date(day).getMonth() !== month
              const isToday = dayKey(day) === dayKey(now)
              const isSelected = selected !== null && dayKey(day) === dayKey(selected)
              return (
                <button
                  key={day}
                  className={`day-cell pressable${out ? ' is-out' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                  onClick={() => selectDay(day)}
                  aria-label={`${new Date(day).toDateString()}, ${count.pending} pending`}
                >
                  <span className="day-num">{new Date(day).getDate()}</span>
                  {count.pending > 0 ? (
                    <span className="day-count">{count.pending}</span>
                  ) : count.total > 0 ? (
                    <span className="day-count is-clear">{count.total}</span>
                  ) : null}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="week-grid">
            {weekDays.map((day) => {
              const count = countFor(day)
              const isToday = dayKey(day) === dayKey(now)
              const isSelected = selected !== null && dayKey(day) === dayKey(selected)
              const pct = count.total ? Math.round((count.done / count.total) * 100) : 0
              return (
                <button
                  key={day}
                  className={`week-cell pressable${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                  onClick={() => selectDay(day)}
                  aria-label={`${new Date(day).toDateString()}, ${count.pending} pending`}
                >
                  <span className="week-letter">{WEEKDAYS[(new Date(day).getDay() + 6) % 7][0]}</span>
                  <span className="week-num">{new Date(day).getDate()}</span>
                  {count.pending > 0 ? (
                    <span className="day-count">{count.pending}</span>
                  ) : (
                    <span className="week-empty">–</span>
                  )}
                  <span className="week-bar">
                    <span style={{ width: `${pct}%` }} />
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <p className="cal-legend">
          {mode === 'month'
            ? 'Number shows pending tasks. Tap a day to open it.'
            : 'Tap a day to open it. The bar shows the day progress.'}
        </p>
      </div>

      {selected !== null && (
        <section className="day-panel" key={dayKey(selected)}>
          <div className="day-panel-head">
            <div>
              <h2>{new Date(selected).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</h2>
              <span className="day-panel-sub">
                {selectedCount.pending} pending · {selectedCount.done} done of {selectedCount.total}
              </span>
            </div>
            <button
              className="icon-btn ghost pressable"
              onClick={() => onSelect(null)}
              aria-label="Close the day"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          {dayTasks.length === 0 ? (
            <div className="day-empty">
              <p>No tasks due on this day.</p>
              <button className="btn btn-ghost pressable" onClick={() => ui.openAdd(selected)}>
                <PlusIcon size={16} /> Add a task for this day
              </button>
            </div>
          ) : (
            <div className="task-list">
              {dayTasks.map((task, i) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  index={i}
                  expanded={openId === task.id}
                  onToggle={() => setOpenId(openId === task.id ? null : task.id)}
                  ui={ui}
                />
              ))}
            </div>
          )}

          {dayTasks.length > 0 && (
            <button className="btn btn-ghost pressable add-inline" onClick={() => ui.openAdd(selected)}>
              <PlusIcon size={16} /> Add a task for this day
            </button>
          )}
        </section>
      )}

      {selected === null && (
        <p className="cal-hint">
          {mode === 'week'
            ? `${MONTHS[new Date(weekAnchor).getMonth()]} · pick a day above`
            : "Pick a day to see that day's tasks."}
        </p>
      )}
    </div>
  )
}
