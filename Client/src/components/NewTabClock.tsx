import { useEffect, useState } from 'react'
import { cn } from '@/utils/cn'

interface NewTabClockProps {
  hour12?: boolean
  showGreeting?: boolean
  /** First / given name for personalized greeting. */
  name?: string | null
  className?: string
}

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatTime(date: Date, hour12: boolean): string {
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    hour12,
  })
}

function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

/** Live clock matching Todos PageHeader: title + subtitle on the left. */
export function NewTabClock({
  hour12 = true,
  showGreeting = true,
  name,
  className,
}: NewTabClockProps) {
  const [now, setNow] = useState(() => new Date())
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setVisible(true))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const greetingBase = greetingForHour(now.getHours())
  const trimmed = name?.trim()
  const greeting =
    trimmed && trimmed.length > 0 ? `${greetingBase}, ${trimmed}` : greetingBase
  const timeLabel = formatTime(now, hour12)
  const dateLabel = formatDate(now)
  const title = showGreeting ? greeting : timeLabel
  const description = showGreeting ? `${timeLabel} · ${dateLabel}` : dateLabel

  return (
    <div
      className={cn(
        'mb-6 flex w-full flex-col gap-4 transition-opacity duration-500 sm:flex-row sm:items-end sm:justify-between',
        visible ? 'opacity-100' : 'opacity-0',
        className,
      )}
    >
      <div>
        <h1
          className={cn(
            'text-2xl font-semibold tracking-tight drop-shadow-sm sm:text-3xl',
            !showGreeting && 'tabular-nums',
          )}
        >
          {title}
        </h1>
        <p
          className="mt-1 text-sm tabular-nums opacity-65"
          aria-live="polite"
          aria-atomic="true"
        >
          {description}
        </p>
      </div>
    </div>
  )
}
