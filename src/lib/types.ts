export type Category =
  | 'general'
  | 'communication'
  | 'work'
  | 'learning'
  | 'assignment'

export type Theme = 'dark' | 'light'

export type View = 'tasks' | 'calendar' | 'dashboard'

export interface TaskComment {
  id: string
  text: string
  at: number
}

export interface Task {
  id: string
  description: string
  summary: string
  category: Category
  createdAt: number
  dueAt: number
  completedAt: number | null
  comments: TaskComment[]
}
