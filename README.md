# Dayflow

Dayflow is a small daily task app. Write a task in one line. Dayflow sorts it into a category, keeps the time in a short card summary, and shows your day in a calendar and a dashboard.

Live app: <https://dayflow-tasks-aqv54a.freebuff.site>

## What it does

- **Auto categories** — each task goes into one of five categories: general, communication, work, learning, assignment. Each category has a time limit.
- **Short summaries** — each card shows a summary of 7 words or fewer. The summary always keeps the time.
- **Calendar** — counts of tasks for each day, with a week/month switch.
- **Dashboard** — a health meter and a progress graph.
- **Theme** — dark by default, with a light switch.
- **Local data** — tasks stay in the browser (`localStorage`, key `dayflow.v1`). Nothing goes to a server.

## Run it

```bash
npm ci
npm run dev      # http://localhost:3000
npm run build    # type check and production build
npm run preview  # serve the build
```

You need Node.js 18 or newer.

## Layout

```
src/
  App.tsx                 app shell, state wiring
  main.tsx                entry point
  styles.css              theme tokens and iOS-style layout
  components/
    TasksView.tsx         task list
    TaskCard.tsx          one task card
    CalendarView.tsx      week/month calendar
    DashboardView.tsx     health meter and progress graph
    Sheets.tsx            bottom sheets
    Icons.tsx             inline icons
  lib/
    smart.ts              category rules, date and time parser, summary engine
    store.ts              state and localStorage
    time.ts               time helpers
    types.ts              shared types
    ui.ts                 UI callbacks
index.html
vite.config.ts
tsconfig.json
```

## Data

The app keeps all data in your browser. To clear it, remove the `dayflow.v1` key for the site in your browser storage. There is no account and no sync.

## License

No license is set. All rights reserved.
