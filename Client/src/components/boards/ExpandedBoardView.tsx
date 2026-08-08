import { useEffect } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { GlassBoard } from '@/components/boards/GlassBoard'
import type { BoardWithItems } from '@/components/boards/BoardCanvas'
import { Button } from '@/components/ui/button'
import {
  getPageTargetCenter,
  rectCenter,
  type Point,
} from '@/utils/pageTarget'

export interface ExpandSession {
  boardId: string
  rects: Map<string, DOMRect>
  target: Point
}

interface ExpandedBoardOverlayProps {
  pageId: string
  boards: BoardWithItems[]
  session: ExpandSession | null
  onClose: () => void
}

const spring = { type: 'spring' as const, stiffness: 160, damping: 22, mass: 0.85 }

/** Full-screen expand: siblings fly into page target; selected board opens detail. */
export function ExpandedBoardOverlay({
  pageId,
  boards,
  session,
  onClose,
}: ExpandedBoardOverlayProps) {
  const reduced = useReducedMotion()
  const open = Boolean(session)
  const expanded = session
    ? boards.find((b) => b.group.id === session.boardId)
    : null

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const target = session?.target ?? getPageTargetCenter(pageId)

  return (
    <AnimatePresence>
      {open && session && expanded ? (
        <motion.div
          key="expand-root"
          className="fixed inset-0 z-50 flex items-center justify-center px-4 py-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.15 : 0.35 }}
        >
          <motion.button
            type="button"
            aria-label="Close expanded board"
            className="expand-backdrop absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Sibling ghosts flying into the page icon */}
          {!reduced
            ? boards.map(({ group }, index) => {
                if (group.id === session.boardId) return null
                const rect = session.rects.get(group.id)
                if (!rect) return null
                const from = rectCenter(rect)
                const dx = target.x - from.x
                const dy = target.y - from.y
                return (
                  <motion.div
                    key={`fly-${group.id}`}
                    className="pointer-events-none fixed z-[51] overflow-hidden rounded-2xl border border-white/15 bg-black/50 shadow-xl backdrop-blur-md"
                    style={{
                      left: rect.left,
                      top: rect.top,
                      width: rect.width,
                      height: Math.min(rect.height, 120),
                    }}
                    initial={{ opacity: 0.95, scale: 1, x: 0, y: 0 }}
                    animate={{
                      opacity: 0,
                      scale: 0.12,
                      x: dx,
                      y: dy,
                      borderRadius: 16,
                    }}
                    transition={{
                      ...spring,
                      delay: Math.min(index * 0.035, 0.28),
                    }}
                  >
                    <div className="truncate px-3 py-2 text-sm font-semibold text-white">
                      {group.name}
                    </div>
                  </motion.div>
                )
              })
            : null}

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={expanded.group.name}
            className="expand-dialog relative z-[52] w-full max-w-xl bg-transparent shadow-none"
            initial={
              reduced
                ? { opacity: 0, scale: 0.96 }
                : (() => {
                    const rect = session.rects.get(session.boardId)
                    if (!rect) return { opacity: 0, scale: 0.9, y: 24 }
                    const from = rectCenter(rect)
                    return {
                      opacity: 0.85,
                      scale: Math.min(rect.width / 520, 0.55),
                      x: from.x - window.innerWidth / 2,
                      y: from.y - window.innerHeight / 2,
                    }
                  })()
            }
            animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
            exit={
              reduced
                ? { opacity: 0, scale: 0.96 }
                : {
                    opacity: 0,
                    scale: 0.2,
                    x: target.x - window.innerWidth / 2,
                    y: target.y - window.innerHeight / 2,
                  }
            }
            transition={spring}
          >
            <div className="mb-2 flex justify-end">
              <Button
                size="icon"
                variant="ghost"
                className="glass-icon-btn h-9 w-9 shrink-0 rounded-full bg-black/40 text-white hover:bg-black/55"
                title="Close"
                onClick={onClose}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="expand-board-shell overflow-hidden rounded-3xl shadow-2xl">
              <div className="max-h-[min(78vh,720px)] overflow-y-auto">
                <GlassBoard board={expanded.group} items={expanded.items} />
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
