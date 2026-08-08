import { cn } from '@/utils/cn'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

export interface MonthDayCell {
  dateKey: string
  day: number
  inMonth: boolean
  eventCount: number
  todoCount: number
}

interface MonthGridProps {
  monthCursor: string
  selectedDate: string
  todayKey: string
  days: MonthDayCell[]
  onSelectDate: (dateKey: string) => void
}

/** 7-column month grid with event/todo markers. */
export function MonthGrid({
  monthCursor,
  selectedDate,
  todayKey,
  days,
  onSelectDate,
}: MonthGridProps) {
  const [y, m] = monthCursor.split('-').map(Number)
  const label = new Date(y, m - 1, 1).toLocaleString(undefined, {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="glass-panel rounded-2xl p-4 text-white">
      <p className="mb-3 text-center text-sm font-medium tracking-wide text-white/80">{label}</p>
      <div className="mb-2 grid grid-cols-7 gap-1">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="py-1 text-center text-[10px] font-semibold uppercase tracking-wider text-white/45"
          >
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((cell) => {
          const selected = cell.dateKey === selectedDate
          const isToday = cell.dateKey === todayKey
          const hasItems = cell.eventCount > 0 || cell.todoCount > 0
          return (
            <button
              key={cell.dateKey}
              type="button"
              className={cn(
                'cal-day flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition',
                cell.inMonth ? 'text-white/90' : 'text-white/30',
                selected && 'cal-day--selected bg-white/20 text-white',
                isToday && !selected && 'cal-day--today ring-1 ring-white/35',
                !selected && cell.inMonth && 'hover:bg-white/10',
              )}
              onClick={() => onSelectDate(cell.dateKey)}
            >
              <span className="leading-none">{cell.day}</span>
              {hasItems ? (
                <span className="mt-1 flex items-center gap-0.5">
                  {cell.eventCount > 0 ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-300" title="Events" />
                  ) : null}
                  {cell.todoCount > 0 ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-300" title="Todos" />
                  ) : null}
                </span>
              ) : (
                <span className="mt-1 h-1.5" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
