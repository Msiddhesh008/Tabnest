import { useEffect, useRef, useState } from 'react'

export type PetWalkState = 'idle' | 'walk' | 'chase' | 'react'
export type PetEdge = 'top' | 'right' | 'bottom' | 'left'

export interface PetPoint {
  x: number
  y: number
}

interface BorderBounds {
  minX: number
  maxX: number
  minY: number
  maxY: number
  width: number
  height: number
  peri: number
}

interface UsePetWalkerArgs {
  viewportWidth: number
  viewportHeight: number
  petWidth: number
  petHeight: number
  ball: PetPoint | null
  reducedMotion: boolean
  reactNonce: number
}

interface UsePetWalkerResult {
  x: number
  y: number
  rotate: number
  edge: PetEdge
  facingLeft: boolean
  state: PetWalkState
  moveDuration: number
}

/** Feet sit this many px inside the viewport edge. */
const FOOT_INSET = 1

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function randomIn(min: number, max: number): number {
  return min + Math.random() * Math.max(0, max - min)
}

/** Foot-path rectangle around the viewport. */
function makeBounds(vw: number, vh: number): BorderBounds {
  const minX = FOOT_INSET
  const maxX = Math.max(FOOT_INSET, vw - FOOT_INSET)
  const minY = FOOT_INSET
  const maxY = Math.max(FOOT_INSET, vh - FOOT_INSET)
  const width = Math.max(1, maxX - minX)
  const height = Math.max(1, maxY - minY)
  return { minX, maxX, minY, maxY, width, height, peri: 2 * (width + height) }
}

function normalizeS(s: number, peri: number): number {
  const p = Math.max(1, peri)
  return ((s % p) + p) % p
}

/** Foot contact point on the screen border. */
function toFoot(s: number, b: BorderBounds): PetPoint {
  let d = normalizeS(s, b.peri)
  if (d <= b.width) return { x: b.minX + d, y: b.minY }
  d -= b.width
  if (d <= b.height) return { x: b.maxX, y: b.minY + d }
  d -= b.height
  if (d <= b.width) return { x: b.maxX - d, y: b.maxY }
  d -= b.width
  return { x: b.minX, y: b.maxY - d }
}

function edgeAt(s: number, b: BorderBounds): PetEdge {
  let d = normalizeS(s, b.peri)
  if (d <= b.width) return 'top'
  d -= b.width
  if (d <= b.height) return 'right'
  d -= b.height
  if (d <= b.width) return 'bottom'
  return 'left'
}

/**
 * Always pin the sprite's bottom-center (feet) on the foot point.
 * Only rotation changes per edge — keeps corners continuous (no position jump).
 */
const EDGE_ROTATE: Record<PetEdge, number> = {
  top: 180,
  right: 270,
  bottom: 0,
  left: 90,
}

function unwrapRotate(target: number, current: number): number {
  let next = target
  while (next - current > 180) next -= 360
  while (next - current < -180) next += 360
  return next
}

function poseFromFoot(
  foot: PetPoint,
  edge: PetEdge,
  petW: number,
  petH: number,
  prevRotate: number,
): { x: number; y: number; rotate: number } {
  return {
    x: foot.x - petW / 2,
    y: foot.y - petH,
    rotate: unwrapRotate(EDGE_ROTATE[edge], prevRotate),
  }
}

function projectToS(point: PetPoint, b: BorderBounds): number {
  const dTop = Math.abs(point.y - b.minY)
  const dBottom = Math.abs(point.y - b.maxY)
  const dLeft = Math.abs(point.x - b.minX)
  const dRight = Math.abs(point.x - b.maxX)
  const nearest = Math.min(dTop, dBottom, dLeft, dRight)
  if (nearest === dTop) return clamp(point.x - b.minX, 0, b.width)
  if (nearest === dRight) return b.width + clamp(point.y - b.minY, 0, b.height)
  if (nearest === dBottom) return b.width + b.height + clamp(b.maxX - point.x, 0, b.width)
  return b.width + b.height + b.width + clamp(b.maxY - point.y, 0, b.height)
}

function shortestDelta(from: number, to: number, peri: number): number {
  const p = Math.max(1, peri)
  let d = normalizeS(to - from, p)
  if (d > p / 2) d -= p
  return d
}

function borderWaypoints(from: number, to: number, b: BorderBounds): number[] {
  const peri = b.peri
  const delta = shortestDelta(from, to, peri)
  if (Math.abs(delta) < 2) return [normalizeS(to, peri)]

  const corners = [0, b.width, b.width + b.height, b.width + b.height + b.width, peri]
  const points: number[] = []
  let remaining = Math.abs(delta)
  const dir = delta > 0 ? 1 : -1
  let cur = normalizeS(from, peri)

  let guard = 0
  while (remaining > 1 && guard < 8) {
    guard += 1
    const nextCorner =
      dir > 0
        ? (corners.find((c) => c > cur + 0.5) ?? peri)
        : ([...corners].reverse().find((c) => c < cur - 0.5) ?? 0)

    const toCorner = Math.abs(nextCorner - cur)
    if (toCorner >= remaining - 0.5) {
      points.push(normalizeS(cur + dir * remaining, peri))
      break
    }

    points.push(normalizeS(nextCorner, peri))
    remaining -= toCorner
    if (dir > 0 && nextCorner >= peri) cur = 0
    else if (dir < 0 && nextCorner <= 0) cur = peri
    else cur = nextCorner
  }

  return points.length > 0 ? points : [normalizeS(to, peri)]
}

function pathDurationMs(fromS: number, path: number[], b: BorderBounds): number {
  let wait = 0
  let cursor = fromS
  for (const point of path) {
    const a = toFoot(cursor, b)
    const c = toFoot(point, b)
    const dist = Math.hypot(a.x - c.x, a.y - c.y)
    wait += Math.min(5.5, Math.max(0.85, dist / 95)) * 1000 + 50
    cursor = point
  }
  return wait
}

function durationForDist(dist: number): number {
  return Math.min(5.5, Math.max(0.85, dist / 95))
}

/** Pet walks only on the screen border with feet planted on the edge. */
export function usePetWalker({
  viewportWidth,
  viewportHeight,
  petWidth,
  petHeight,
  ball,
  reducedMotion,
  reactNonce,
}: UsePetWalkerArgs): UsePetWalkerResult {
  const bounds = makeBounds(viewportWidth, viewportHeight)
  const boundsRef = useRef(bounds)
  boundsRef.current = bounds

  const [s, setS] = useState(() => projectToS({ x: bounds.minX + 100, y: bounds.maxY }, bounds))
  const [facingLeft, setFacingLeft] = useState(false)
  const [state, setState] = useState<PetWalkState>('idle')
  const [moveDuration, setMoveDuration] = useState(2)

  const sRef = useRef(s)
  sRef.current = s
  const queueRef = useRef<number[]>([])
  const modeRef = useRef<'wander' | 'chase'>('wander')
  const hopTimerRef = useRef(0)
  const wanderTimerRef = useRef(0)
  const rotateRef = useRef(0)

  const edge = edgeAt(s, bounds)
  const foot = toFoot(s, bounds)
  const pose = poseFromFoot(foot, edge, petWidth, petHeight, rotateRef.current)
  rotateRef.current = pose.rotate

  const clearHop = () => {
    if (hopTimerRef.current) {
      window.clearTimeout(hopTimerRef.current)
      hopTimerRef.current = 0
    }
  }

  const clearWander = () => {
    if (wanderTimerRef.current) {
      window.clearTimeout(wanderTimerRef.current)
      wanderTimerRef.current = 0
    }
  }

  const runQueue = (nextState: PetWalkState, pathDir?: number) => {
    clearHop()
    const next = queueRef.current.shift()
    if (next == null) {
      setState('idle')
      return
    }

    const b = boundsRef.current
    const fromS = sRef.current
    const fromXY = toFoot(fromS, b)
    const toPoint = toFoot(next, b)
    const dist = Math.hypot(fromXY.x - toPoint.x, fromXY.y - toPoint.y)
    const dur = durationForDist(dist)
    const hopDelta = shortestDelta(fromS, next, b.peri)
    // Face travel direction (clockwise ⇒ mirrored). Prefer hop delta; fall back to path dir.
    const dir = Math.abs(hopDelta) > 0.5 ? hopDelta : (pathDir ?? 1)
    setFacingLeft(dir > 0)
    setMoveDuration(dur)
    setState(nextState)
    setS(next)

    hopTimerRef.current = window.setTimeout(() => {
      if (queueRef.current.length > 0) {
        const nextDir = pathDir ?? (Math.sign(dir) || 1)
        runQueue(nextState, nextDir)
      } else setState('idle')
    }, dur * 1000 + 50)
  }

  const startPathTo = (targetS: number, nextState: PetWalkState): number => {
    const b = boundsRef.current
    const fromS = sRef.current
    const pathDir = Math.sign(shortestDelta(fromS, targetS, b.peri)) || 1
    const path = borderWaypoints(fromS, targetS, b)
    queueRef.current = path
    const ms = pathDurationMs(fromS, path, b)
    runQueue(nextState, pathDir)
    return ms
  }

  useEffect(() => {
    if (!reducedMotion) return
    clearHop()
    clearWander()
    queueRef.current = []
    setS(projectToS({ x: 48, y: boundsRef.current.maxY }, boundsRef.current))
    setState('idle')
  }, [reducedMotion])

  useEffect(() => {
    if (ball == null || reducedMotion) return
    modeRef.current = 'chase'
    clearWander()
    startPathTo(projectToS(ball, boundsRef.current), 'chase')
    return () => clearHop()
  }, [ball, reducedMotion, viewportWidth, viewportHeight])

  useEffect(() => {
    if (reducedMotion || ball != null) return
    modeRef.current = 'wander'
    let cancelled = false

    const tick = () => {
      if (cancelled || modeRef.current !== 'wander') return
      const travelMs = startPathTo(randomIn(0, boundsRef.current.peri), 'walk')
      const pause = 800 + Math.random() * 1800
      wanderTimerRef.current = window.setTimeout(tick, travelMs + pause)
    }

    wanderTimerRef.current = window.setTimeout(tick, 500 + Math.random() * 700)

    return () => {
      cancelled = true
      clearWander()
      clearHop()
    }
  }, [ball, reducedMotion, reactNonce, viewportWidth, viewportHeight])

  useEffect(() => {
    if (reactNonce === 0) return
    setState('react')
    const t = window.setTimeout(() => setState(ball != null ? 'chase' : 'idle'), 700)
    return () => window.clearTimeout(t)
  }, [reactNonce, ball])

  useEffect(() => {
    setS((prev) => normalizeS(prev, bounds.peri))
  }, [bounds.peri])

  return {
    x: pose.x,
    y: pose.y,
    rotate: pose.rotate,
    edge,
    facingLeft,
    state,
    moveDuration,
  }
}

/** Snap a point onto the foot-walk border (for ball throws). */
export function projectPointToBorder(
  point: PetPoint,
  viewportWidth: number,
  viewportHeight: number,
): PetPoint {
  const b = makeBounds(viewportWidth, viewportHeight)
  return toFoot(projectToS(point, b), b)
}
