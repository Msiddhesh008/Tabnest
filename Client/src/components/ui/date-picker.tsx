import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const
const PANEL_GAP = 8
const PANEL_MAX_WIDTH = 320

function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function parseDateKey(key: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null
  return date
}

function formatDisplay(key: string): string {
  const date = parseDateKey(key)
  if (!date) return ''
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function monthLabel(cursor: string): string {
  const [y, m] = cursor.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleString(undefined, {
    month: 'long',
    year: 'numeric',
  })
}

function buildCells(monthCursor: string): { dateKey: string; day: number; inMonth: boolean }[] {
  const [y, m] = monthCursor.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const startPad = first.getDay()
  const daysInMonth = new Date(y, m, 0).getDate()
  const prevDays = new Date(y, m - 1, 0).getDate()
  const cells: { dateKey: string; day: number; inMonth: boolean }[] = []

  for (let i = 0; i < startPad; i++) {
    const day = prevDays - startPad + i + 1
    cells.push({ dateKey: toDateKey(new Date(y, m - 2, day)), day, inMonth: false })
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateKey: `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      day,
      inMonth: true,
    })
  }
  while (cells.length % 7 !== 0) {
    const overflow = cells.length - startPad - daysInMonth + 1
    const date = new Date(y, m, overflow)
    cells.push({ dateKey: toDateKey(date), day: date.getDate(), inMonth: false })
  }
  return cells
}

interface PanelPos {
  top: number
  left: number
  width: number
}

interface DatePickerProps {
  id?: string
  value: string
  onChange: (next: string) => void
  allowClear?: boolean
  placeholder?: string
  className?: string
}

/** Themed date picker (glass / neumorph / clay / brutal) replacing native input[type=date]. */
export function DatePicker({
  id,
  value,
  onChange,
  allowClear = true,
  placeholder = 'Pick a date',
  className,
}: DatePickerProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<PanelPos | null>(null)
  const todayKey = useMemo(() => toDateKey(new Date()), [])
  const [monthCursor, setMonthCursor] = useState(() => {
    const base = parseDateKey(value) ?? new Date()
    return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-01`
  })

  useEffect(() => {
    if (!open) return
    const base = parseDateKey(value) ?? new Date()
    setMonthCursor(`${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-01`)
  }, [open, value])

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return

    const place = () => {
      const trigger = triggerRef.current
      const panel = panelRef.current
      if (!trigger) return

      const rect = trigger.getBoundingClientRect()
      const width = Math.min(Math.max(rect.width, 260), PANEL_MAX_WIDTH)
      const panelHeight = panel?.offsetHeight ?? 320
      const spaceBelow = window.innerHeight - rect.bottom - PANEL_GAP
      const spaceAbove = rect.top - PANEL_GAP
      const openUp = spaceBelow < panelHeight && spaceAbove > spaceBelow

      let left = rect.left
      if (left + width > window.innerWidth - 8) {
        left = Math.max(8, window.innerWidth - width - 8)
      }

      const top = openUp
        ? Math.max(8, rect.top - panelHeight - PANEL_GAP)
        : Math.min(rect.bottom + PANEL_GAP, window.innerHeight - panelHeight - 8)

      setPos({ top, left, width })
    }

    place()
    // Re-measure after paint so real panel height is known
    const raf = requestAnimationFrame(place)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, monthCursor])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: PointerEvent) => {
      const target = e.target as Node
      if (triggerRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    // pointerdown in bubble phase — day cells handle select in their own pointerdown first
    document.addEventListener('pointerdown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const cells = useMemo(() => buildCells(monthCursor), [monthCursor])

  const shiftMonth = (delta: number) => {
    const [y, m] = monthCursor.split('-').map(Number)
    const next = new Date(y, m - 1 + delta, 1)
    setMonthCursor(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`)
  }

  const pickDate = (dateKey: string) => {
    onChange(dateKey)
    setOpen(false)
  }

  const panel =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label="Choose date"
            className="date-picker-panel glass-panel fixed z-[80] rounded-2xl border border-white/15 p-3 text-white shadow-xl"
            style={
              pos
                ? { top: pos.top, left: pos.left, width: pos.width, pointerEvents: 'auto' }
                : {
                    visibility: 'hidden',
                    top: 0,
                    left: 0,
                    width: PANEL_MAX_WIDTH,
                    pointerEvents: 'auto',
                  }
            }
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="glass-icon-btn h-8 w-8"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <p className="text-sm font-medium tracking-tight">{monthLabel(monthCursor)}</p>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="glass-icon-btn h-8 w-8"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="mb-1 grid grid-cols-7 gap-1">
              {WEEKDAYS.map((d) => (
                <div
                  key={d}
                  className="py-1 text-center text-[10px] font-semibold uppercase tracking-wider text-white/45"
                >
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell) => {
                const selected = cell.dateKey === value
                const isToday = cell.dateKey === todayKey
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    className={cn(
                      'date-picker-day flex aspect-square items-center justify-center rounded-lg text-sm transition',
                      cell.inMonth ? 'text-white/90' : 'text-white/30',
                      selected && 'date-picker-day--selected bg-white/20 text-white',
                      isToday && !selected && 'date-picker-day--today ring-1 ring-white/35',
                      !selected && cell.inMonth && 'hover:bg-white/10',
                    )}
                    onPointerDown={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      pickDate(cell.dateKey)
                    }}
                  >
                    {cell.day}
                  </button>
                )
              })}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
              {allowClear ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 px-2 text-white/70 hover:text-white"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    onChange('')
                    setOpen(false)
                  }}
                >
                  Clear
                </Button>
              ) : (
                <span />
              )}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-8"
                onPointerDown={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  pickDate(todayKey)
                }}
              >
                Today
              </Button>
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={cn(
          'date-picker-trigger flex h-10 w-full items-center justify-between rounded-xl border border-input bg-card/70 px-3 text-left text-sm shadow-sm transition',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          open && 'ring-2 ring-ring',
        )}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={cn(!value && 'text-muted-foreground')}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        <CalendarDays className="h-4 w-4 opacity-50" />
      </button>
      {panel}
    </div>
  )
}
