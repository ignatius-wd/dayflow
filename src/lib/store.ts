import { useSyncExternalStore } from 'react'
import type { Category, Task, TaskComment, Theme } from './types'
import { CATEGORY_META, previewTask, summarize } from './smart'
import { DAY, HOUR, MINUTE, startOfDay } from './time'

export interface AppState {
  tasks: Task[]
  theme: Theme
}

const KEY = 'dayflow.v1'

function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

function seed(): Task[] {
  const now = Date.now()
  const make = (description: string, dueAt: number, completedAt: number | null): Task => {
    const preview = previewTask(description, { now: dueAt - 2 * HOUR })
    return {
      id: uid(),
      description,
      summary: summarize(description, dueAt),
      category: preview.detection.category,
      createdAt: Math.round(dueAt - 6 * HOUR),
      dueAt,
      completedAt,
      comments: [],
    }
  }
  const today = startOfDay(now)
  return [
    make('Reply to the landlord about the lease renewal', now - 3 * HOUR, null),
    make('Email the design team the revised project brief', now + 2 * HOUR, null),
    make('Prepare the slides for the client review', now + 8 * HOUR, null),
    make('Finish chapter 4 of the statistics book', now + 14 * HOUR, null),
    make('Buy groceries and refill the water filter', now + 20 * HOUR, null),
    make('Submit the research assignment in 2 days', now + 2 * DAY, null),
    make('Read the API docs for the payments update', today - DAY + 10 * HOUR, today - DAY + 9 * HOUR),
    make('Call the bank about the card fee', today - DAY + 12 * HOUR, today - DAY + 15 * HOUR),
    make('Study statistics chapter 3', today + 9 * HOUR, today + 8 * HOUR),
    make('Send the weekly update email to the team', today - 2 * DAY + 11 * HOUR, today - 2 * DAY + 10 * HOUR),
    make('Buy a birthday gift for Maya', today - 2 * DAY + 13 * HOUR, today - 2 * DAY + 18 * HOUR),
  ]
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { tasks: seed(), theme: 'dark' }
    const parsed = JSON.parse(raw) as Partial<AppState>
    const tasks = Array.isArray(parsed.tasks)
      ? parsed.tasks.map((task) => ({
          ...task,
          // Keep the generated summary in step with the new format.
          summary: summarize(task.description, task.dueAt),
        }))
      : []
    const theme: Theme = parsed.theme === 'light' ? 'light' : 'dark'
    return { tasks, theme }
  } catch {
    return { tasks: seed(), theme: 'dark' }
  }
}

let state: AppState = load()
const listeners = new Set<() => void>()

function commit(next: AppState) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage full or blocked: the session still works in memory */
  }
  listeners.forEach((fn) => fn())
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function snapshot(): AppState {
  return state
}

export function useStore(): AppState {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

export function setTheme(theme: Theme): void {
  commit({ ...state, theme })
}

export function toggleTheme(): void {
  setTheme(state.theme === 'dark' ? 'light' : 'dark')
}

export interface AddTaskInput {
  description: string
  /** When the task is added from a calendar day, start the clock at that day. */
  forDay?: number
  now?: number
}

export interface AddTaskResult {
  task: Task | null
  needsLimit: boolean
}

export function addTask(input: AddTaskInput): AddTaskResult {
  const now = input.now ?? Date.now()
  const text = input.description.trim()
  if (!text) return { task: null, needsLimit: false }

  const isFutureDay = input.forDay !== undefined && startOfDay(input.forDay) !== startOfDay(now)
  const base = isFutureDay ? startOfDay(input.forDay as number) + 9 * HOUR : now
  const dayEnd = isFutureDay ? (startOfDay(input.forDay as number) + DAY - 15 * MINUTE) : undefined
  const preview = previewTask(text, { now, base, dayEnd })

  if (preview.needsLimit) return { task: null, needsLimit: true }

  const task: Task = {
    id: uid(),
    description: text,
    summary: summarize(text, preview.dueAt),
    category: preview.detection.category,
    createdAt: now,
    dueAt: preview.dueAt,
    completedAt: null,
    comments: [],
  }
  commit({ ...state, tasks: [task, ...state.tasks] })
  return { task, needsLimit: false }
}

function patchTask(id: string, patch: Partial<Task>): void {
  commit({
    ...state,
    tasks: state.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)),
  })
}

export function toggleComplete(id: string): boolean {
  const task = state.tasks.find((t) => t.id === id)
  if (!task) return false
  const completedAt = task.completedAt ? null : Date.now()
  patchTask(id, { completedAt })
  return completedAt !== null
}

export function markComplete(id: string): void {
  patchTask(id, { completedAt: Date.now() })
}

export function setDueAt(id: string, dueAt: number): void {
  const task = state.tasks.find((t) => t.id === id)
  if (!task) return
  patchTask(id, { dueAt, summary: summarize(task.description, dueAt) })
}

export function setCategory(id: string, category: Category): void {
  patchTask(id, { category })
}

export function updateDescription(id: string, description: string): void {
  const task = state.tasks.find((t) => t.id === id)
  if (!task) return
  patchTask(id, { description, summary: summarize(description, task.dueAt) })
}

export function updateTask(
  id: string,
  changes: { description: string; category: Category; dueAt: number },
): void {
  patchTask(id, {
    description: changes.description.trim(),
    summary: summarize(changes.description, changes.dueAt),
    category: changes.category,
    dueAt: changes.dueAt,
  })
}

export function addComment(id: string, text: string): void {
  const body = text.trim()
  if (!body) return
  const comment: TaskComment = { id: uid(), text: body, at: Date.now() }
  commit({
    ...state,
    tasks: state.tasks.map((task) =>
      task.id === id ? { ...task, comments: [...task.comments, comment] } : task,
    ),
  })
}

export function removeTask(id: string): void {
  commit({ ...state, tasks: state.tasks.filter((task) => task.id !== id) })
}

export function categoryLimitText(category: Category): string {
  return CATEGORY_META[category].note
}
