import { useEffect, useState } from 'react'
import { cn } from '@/utils/cn'

interface CalendarDateIconProps {
  className?: string
  /** Accepted for LucideIcon drop-in compatibility; unused. */
  strokeWidth?: number
}

function currentDay(): number {
  return new Date().getDate()
}

/** macOS-style calendar glyph: frame + today's day number. */
export function CalendarDateIcon({ className }: CalendarDateIconProps) {
  const [day, setDay] = useState(currentDay)

  useEffect(() => {
    const tick = () => setDay(currentDay())
    const id = window.setInterval(tick, 60_000)
    const onVis = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('calendar-date-icon', className)}
      aria-hidden
    >
      <rect
        x="3.25"
        y="4.25"
        width="17.5"
        height="16.5"
        rx="3.25"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M3.25 9.25h17.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 2.75v2.5M16 2.75v2.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <text
        x="12"
        y="18.2"
        textAnchor="middle"
        fill="currentColor"
        fontSize={day > 9 ? 9.5 : 10.5}
        fontWeight="700"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {day}
      </text>
    </svg>
  )
}
