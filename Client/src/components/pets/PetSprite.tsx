import type { ReactElement } from 'react'
import type { PetSize, PetType } from '@/types'
import { cn } from '@/utils/cn'

interface PetSpriteProps {
  type: PetType
  size: PetSize
  walking: boolean
  facingLeft: boolean
  reacting: boolean
}

const PET_SVGS: Record<PetType, () => ReactElement> = {
  cat: CatSvg,
  dog: DogSvg,
  duck: DuckSvg,
  bug: BugSvg,
  crab: CrabSvg,
  penguin: PenguinSvg,
}

/** Pixel-style SVG pet with CSS walk cycle (no emoji). */
export function PetSprite({ type, size, walking, facingLeft, reacting }: PetSpriteProps) {
  const Svg = PET_SVGS[type]
  return (
    <span
      className={cn(
        'pet-sprite',
        `pet-sprite--${type}`,
        size === 'small' ? 'pet-sprite--sm' : 'pet-sprite--md',
        walking && 'is-walking',
        reacting && 'is-reacting',
        facingLeft && 'is-facing-left',
      )}
      aria-hidden
    >
      <Svg />
    </span>
  )
}

function CatSvg() {
  return (
    <svg viewBox="0 0 32 24" width="100%" height="100%" className="pet-svg">
      <g className="pet-body">
        <ellipse cx="14" cy="14" rx="9" ry="6" fill="#f59e0b" />
        <circle cx="22" cy="10" r="5" fill="#f59e0b" />
        <polygon points="18,6 20,2 22,7" fill="#f59e0b" />
        <polygon points="22,7 26,2 27,8" fill="#f59e0b" />
        <circle cx="21" cy="9" r="0.8" fill="#111" />
        <circle cx="24.5" cy="9" r="0.8" fill="#111" />
        <path d="M20 12 Q22 13 24 12" stroke="#111" strokeWidth="0.8" fill="none" />
        <path className="pet-tail" d="M5 12 Q1 6 3 3" stroke="#f59e0b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>
      <g className="pet-legs">
        <rect className="pet-leg pet-leg-a" x="8" y="18" width="2.5" height="6" rx="1" fill="#d97706" />
        <rect className="pet-leg pet-leg-b" x="12" y="18" width="2.5" height="6" rx="1" fill="#d97706" />
        <rect className="pet-leg pet-leg-c" x="16" y="18" width="2.5" height="6" rx="1" fill="#d97706" />
        <rect className="pet-leg pet-leg-d" x="19.5" y="18" width="2.5" height="6" rx="1" fill="#d97706" />
      </g>
    </svg>
  )
}

function DogSvg() {
  return (
    <svg viewBox="0 0 32 24" width="100%" height="100%" className="pet-svg">
      <g className="pet-body">
        <ellipse cx="14" cy="14" rx="9" ry="6" fill="#a16207" />
        <circle cx="23" cy="11" r="5" fill="#a16207" />
        <ellipse cx="26" cy="13" rx="2" ry="1.4" fill="#78350f" />
        <ellipse cx="20" cy="8" rx="2.2" ry="3" fill="#92400e" />
        <ellipse cx="26" cy="8" rx="2.2" ry="3" fill="#92400e" />
        <circle cx="22" cy="10" r="0.8" fill="#111" />
        <circle cx="25" cy="10" r="0.8" fill="#111" />
        <path className="pet-tail" d="M5 13 Q0 8 2 4" stroke="#a16207" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      </g>
      <g className="pet-legs">
        <rect className="pet-leg pet-leg-a" x="8" y="18" width="2.6" height="6" rx="1" fill="#78350f" />
        <rect className="pet-leg pet-leg-b" x="12" y="18" width="2.6" height="6" rx="1" fill="#78350f" />
        <rect className="pet-leg pet-leg-c" x="16" y="18" width="2.6" height="6" rx="1" fill="#78350f" />
        <rect className="pet-leg pet-leg-d" x="19.5" y="18" width="2.6" height="6" rx="1" fill="#78350f" />
      </g>
    </svg>
  )
}

function DuckSvg() {
  return (
    <svg viewBox="0 0 32 24" width="100%" height="100%" className="pet-svg">
      <g className="pet-body">
        <ellipse cx="14" cy="14" rx="8" ry="5.5" fill="#facc15" />
        <circle cx="22" cy="10" r="4.5" fill="#facc15" />
        <ellipse cx="27" cy="11" rx="2.4" ry="1.2" fill="#ea580c" />
        <circle cx="23.5" cy="9" r="0.8" fill="#111" />
        <path className="pet-tail" d="M6 13 Q2 10 3 7" stroke="#eab308" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </g>
      <g className="pet-legs">
        <rect className="pet-leg pet-leg-a" x="11" y="18" width="2.2" height="6" rx="1" fill="#ea580c" />
        <rect className="pet-leg pet-leg-b" x="16" y="18" width="2.2" height="6" rx="1" fill="#ea580c" />
      </g>
    </svg>
  )
}

function BugSvg() {
  return (
    <svg viewBox="0 0 32 24" width="100%" height="100%" className="pet-svg">
      <g className="pet-body">
        <ellipse cx="15" cy="13" rx="8" ry="5.5" fill="#84cc16" />
        <ellipse cx="15" cy="13" rx="8" ry="5.5" fill="none" stroke="#4d7c0f" strokeWidth="1" />
        <path d="M11 10 Q15 12 19 10" stroke="#4d7c0f" strokeWidth="1" fill="none" />
        <path d="M11 14 Q15 16 19 14" stroke="#4d7c0f" strokeWidth="1" fill="none" />
        <circle cx="23" cy="11" r="3.6" fill="#a3e635" />
        <circle cx="22" cy="10" r="0.7" fill="#111" />
        <circle cx="24.4" cy="10" r="0.7" fill="#111" />
        <path d="M21 7 Q19 3 20 2" stroke="#365314" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <path d="M25 7 Q27 3 26 2" stroke="#365314" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <path className="pet-tail" d="M7 13 Q3 11 4 8" stroke="#65a30d" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
      <g className="pet-legs">
        <rect className="pet-leg pet-leg-a" x="9" y="18" width="2" height="6" rx="1" fill="#3f6212" />
        <rect className="pet-leg pet-leg-b" x="13" y="18" width="2" height="6" rx="1" fill="#3f6212" />
        <rect className="pet-leg pet-leg-c" x="17" y="18" width="2" height="6" rx="1" fill="#3f6212" />
        <rect className="pet-leg pet-leg-d" x="21" y="18" width="2" height="6" rx="1" fill="#3f6212" />
      </g>
    </svg>
  )
}

function CrabSvg() {
  return (
    <svg viewBox="0 0 32 24" width="100%" height="100%" className="pet-svg">
      <g className="pet-body">
        <ellipse cx="16" cy="13" rx="9" ry="5.5" fill="#f97316" />
        <circle cx="12.5" cy="11" r="1" fill="#111" />
        <circle cx="19.5" cy="11" r="1" fill="#111" />
        <path d="M11 8 Q9 4 7 5" stroke="#ea580c" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M21 8 Q23 4 25 5" stroke="#ea580c" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M6 10 Q2 8 3 12 Q5 14 7 12" fill="#fb923c" stroke="#c2410c" strokeWidth="0.8" />
        <path d="M26 10 Q30 8 29 12 Q27 14 25 12" fill="#fb923c" stroke="#c2410c" strokeWidth="0.8" />
        <path className="pet-tail" d="M16 17 Q16 20 16 21" stroke="#ea580c" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </g>
      <g className="pet-legs">
        <rect className="pet-leg pet-leg-a" x="8" y="18" width="2.2" height="6" rx="1" fill="#c2410c" />
        <rect className="pet-leg pet-leg-b" x="12" y="18" width="2.2" height="6" rx="1" fill="#c2410c" />
        <rect className="pet-leg pet-leg-c" x="17.5" y="18" width="2.2" height="6" rx="1" fill="#c2410c" />
        <rect className="pet-leg pet-leg-d" x="21.5" y="18" width="2.2" height="6" rx="1" fill="#c2410c" />
      </g>
    </svg>
  )
}

function PenguinSvg() {
  return (
    <svg viewBox="0 0 32 24" width="100%" height="100%" className="pet-svg">
      <g className="pet-body">
        <ellipse cx="15" cy="14" rx="7.5" ry="6.5" fill="#1e293b" />
        <ellipse cx="15" cy="15" rx="4.5" ry="4.2" fill="#f8fafc" />
        <circle cx="21" cy="10" r="4.2" fill="#1e293b" />
        <circle cx="20.2" cy="9.5" r="0.75" fill="#f8fafc" />
        <circle cx="20.3" cy="9.5" r="0.4" fill="#111" />
        <ellipse cx="25" cy="11" rx="2.2" ry="1.1" fill="#f59e0b" />
        <ellipse cx="10" cy="14" rx="2.2" ry="3.2" fill="#334155" />
        <path className="pet-tail" d="M8 16 Q4 14 5 11" stroke="#0f172a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </g>
      <g className="pet-legs">
        <rect className="pet-leg pet-leg-a" x="12" y="18" width="2.4" height="6" rx="1" fill="#f59e0b" />
        <rect className="pet-leg pet-leg-b" x="17" y="18" width="2.4" height="6" rx="1" fill="#f59e0b" />
      </g>
    </svg>
  )
}
