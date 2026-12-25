import { useState } from 'react'
import type { Task } from '../lib/types'
import { CATEGORY_META } from '../lib/smart'
import { dueText, fmtTime } from '../lib/time'
import { markComplete, toggleComplete } from '../lib/store'
import { CategoryIcon, ChatIcon, CheckIcon, ChevronDownIcon, ClockIcon, SlidersIcon } from './Icons'
import type { AppUI } from '../lib/ui'

interface Props {
  task: Task
  expanded: boolean
  onToggle: () => void
  index?: number
  ui: AppUI
}

export default function TaskCard({ task, expanded, onToggle, index = 0, ui }: Props) {
  const [completing, setCompleting] = useState(false)
  const done = task.completedAt !== null
  const meta = CATEGORY_META[task.category]

  function complete() {
    if (completing) return
    if (done) {
      toggleComplete(task.id)
      ui.toast('Task moved back to pending')
      return
    }
    setCompleting(true)
    window.setTimeout(() => {
      markComplete(task.id)
      ui.toast('Task completed. Nice.')
      setCompleting(false)
    }, 230)
  }

  return (
    <article
      className={`task-card${expanded ? ' is-expanded' : ''}${done ? ' is-done' : ''}${completing ? ' is-completing' : ''}`}
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
    >
      <button className="task-head" onClick={onToggle} aria-expanded={expanded}>
        <span className="cat-badge">
          <CategoryIcon category={task.category} />
        </span>
        <span className="task-copy">
          <span className="task-summary">{task.summary}</span>
          <span className="task-meta">
            {meta.label}
            {task.comments.length > 0
              ? ` · ${task.comments.length} comment${task.comments.length === 1 ? '' : 's'}`
              : ''}
            {done && task.completedAt ? ` · done ${fmtTime(task.completedAt)}` : ''}
          </span>
        </span>
        <span className="task-chevron">
          <ChevronDownIcon size={18} />
        </span>
      </button>

      <div className="task-due">
        <button
          className={`chip pressable${!done && task.dueAt < Date.now() ? ' is-overdue' : ''}`}
          onClick={() => ui.openTimeline(task.id)}
          aria-label="Change the time limit"
        >
          <ClockIcon size={15} />
          <span>{done ? 'Completed' : dueText(task.dueAt)}</span>
        </button>
        <span className="task-limit">{meta.note}</span>
      </div>

      <div className="task-actions-wrap">
        <div className="task-actions-inner">
          <div className="task-actions">
            <button className={`act act-primary pressable${done ? ' is-done' : ''}`} onClick={complete}>
              <CheckIcon size={17} />
              <span>{done ? 'Undo' : 'Mark complete'}</span>
            </button>
            <button className="act pressable" onClick={() => ui.openComment(task.id)}>
              <ChatIcon size={17} />
              <span>Comment</span>
            </button>
            <button className="act pressable" onClick={() => ui.openDetails(task.id)}>
              <SlidersIcon size={17} />
              <span>Details</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
