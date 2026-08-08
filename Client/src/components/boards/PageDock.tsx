import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { NavLink } from 'react-router-dom'
import { Pencil, Share2, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { usePageActions } from '@/hooks/usePageActions'
import { DOCK_APP_ICONS, pageInitial, pageLucideIcon } from '@/utils/pageIcon'
import { CalendarDateIcon } from '@/components/CalendarDateIcon'
import { dockMetrics, type DockMetrics } from '@/utils/dockMetrics'
import type { DockSize, Page } from '@/types'
import { cn } from '@/utils/cn'
import { PAGE_TARGET_ATTR } from '@/utils/pageTarget'

interface PageDockProps {
  pages: Page[]
  activePageId: string | null
  isHomeRoute: boolean
  dockSize?: DockSize
  onSelectPage: (pageId: string) => void
  onAddPage: () => void
}

function dockScale(distance: number, influence: number, maxScale: number, reducedMotion: boolean): number {
  if (reducedMotion) return 1
  if (distance >= influence) return 1
  const t = 1 - distance / influence
  return 1 + (maxScale - 1) * (0.5 - 0.5 * Math.cos(Math.PI * t))
}

function DockIconFace({
  label,
  children,
  className,
  active,
}: {
  label: string
  children: ReactNode
  className?: string
  active?: boolean
}) {
  return (
    <span
      className={cn(
        'dock-icon-face flex h-full w-full items-center justify-center rounded-[22%] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_4px_14px_rgb(0_0_0/0.35)]',
        className,
      )}
      data-active={active ? 'true' : undefined}
      aria-hidden
    >
      {children}
      <span className="sr-only">{label}</span>
    </span>
  )
}

function DockTooltip({ label, visible }: { label: string; visible: boolean }) {
  if (!visible) return null
  return (
    <span className="dock-tooltip pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/85 px-2 py-1 text-xs text-white shadow-lg">
      {label}
    </span>
  )
}

function DockPageIcon({
  page,
  isActive,
  canDelete,
  fallbackPageId,
  scale,
  showTooltip,
  metrics,
  onSelect,
  onHover,
}: {
  page: Page
  isActive: boolean
  canDelete: boolean
  fallbackPageId: string | null
  scale: number
  showTooltip: boolean
  metrics: DockMetrics
  onSelect: () => void
  onHover: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const {
    confirmDelete,
    setConfirmDelete,
    renamePage,
    sharePage,
    onDelete,
    deleteLoading,
  } = usePageActions(page)

  const Icon = pageLucideIcon(page.name)
  const { baseSize, slotGap, maxScale } = metrics
  const slotWidth = baseSize * scale + slotGap

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="dock-item relative flex flex-col items-center justify-end outline-none"
            style={{
              width: slotWidth,
              height: baseSize * maxScale,
            }}
            title={page.name}
            aria-label={page.name}
            aria-current={isActive ? 'page' : undefined}
            {...(isActive ? { [PAGE_TARGET_ATTR]: page.id } : {})}
            onPointerDown={(e) => {
              // Keep left-click for select; open menu via right-click only.
              if (e.button === 0) e.preventDefault()
            }}
            onClick={() => onSelect()}
            onContextMenu={(e) => {
              e.preventDefault()
              setMenuOpen(true)
            }}
            onFocus={onHover}
            onPointerEnter={onHover}
          >
            <DockTooltip label={page.name} visible={showTooltip} />
            <span
              className="relative block"
              style={{
                width: baseSize,
                height: baseSize,
                transform: `scale(${scale})`,
                transformOrigin: 'bottom center',
              }}
            >
              <DockIconFace
                label={page.name}
                active={isActive}
                className={cn(
                  'bg-gradient-to-br from-white/25 to-white/5',
                  isActive && 'ring-2 ring-white/50',
                )}
              >
                {Icon ? (
                  <Icon className="h-[46%] w-[46%]" strokeWidth={1.75} />
                ) : (
                  <span className="text-[1.05rem] font-semibold tracking-tight">
                    {pageInitial(page.name)}
                  </span>
                )}
              </DockIconFace>
            </span>
            <span
              className={cn(
                'dock-active-dot pointer-events-none absolute bottom-0 h-1 w-1 rounded-full bg-white/85 transition-opacity',
                isActive ? 'opacity-100' : 'opacity-0',
              )}
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          align="center"
          className="glass-panel min-w-[11rem] border-white/15 text-white"
        >
          <DropdownMenuItem onClick={() => void renamePage()}>
            <Pencil className="h-4 w-4" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void sharePage()}>
            <Share2 className="h-4 w-4" />
            Share Page
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-red-300 focus:text-red-200"
            disabled={!canDelete}
            onClick={() => {
              if (!canDelete) return
              setConfirmDelete(true)
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete page?"
        description={`Delete “${page.name}” and all of its boards? This cannot be undone.`}
        loading={deleteLoading}
        onOpenChange={setConfirmDelete}
        onConfirm={() => void onDelete({ isActive, fallbackPageId })}
      />
    </>
  )
}

function DockActionButton({
  id,
  label,
  scale,
  showTooltip,
  metrics,
  onHover,
  onClick,
  faceClassName,
  children,
  active,
}: {
  id: string
  label: string
  scale: number
  showTooltip: boolean
  metrics: DockMetrics
  onHover: () => void
  onClick?: () => void
  faceClassName?: string
  children: ReactNode
  active?: boolean
}) {
  const { baseSize, slotGap, maxScale } = metrics
  const slotWidth = baseSize * scale + slotGap
  return (
    <button
      type="button"
      data-dock-id={id}
      className="dock-item relative flex flex-col items-center justify-end outline-none"
      style={{
        width: slotWidth,
        height: baseSize * maxScale,
      }}
      title={label}
      aria-label={label}
      onClick={onClick}
      onFocus={onHover}
      onPointerEnter={onHover}
    >
      <DockTooltip label={label} visible={showTooltip} />
      <span
        className="relative block"
        style={{
          width: baseSize,
          height: baseSize,
          transform: `scale(${scale})`,
          transformOrigin: 'bottom center',
        }}
      >
        <DockIconFace label={label} active={active} className={faceClassName}>
          {children}
        </DockIconFace>
      </span>
      <span
        className={cn(
          'dock-active-dot pointer-events-none absolute bottom-0 h-1 w-1 rounded-full bg-white/85 transition-opacity',
          active ? 'opacity-100' : 'opacity-0',
        )}
      />
    </button>
  )
}

/** Bottom macOS-style dock: pages, add, then Todos / Notes / Settings. */
export function PageDock({
  pages,
  activePageId,
  isHomeRoute,
  dockSize = 'medium',
  onSelectPage,
  onAddPage,
}: PageDockProps) {
  const metrics = useMemo(() => dockMetrics(dockSize), [dockSize])
  const { baseSize, slotGap, influence, backdropHeight, maxScale } = metrics

  const dockRef = useRef<HTMLDivElement>(null)
  const [cursorX, setCursorX] = useState<number | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // Resting layout slots (pages + add + separator gap + 3 nav) for jitter-free magnification.
  const layoutIds = useMemo(() => {
    return [
      ...pages.map((p) => `page-${p.id}`),
      'add',
      '__sep__',
      'todos',
      'calendar',
      'notes',
      'settings',
    ]
  }, [pages])

  const scales = useMemo(() => {
    const map = new Map<string, number>()
    const dock = dockRef.current
    const paddingX = 8
    const sepWidth = 14
    const restingSlot = baseSize + slotGap

    let x = (dock?.getBoundingClientRect().left ?? 0) + paddingX + restingSlot / 2

    for (const id of layoutIds) {
      if (id === '__sep__') {
        x += sepWidth
        continue
      }
      if (cursorX === null) {
        map.set(id, reducedMotion && hoveredId === id ? 1.12 : 1)
      } else {
        map.set(id, dockScale(Math.abs(cursorX - x), influence, maxScale, reducedMotion))
      }
      x += restingSlot
    }
    return map
  }, [layoutIds, cursorX, hoveredId, reducedMotion, baseSize, slotGap, influence, maxScale])

  const onPointerMove = useCallback((e: ReactPointerEvent) => {
    setCursorX(e.clientX)
  }, [])

  const onPointerLeave = useCallback(() => {
    setCursorX(null)
    setHoveredId(null)
  }, [])

  const tipVisible = (id: string, scale: number) =>
    hoveredId === id || (cursorX !== null && scale > 1.18)

  const AddIcon = DOCK_APP_ICONS.add
  const TodosIcon = DOCK_APP_ICONS.todos
  const NotesIcon = DOCK_APP_ICONS.notes
  const SettingsIcon = DOCK_APP_ICONS.settings

  const shellHeight = baseSize * maxScale + 36

  return (
    <nav
      aria-label="Dock"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
    >
      <div
        ref={dockRef}
        className="dock-shell pointer-events-auto relative"
        style={{ height: shellHeight }}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        {/* Constant-height glass pill; icons overflow above on magnify */}
        <div
          className="page-dock pointer-events-none absolute inset-x-0 bottom-0"
          style={{ height: backdropHeight }}
          aria-hidden
        />

        <div className="relative z-10 flex h-full items-end px-2 pb-2">
          {pages.map((page) => {
            const id = `page-${page.id}`
            const scale = scales.get(id) ?? 1
            const fallbackPageId = pages.find((p) => p.id !== page.id)?.id ?? null
            return (
              <DockPageIcon
                key={id}
                page={page}
                isActive={isHomeRoute && page.id === activePageId}
                canDelete={pages.length > 1}
                fallbackPageId={fallbackPageId}
                scale={scale}
                metrics={metrics}
                showTooltip={tipVisible(id, scale)}
                onSelect={() => onSelectPage(page.id)}
                onHover={() => setHoveredId(id)}
              />
            )
          })}

          {(() => {
            const id = 'add'
            const scale = scales.get(id) ?? 1
            return (
              <DockActionButton
                id={id}
                label="Add page"
                scale={scale}
                metrics={metrics}
                showTooltip={tipVisible(id, scale)}
                onHover={() => setHoveredId(id)}
                onClick={onAddPage}
                faceClassName="bg-gradient-to-br from-primary/90 to-primary/55"
              >
                <AddIcon className="h-[46%] w-[46%]" strokeWidth={2.25} />
              </DockActionButton>
            )
          })()}

          <div
            className="mx-1.5 mb-3 h-9 w-px shrink-0 self-end bg-white/25"
            aria-hidden
          />

          {(
            [
              { id: 'todos', label: 'Todos', to: '/todos', Icon: TodosIcon },
              { id: 'calendar', label: 'Calendar', to: '/calendar', Icon: null },
              { id: 'notes', label: 'Notes', to: '/notes', Icon: NotesIcon },
              {
                id: 'settings',
                label: 'Settings',
                to: '/settings',
                Icon: SettingsIcon,
              },
            ] as const
          ).map(({ id, label, to, Icon }) => {
            const scale = scales.get(id) ?? 1
            const slotWidth = baseSize * scale + slotGap
            return (
              <div
                key={id}
                className="dock-item relative flex flex-col items-center justify-end"
                style={{
                  width: slotWidth,
                  height: baseSize * maxScale,
                }}
                onFocusCapture={() => setHoveredId(id)}
                onPointerEnter={() => setHoveredId(id)}
              >
                <NavLink
                  to={to}
                  title={label}
                  aria-label={label}
                  className="relative flex h-full w-full flex-col items-center justify-end outline-none"
                >
                  {({ isActive }) => (
                    <>
                      <DockTooltip label={label} visible={tipVisible(id, scale)} />
                      <span
                        className="relative block"
                        style={{
                          width: baseSize,
                          height: baseSize,
                          transform: `scale(${scale})`,
                          transformOrigin: 'bottom center',
                        }}
                      >
                        <DockIconFace
                          label={label}
                          active={isActive}
                          className={cn(
                            'bg-gradient-to-br from-white/20 to-black/30',
                            isActive && 'ring-2 ring-white/45',
                          )}
                        >
                          {id === 'calendar' || Icon == null ? (
                            <CalendarDateIcon className="h-[52%] w-[52%]" />
                          ) : (
                            <Icon className="h-[46%] w-[46%]" strokeWidth={1.75} />
                          )}
                        </DockIconFace>
                      </span>
                      <span
                        className={cn(
                          'dock-active-dot pointer-events-none absolute bottom-0 h-1 w-1 rounded-full bg-white/85 transition-opacity',
                          isActive ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                    </>
                  )}
                </NavLink>
              </div>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
