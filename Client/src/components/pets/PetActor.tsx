import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { PetSprite } from '@/components/pets/PetSprite'
import { usePetWalker, type PetPoint } from '@/hooks/usePetWalker'
import type { PetSize, PetType } from '@/types'
import { cn } from '@/utils/cn'

export interface StagePet {
  id: string
  type: PetType
}

interface PetActorProps {
  pet: StagePet
  size: PetSize
  viewportWidth: number
  viewportHeight: number
  ball: PetPoint | null
  reducedMotion: boolean
  onRemove: (id: string) => void
}

const SIZE_PX: Record<PetSize, number> = {
  small: 36,
  medium: 48,
}

/** Full-screen pet that walks along the viewport border. */
export function PetActor({
  pet,
  size,
  viewportWidth,
  viewportHeight,
  ball,
  reducedMotion,
  onRemove,
}: PetActorProps) {
  const [reactNonce, setReactNonce] = useState(0)
  const [showHeart, setShowHeart] = useState(false)
  const petWidth = SIZE_PX[size]
  const petHeight = petWidth * 0.75
  const { x, y, rotate, facingLeft, state, moveDuration } = usePetWalker({
    viewportWidth,
    viewportHeight,
    petWidth,
    petHeight,
    ball,
    reducedMotion,
    reactNonce,
  })

  const walking = state === 'walk' || state === 'chase'
  const reacting = state === 'react'

  const onClick = () => {
    setReactNonce((n) => n + 1)
    setShowHeart(true)
    window.setTimeout(() => setShowHeart(false), 700)
  }

  return (
    <motion.button
      type="button"
      className={cn('pet-actor pointer-events-auto absolute border-0 bg-transparent p-0 outline-none')}
      style={{
        width: petWidth,
        height: petHeight,
        left: 0,
        top: 0,
        transformOrigin: '50% 100%',
      }}
      aria-label={`${pet.type} pet`}
      title="Pet me · right-click to remove"
      animate={{ x, y, rotate }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : {
              x: { duration: moveDuration, ease: 'linear' },
              y: { duration: moveDuration, ease: 'linear' },
              rotate: { duration: Math.min(0.35, moveDuration), ease: 'easeInOut' },
            }
      }
      onClick={onClick}
      onContextMenu={(e) => {
        e.preventDefault()
        onRemove(pet.id)
      }}
    >
      <PetSprite
        type={pet.type}
        size={size}
        walking={walking && !reducedMotion}
        facingLeft={facingLeft}
        reacting={reacting}
      />
      <AnimatePresence>
        {showHeart ? (
          <motion.span
            key="heart"
            className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-bold text-rose-400"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: -8 }}
            exit={{ opacity: 0 }}
          >
            ♥
          </motion.span>
        ) : null}
      </AnimatePresence>
    </motion.button>
  )
}
