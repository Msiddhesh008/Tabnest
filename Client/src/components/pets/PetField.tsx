import { useEffect, useId, useState } from 'react'
import { CircleDot, Plus, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { PetActor, type StagePet } from '@/components/pets/PetActor'
import { projectPointToBorder, type PetPoint } from '@/hooks/usePetWalker'
import type { PetSize, PetType } from '@/types'

const MAX_PETS = 3

interface PetFieldProps {
  defaultType: PetType
  size: PetSize
}

function createPet(type: PetType): StagePet {
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
  }
}

/** Full-viewport pet overlay — no stage box. */
export function PetField({ defaultType, size }: PetFieldProps) {
  const labelId = useId()
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }))
  const [pets, setPets] = useState<StagePet[]>(() => [createPet(defaultType)])
  const [ball, setBall] = useState<PetPoint | null>(null)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (ball == null) return
    const t = window.setTimeout(() => setBall(null), 4200)
    return () => window.clearTimeout(t)
  }, [ball])

  const spawn = () => {
    setPets((prev) => {
      if (prev.length >= MAX_PETS) return prev
      return [...prev, createPet(defaultType)]
    })
  }

  const removePet = (id: string) => {
    setPets((prev) => (prev.length <= 1 ? prev : prev.filter((p) => p.id !== id)))
  }

  const clearExtras = () => {
    setPets((prev) => prev.slice(0, 1))
  }

  const throwBall = () => {
    const pad = 48
    const raw = {
      x: pad + Math.random() * Math.max(0, viewport.width - pad * 2),
      y: pad + Math.random() * Math.max(0, viewport.height - pad * 2 - 40),
    }
    // Land on the screen border so the pet can walk to it without cutting across
    setBall(projectPointToBorder(raw, viewport.width, viewport.height))
  }

  return (
    <div
      className="pet-field pointer-events-none fixed inset-0 z-30"
      role="region"
      aria-labelledby={labelId}
    >
      <span id={labelId} className="sr-only">
        Virtual pets
      </span>

      <div className="pet-field-controls pointer-events-auto absolute bottom-4 right-4 z-10 flex items-center gap-1 sm:bottom-6 sm:right-20">
        <button
          type="button"
          className="pet-field-btn"
          title="Spawn pet"
          aria-label="Spawn pet"
          disabled={pets.length >= MAX_PETS}
          onClick={spawn}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className="pet-field-btn"
          title="Throw ball"
          aria-label="Throw ball"
          onClick={throwBall}
        >
          <CircleDot className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className="pet-field-btn"
          title="Remove extra pets"
          aria-label="Remove extra pets"
          disabled={pets.length <= 1}
          onClick={clearExtras}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {pets.map((pet) => (
        <PetActor
          key={pet.id}
          pet={pet}
          size={size}
          viewportWidth={viewport.width}
          viewportHeight={viewport.height}
          ball={ball}
          reducedMotion={reducedMotion}
          onRemove={removePet}
        />
      ))}

      {ball != null ? (
        <motion.div
          className="pet-ball pointer-events-none absolute h-3.5 w-3.5 rounded-full"
          style={{ left: 0, top: 0 }}
          initial={{ x: ball.x, y: 0, opacity: 1 }}
          animate={{ x: ball.x, y: ball.y, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 14 }}
          aria-hidden
        />
      ) : null}
    </div>
  )
}
