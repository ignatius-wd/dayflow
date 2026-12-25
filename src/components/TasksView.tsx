import { useState } from 'react'
import type { Task } from '../lib/types'
import { useStore } from '../lib/store'
import { DAY, fmtShortDate, startOfDay } from '../lib/time'
import type { AppUI } from '../lib/ui'
import TaskCard from './TaskCard'

interface Group {
  label: string
  items: Task[]
}

function groupPending(items: Task[], now: number): Group[] {
  const sorted = [...items].sort((a, b) => a.dueAt - b.dueAt)
  const groups: Group[] = []
  const index = new Map<string, Group>()
  for (const task of sorted) {
    const day = startOfDay(task.dueAt)
    const diff = Math.round((day - startOfDay(now)) / DAY)
    let label: string
    if (task.dueAt < now) label = 'Overdue'
    else if (diff === 0) label = 'Today'
    else if (diff === 1) label = 'Tomorrow'
    else label = fmtShortDate(day)
    let group = index.get(label)
    if (!group) {
      group = { label, items: [] }
      index.set(label, group)
      groups.push(group)
    }
    group.items.push(task)
  }
  return groups
}

export default function TasksView({ ui }: { ui: AppUI }) {
  const { tasks } = useStore()
  const [filter, setFilter] = useState<'pending' | 'done'>('pending')
  const [openId, setOpenId] = useState<string | null>(null)
  const now = Date.now()

  const pending = tasks.filter((t) => !t.completedAt)
  const done = tasks
    .filter((t) => t.completedAt)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
  const groups = filter === 'pending' ? groupPending(pending, now) : [{ label: 'Completed', items: done }]
  const visible = groups.filter((g) => g.items.length > 0)

  return (
    <div className="view">
      <div className="segmented">
        <button
          className={filter === 'pending' ? 'is-active' : ''}
          onClick={() => setFilter('pending')}
        >
          Pending <span className="seg-count">{pending.length}</span>
        </button>
        <button className={filter === 'done' ? 'is-active' : ''} onClick={() => setFilter('done')}>
          Completed <span className="seg-count">{done.length}</span>
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <TasksEmptyGlyph />
          </span>
          <h3>{filter === 'pending' ? 'Nothing pending' : 'No completed tasks yet'}</h3>
          <p>
            {filter === 'pending'
              ? 'Write a task in your own words. Dayflow picks the category and the time limit for you.'
              : 'Mark a task complete and it lands here.'}
          </p>
          <button className="btn btn-primary pressable" onClick={() => ui.openAdd()}>
            Add a task
          </button>
        </div>
      ) : (
        visible.map((group) => (
          <section className="group" key={group.label}>
            <div className="group-head">
              <h2>{group.label}</h2>
              <span className="group-count">{group.items.length}</span>
            </div>
            <div className="task-list">
              {group.items.map((task, i) => (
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
          </section>
        ))
      )}
    </div>
  )
}

function TasksEmptyGlyph() {
  return (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="6" fill="currentColor" opacity="0.18" />
      <path
        d="M8 9h8M8 12.5h5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="8" cy="16" r="1.2" fill="currentColor" />
    </svg>
  )
}
