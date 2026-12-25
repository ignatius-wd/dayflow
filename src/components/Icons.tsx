import type { SVGProps } from 'react'
import type { Category } from '../lib/types'

interface IconProps {
  size?: number
  className?: string
}

function Svg({ size = 22, className, children }: IconProps & { children: React.ReactNode }) {
  const props: SVGProps<SVGSVGElement> = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': true,
    focusable: false,
  }
  return <svg {...props}>{children}</svg>
}

const back = { fill: 'currentColor', opacity: 0.24, stroke: 'none' } as const

export function TasksIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="3" width="18" height="18" rx="6" {...back} />
      <path d="M8 8.5h8M8 12h5.5M8 15.5h3.5" />
    </Svg>
  )
}

export function CalendarIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="5" width="18" height="16" rx="5" {...back} />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
      <circle cx="8" cy="14" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="14" r="1" fill="currentColor" stroke="none" opacity="0.5" />
    </Svg>
  )
}

export function GaugeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="3" width="18" height="18" rx="6" {...back} />
      <path d="M7.5 15.5v-3M12 15.5V8.5M16.5 15.5v-5" />
    </Svg>
  )
}

export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" {...back} />
      <path d="M12 8.5v7M8.5 12h7" />
    </Svg>
  )
}

export function SunIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4.2" {...back} />
      <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6.2 6.2l1.4 1.4M16.4 16.4l1.4 1.4M17.8 6.2l-1.4 1.4M7.6 16.4l-1.4 1.4" />
    </Svg>
  )
}

export function MoonIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2Z"
        fill="currentColor"
        opacity="0.24"
        stroke="none"
      />
      <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2Z" />
    </Svg>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5.5 12.5 10 17l8.5-9.5" />
    </Svg>
  )
}

export function CheckRingIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" {...back} />
      <path d="M7.6 12.3 10.6 15.2 16.4 9" />
    </Svg>
  )
}

export function ClockIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" {...back} />
      <path d="M12 7.4V12l3.2 2" />
    </Svg>
  )
}

export function ChatIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M4 8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4.5a4 4 0 0 1-4 4h-6L5.6 20.4A1 1 0 0 1 4 19.6Z"
        fill="currentColor"
        opacity="0.24"
        stroke="none"
      />
      <path d="M4 8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4.5a4 4 0 0 1-4 4h-6L5.6 20.4A1 1 0 0 1 4 19.6Z" />
      <path d="M8 9h8M8 12.5h5" />
    </Svg>
  )
}

export function SlidersIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="16" rx="5" {...back} />
      <path d="M7 9h10M7 15h10" />
      <circle cx="14" cy="9" r="1.9" fill="currentColor" stroke="none" />
      <circle cx="10" cy="15" r="1.9" fill="currentColor" stroke="none" />
    </Svg>
  )
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.5 9.5 12 15l5.5-5.5" />
    </Svg>
  )
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14.5 6.5 9 12l5.5 5.5" />
    </Svg>
  )
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9.5 6.5 15 12l-5.5 5.5" />
    </Svg>
  )
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 7l10 10M17 7 7 17" />
    </Svg>
  )
}

export function TrashIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 7.5h14l-1 11a2.5 2.5 0 0 1-2.5 2.3H8.5A2.5 2.5 0 0 1 6 18.5Z" {...back} />
      <path d="M5 7.5h14M9.5 7.5V5.8A1.8 1.8 0 0 1 11.3 4h1.4a1.8 1.8 0 0 1 1.8 1.8v1.7M10 11v6M14 11v6" />
    </Svg>
  )
}

export function SparkIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M12 3.5c.6 3.4 1.6 4.4 5 5-3.4.6-4.4 1.6-5 5-.6-3.4-1.6-4.4-5-5 3.4-.6 4.4-1.6 5-5Z"
        fill="currentColor"
        opacity="0.3"
        stroke="none"
      />
      <path d="M12 3.5c.6 3.4 1.6 4.4 5 5-3.4.6-4.4 1.6-5 5-.6-3.4-1.6-4.4-5-5 3.4-.6 4.4-1.6 5-5Z" />
      <path d="M17.8 15.2c.3 1.6.8 2.1 2.4 2.4-1.6.3-2.1.8-2.4 2.4-.3-1.6-.8-2.1-2.4-2.4 1.6-.3 2.1-.8 2.4-2.4Z" />
    </Svg>
  )
}

export function BriefcaseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="7.5" width="18" height="13" rx="4" {...back} />
      <path d="M3.5 7.5h17v13h-17zM8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3 12.5h18" />
    </Svg>
  )
}

export function BookIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M4 5.5A2 2 0 0 1 6 3.5h5.5v16H6a2 2 0 0 0-2 2Z"
        fill="currentColor"
        opacity="0.24"
        stroke="none"
      />
      <path d="M12 4h6a2 2 0 0 1 2 2v13.5a2 2 0 0 0-2-2h-6Z" {...back} />
      <path d="M12 4H6a2 2 0 0 0-2 2v13.5a2 2 0 0 1 2-2h6ZM12 4v15.5" />
    </Svg>
  )
}

export function ClipboardIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="5" width="16" height="16" rx="4" {...back} />
      <path d="M4 5h16v16H4zM9 3h6v3.5H9z" />
      <path d="M8.5 11h7M8.5 15h4.5" />
    </Svg>
  )
}

export function CategoryIcon({ category, size = 20 }: { category: Category; size?: number }) {
  switch (category) {
    case 'communication':
      return <ChatIcon size={size} />
    case 'work':
      return <BriefcaseIcon size={size} />
    case 'learning':
      return <BookIcon size={size} />
    case 'assignment':
      return <ClipboardIcon size={size} />
    default:
      return <SparkIcon size={size} />
  }
}
