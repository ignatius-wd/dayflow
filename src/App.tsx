import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toggleTheme, useStore } from './lib/store'
import type { View } from './lib/types'
import type { AppUI } from './lib/ui'
import { startOfDay } from './lib/time'
import {
  CalendarIcon,
  GaugeIcon,
  MoonIcon,
  PlusIcon,
  SunIcon,
  TasksIcon,
} from './components/Icons'
import TasksView from './components/TasksView'
import CalendarView from './components/CalendarView'
import DashboardView from './components/DashboardView'
import { AddTaskSheet, CommentSheet, DetailsSheet, TimelineSheet } from './components/Sheets'

const TITLES: Record<View, string> = {
  tasks: 'Tasks',
  calendar: 'Calendar',
  dashboard: 'Dashboard',
}

export default function App() {
  const { tasks, theme } = useStore()
  const [view, setView] = useState<View>('tasks')
  const [calendarDay, setCalendarDay] = useState<number | null>(() => startOfDay(Date.now()))
  const [addOpen, setAddOpen] = useState(false)
  const [addDay, setAddDay] = useState<number | undefined>(undefined)
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [timelineId, setTimelineId] = useState<string | null>(null)
  const [commentId, setCommentId] = useState<string | null>(null)
  const [toastText, setToastText] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  const toast = useCallback((message: string) => {
    setToastText(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastText(null), 2300)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b0f13' : '#f2f5f7')
  }, [theme])

  const closeAll = useCallback(() => {
    setAddOpen(false)
    setAddDay(undefined)
    setDetailsId(null)
    setTimelineId(null)
    setCommentId(null)
  }, [])

  const ui = useMemo<AppUI>(
    () => ({
      openAdd: (day?: number) => {
        setAddDay(day)
        setAddOpen(true)
      },
      openDetails: (id: string) => setDetailsId(id),
      openTimeline: (id: string) => setTimelineId(id),
      openComment: (id: string) => setCommentId(id),
      toast,
    }),
    [toast],
  )

  const detailsTask = tasks.find((task) => task.id === detailsId) ?? null
  const timelineTask = tasks.find((task) => task.id === timelineId) ?? null
  const commentTask = tasks.find((task) => task.id === commentId) ?? null
  const pendingCount = tasks.filter((task) => !task.completedAt).length

  const todayLine = new Date().toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="app">
      <div className="shell">
        <header className="topbar">
          <div className="topbar-copy">
            <p className="eyebrow">{todayLine}</p>
            <h1>{TITLES[view]}</h1>
          </div>
          <button
            className="icon-btn theme-btn pressable"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <SunIcon size={20} /> : <MoonIcon size={20} />}
          </button>
        </header>

        <main className="screen" key={view}>
          {view === 'tasks' && <TasksView ui={ui} />}
          {view === 'calendar' && (
            <CalendarView ui={ui} selected={calendarDay} onSelect={setCalendarDay} />
          )}
          {view === 'dashboard' && <DashboardView ui={ui} />}
        </main>

        {view !== 'dashboard' && (
          <button
            className="fab pressable"
            onClick={() => ui.openAdd(view === 'calendar' && calendarDay !== null ? calendarDay : undefined)}
            aria-label="Add a task"
          >
            <PlusIcon size={26} />
          </button>
        )}

        <nav className="tabbar" aria-label="Main">
          <button
            className={`tab pressable${view === 'tasks' ? ' is-active' : ''}`}
            onClick={() => setView('tasks')}
            aria-current={view === 'tasks' ? 'page' : undefined}
          >
            <span className="tab-icon">
              <TasksIcon size={22} />
              {pendingCount > 0 && <span className="tab-badge">{pendingCount}</span>}
            </span>
            <span className="tab-label">Tasks</span>
          </button>
          <button
            className={`tab pressable${view === 'calendar' ? ' is-active' : ''}`}
            onClick={() => setView('calendar')}
            aria-current={view === 'calendar' ? 'page' : undefined}
          >
            <span className="tab-icon">
              <CalendarIcon size={22} />
            </span>
            <span className="tab-label">Calendar</span>
          </button>
          <button
            className={`tab pressable${view === 'dashboard' ? ' is-active' : ''}`}
            onClick={() => setView('dashboard')}
            aria-current={view === 'dashboard' ? 'page' : undefined}
          >
            <span className="tab-icon">
              <GaugeIcon size={22} />
            </span>
            <span className="tab-label">Dashboard</span>
          </button>
        </nav>

        {toastText && <div className="toast">{toastText}</div>}

        <AddTaskSheet
          open={addOpen}
          day={addDay}
          onClose={closeAll}
          onSaved={(message) => {
            closeAll()
            toast(message)
            setView('tasks')
          }}
        />
        <TimelineSheet
          task={timelineTask}
          onClose={() => setTimelineId(null)}
          onDone={(message) => {
            setTimelineId(null)
            toast(message)
          }}
        />
        <CommentSheet
          task={commentTask}
          onClose={() => setCommentId(null)}
          onDone={(message) => toast(message)}
        />
        <DetailsSheet
          task={detailsTask}
          onClose={() => setDetailsId(null)}
          onDone={(message) => {
            setDetailsId(null)
            toast(message)
          }}
        />
      </div>
    </div>
  )
}
