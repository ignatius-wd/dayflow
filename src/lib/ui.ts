export interface AppUI {
  openAdd: (day?: number) => void
  openDetails: (id: string) => void
  openTimeline: (id: string) => void
  openComment: (id: string) => void
  toast: (message: string) => void
}
