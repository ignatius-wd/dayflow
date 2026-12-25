import { useEffect, useMemo, useState } from 'react'
import type { Category, Task } from '../lib/types'
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  classify,
  dueLabelFor,
  previewTask,
  summarize,
} from '../lib/smart'
import {
  DAY,
  HOUR,
  MINUTE,
  dayKey,
  fmtTime,
  fromLocalInput,
  startOfDay,
  toLocalInput,
} from '../lib/time'
import {
  addComment,
  addTask,
  removeTask,
  setDueAt,
  toggleComplete,
  updateTask,
} from '../lib/store'
import {
  CategoryIcon,
  ChatIcon,
  CheckIcon,
  CloseIcon,
  TrashIcon,
} from './Icons'

function Sheet({
  open,
  title,
  onClose,
  children,
  tall,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
  tall?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="sheet-layer" role="dialog" aria-modal="true" aria-label={title}>
      <button className="sheet-backdrop" onClick={onClose} aria-label="Close" tabIndex={-1} />
      <div className={`sheet${tall ? ' sheet-tall' : ''}`}>
        <div className="sheet-grabber" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn pressable" onClick={onClose} aria-label="Close">
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

const PRESETS: { label: string; ms: number }[] = [
  { label: '1 hour', ms: HOUR },
  { label: '3 hours', ms: 3 * HOUR },
  { label: '6 hours', ms: 6 * HOUR },
  { label: '12 hours', ms: 12 * HOUR },
  { label: '24 hours', ms: DAY },
  { label: '2 days', ms: 2 * DAY },
  { label: '3 days', ms: 3 * DAY },
]

function isFutureDay(day: number | undefined, now: number): boolean {
  return day !== undefined && dayKey(day) !== dayKey(now)
}

export function AddTaskSheet({
  open,
  day,
  onClose,
  onSaved,
}: {
  open: boolean
  day?: number
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const now = Date.now()

  useEffect(() => {
    if (open) {
      setText('')
      setError(null)
    }
  }, [open, day])

  const preview = useMemo(() => {
    if (!text.trim()) return null
    const future = isFutureDay(day, now)
    const base = future && day !== undefined ? startOfDay(day) + 9 * HOUR : now
    const dayEnd = future && day !== undefined ? base + DAY - 15 * MINUTE : undefined
    return previewTask(text, { now, base, dayEnd })
  }, [text, day, now])

  const save = () => {
    const result = addTask({ description: text, forDay: day })
    if (result.needsLimit) {
      setError('Add a time limit in the description, for example “in 2 days”, “by Friday” or “on 30 Dec at 3 pm”.')
      return
    }
    if (result.task) {
      onSaved(`Saved · ${CATEGORY_META[result.task.category].label}`)
    }
  }

  return (
    <Sheet open={open} title="New task" onClose={onClose}>
      <p className="sheet-sub">
        Write it the way you think it. Dayflow picks the category, the summary, and the due day and time when you give one.
      </p>
      <textarea
        className="textarea"
        rows={4}
        autoFocus
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setError(null)
        }}
        placeholder="e.g. Submit the history essay on 30 Dec at 3 pm"
        aria-label="Task description"
      />

      {preview && (
        <div className="detect-card">
          <span className="cat-badge">
            <CategoryIcon category={preview.detection.category} />
          </span>
          <div className="detect-copy">
            <p className="detect-title">
              {preview.meta.label}
              <span className="badge-auto">Auto · {preview.detection.confidence}%</span>
            </p>
            <p className="detect-sub">{preview.detection.reason}</p>
            <p className="detect-summary">{summarize(text, preview.dueAt, now)}</p>
            <p className="detect-due">
              {preview.detection.category === 'assignment' && preview.limit
                ? `Your limit: ${preview.limit.label}`
                : preview.meta.note}{' '}
              · due {dueLabelFor(preview.dueAt, now)}
            </p>
          </div>
        </div>
      )}

      {preview?.needsLimit && (
        <p className="warn">
          This reads like an assignment. Add the time limit to your note, for example “in 2 days”.
        </p>
      )}
      {error && <p className="warn">{error}</p>}

      <div className="sheet-actions">
        <button
          className="btn btn-primary pressable"
          onClick={save}
          disabled={!text.trim() || Boolean(preview?.needsLimit)}
        >
          <CheckIcon size={18} /> Save task
        </button>
      </div>
    </Sheet>
  )
}

export function TimelineSheet({
  task,
  onClose,
  onDone,
}: {
  task: Task | null
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [custom, setCustom] = useState('')
  const now = Date.now()

  useEffect(() => {
    if (task) setCustom(toLocalInput(task.dueAt))
  }, [task?.id, task?.dueAt])

  if (!task) return null

  const apply = (dueAt: number, message: string) => {
    setDueAt(task.id, dueAt)
    onDone(message)
  }

  return (
    <Sheet open title="Change the time limit" onClose={onClose}>
      <p className="sheet-sub">
        {CATEGORY_META[task.category].label} starts at {CATEGORY_META[task.category].note}. Pick any limit you
        need.
      </p>
      <div className="preset-grid">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            className="preset pressable"
            onClick={() => apply(now + preset.ms, `Due in ${preset.label}`)}
          >
            <span className="preset-label">In {preset.label}</span>
            <span className="preset-time">{fmtTime(now + preset.ms)}</span>
          </button>
        ))}
      </div>
      <button
        className="preset preset-wide pressable"
        onClick={() => apply(now + CATEGORY_META[task.category].hours * HOUR, 'Category limit applied')}
      >
        <span className="preset-label">Category limit</span>
        <span className="preset-time">{CATEGORY_META[task.category].note} from now</span>
      </button>

      <label className="field-label" htmlFor="custom-due">
        Exact time
      </label>
      <div className="inline-field">
        <input
          id="custom-due"
          type="datetime-local"
          className="input"
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
        />
        <button
          className="btn btn-soft pressable"
          onClick={() => {
            const ts = fromLocalInput(custom)
            if (ts !== null) apply(ts, 'New time saved')
          }}
        >
          Set
        </button>
      </div>
    </Sheet>
  )
}

export function CommentSheet({
  task,
  onClose,
  onDone,
}: {
  task: Task | null
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [text, setText] = useState('')

  useEffect(() => {
    if (task) setText('')
  }, [task?.id, task?.comments.length])

  if (!task) return null

  const send = () => {
    if (!text.trim()) return
    addComment(task.id, text)
    setText('')
    onDone('Comment added')
  }

  return (
    <Sheet open title="Comments" onClose={onClose}>
      <p className="sheet-sub">{task.summary}</p>
      <div className="comment-list">
        {task.comments.length === 0 ? (
          <p className="comment-empty">No comments yet. Add one to keep the context.</p>
        ) : (
          task.comments.map((comment) => (
            <div className="comment" key={comment.id}>
              <p className="comment-text">{comment.text}</p>
              <span className="comment-time">{fmtTime(comment.at)}</span>
            </div>
          ))
        )}
      </div>
      <div className="inline-field">
        <input
          className="input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Add a comment"
          aria-label="Comment"
          onKeyDown={(event) => {
            if (event.key === 'Enter') send()
          }}
        />
        <button className="btn btn-soft pressable" onClick={send} disabled={!text.trim()}>
          Send
        </button>
      </div>
    </Sheet>
  )
}

export function DetailsSheet({
  task,
  onClose,
  onDone,
}: {
  task: Task | null
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [draft, setDraft] = useState('')
  const [category, setCategory] = useState<Category>('general')
  const [due, setDue] = useState('')
  const [manual, setManual] = useState(false)
  const [manualDue, setManualDue] = useState(false)
  const [showCategories, setShowCategories] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [comment, setComment] = useState('')

  useEffect(() => {
    if (!task) return
    setDraft(task.description)
    setCategory(task.category)
    setDue(toLocalInput(task.dueAt))
    setManual(false)
    setManualDue(false)
    setShowCategories(false)
    setConfirmDelete(false)
    setComment('')
  }, [task?.id])

  if (!task) return null

  const detection = draft.trim() ? classify(draft) : null
  const dueAt = fromLocalInput(due) ?? task.dueAt
  const summary = draft.trim() ? summarize(draft, dueAt) : task.summary
  const done = task.completedAt !== null

  const save = () => {
    if (!draft.trim()) return
    updateTask(task.id, { description: draft, category, dueAt })
    onDone('Task updated')
  }

  return (
    <Sheet open title="Task details" onClose={onClose} tall>
      <label className="field-label" htmlFor="details-text">
        Description
      </label>
      <textarea
        id="details-text"
        className="textarea"
        rows={3}
        value={draft}
        onChange={(event) => {
          const next = event.target.value
          setDraft(next)
          if (!manual) {
            const found = classify(next)
            setCategory(found.category)
          }
          if (!manualDue) {
            const found = classify(next)
            if (found.limit?.dueAt !== undefined) setDue(toLocalInput(found.limit.dueAt))
          }
        }}
      />
      <p className="hint-line">
        Card summary: <strong>{summary}</strong>
      </p>

      <div className="field-row">
        <span className="field-label">Category</span>
        <button className="link-btn pressable" onClick={() => setShowCategories((value) => !value)}>
          {showCategories ? 'Hide' : 'Change'}
        </button>
      </div>
      {!showCategories ? (
        <div className="chip-static">
          <span className="cat-badge small">
            <CategoryIcon category={category} size={17} />
          </span>
          {CATEGORY_META[category].label}
          <span className="badge-auto">{manual ? 'Manually set' : 'Auto'}</span>
        </div>
      ) : (
        <div className="cat-grid">
          {CATEGORY_ORDER.map((item) => (
            <button
              key={item}
              className={`cat-choice pressable${category === item ? ' is-active' : ''}`}
              onClick={() => {
                setCategory(item)
                setManual(true)
              }}
            >
              <CategoryIcon category={item} size={18} />
              <span>{CATEGORY_META[item].label}</span>
              <span className="cat-note">{CATEGORY_META[item].note}</span>
            </button>
          ))}
        </div>
      )}
      {detection && !manual && (
        <p className="hint-line">{detection.reason} Matches: {detection.hits.slice(0, 3).join(', ') || 'none'}.</p>
      )}

      <label className="field-label" htmlFor="details-due">
        Time limit
      </label>
      <input
        id="details-due"
        type="datetime-local"
        className="input"
        value={due}
        onChange={(event) => {
          setDue(event.target.value)
          setManualDue(true)
        }}
      />
      <div className="preset-row">
        {PRESETS.slice(0, 5).map((preset) => (
          <button
            key={preset.label}
            className="chip pressable"
            onClick={() => {
              setDue(toLocalInput(Date.now() + preset.ms))
              setManualDue(true)
            }}
          >
            In {preset.label}
          </button>
        ))}
      </div>

      <div className="field-row spaced">
        <span className="field-label">Comments</span>
        <span className="section-sub">{task.comments.length}</span>
      </div>
      <div className="comment-list">
        {task.comments.length === 0 ? (
          <p className="comment-empty">No comments yet.</p>
        ) : (
          task.comments.map((item) => (
            <div className="comment" key={item.id}>
              <p className="comment-text">{item.text}</p>
              <span className="comment-time">{fmtTime(item.at)}</span>
            </div>
          ))
        )}
      </div>
      <div className="inline-field">
        <input
          className="input"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Add a comment"
          aria-label="Comment"
        />
        <button
          className="btn btn-soft pressable"
          disabled={!comment.trim()}
          onClick={() => {
            addComment(task.id, comment)
            setComment('')
            onDone('Comment added')
          }}
        >
          <ChatIcon size={16} />
        </button>
      </div>

      <div className="sheet-actions">
        <button className="btn btn-primary pressable" onClick={save}>
          <CheckIcon size={18} /> Save changes
        </button>
        <button
          className="btn btn-soft pressable"
          onClick={() => {
            toggleComplete(task.id)
            onDone(done ? 'Task moved back to pending' : 'Task completed')
          }}
        >
          {done ? 'Reopen task' : 'Mark complete'}
        </button>
        <button
          className={`btn btn-danger pressable${confirmDelete ? ' is-confirm' : ''}`}
          onClick={() => {
            if (!confirmDelete) {
              setConfirmDelete(true)
              return
            }
            removeTask(task.id)
            onDone('Task deleted')
          }}
        >
          <TrashIcon size={17} /> {confirmDelete ? 'Tap to confirm' : 'Delete'}
        </button>
      </div>
      <p className="foot-note soft">Created {new Date(task.createdAt).toLocaleDateString()} · saved on this device</p>
    </Sheet>
  )
}
