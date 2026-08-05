import type { HTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'section' | 'aside'
}

/** Shared liquid-glass surface used by boards and overlays. */
export function GlassPanel({ as: Comp = 'div', className, ...props }: GlassPanelProps) {
  return <Comp className={cn('glass-panel rounded-2xl backdrop-blur-md', className)} {...props} />
}
