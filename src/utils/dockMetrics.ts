import type { DockSize } from '@/types'

export interface DockMetrics {
  baseSize: number
  slotGap: number
  influence: number
  backdropHeight: number
  maxScale: number
}

const DOCK_METRICS: Record<DockSize, DockMetrics> = {
  small: { baseSize: 40, slotGap: 6, influence: 70, backdropHeight: 52, maxScale: 1.55 },
  medium: { baseSize: 52, slotGap: 8, influence: 88, backdropHeight: 68, maxScale: 1.55 },
  large: { baseSize: 64, slotGap: 10, influence: 108, backdropHeight: 84, maxScale: 1.55 },
}

/** Resolve dock layout metrics for a size preset. */
export function dockMetrics(size: DockSize = 'medium'): DockMetrics {
  return DOCK_METRICS[size] ?? DOCK_METRICS.medium
}
