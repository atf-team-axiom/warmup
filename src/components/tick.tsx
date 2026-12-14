import { motion } from 'motion/react'
import { useState } from 'react'
import { cn } from 'cn'

const SPARKS = ['#ffc531', '#ff8a75', '#6cc4ff', '#5fd6a4', '#a991ff', '#ffc531', '#ff8a75', '#6cc4ff']

/** The round checkbox: squashes on press, draws its tick and throws confetti when completed. */
export function Tick({
  done,
  label,
  onToggle,
}: {
  done: boolean
  label: string
  onToggle: () => void
}) {
  // Counts completions made here, so already-done items don't celebrate on page load.
  const [burst, setBurst] = useState(0)

  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      whileTap={{ scale: 0.8 }}
      onClick={() => {
        if (!done) setBurst((n) => n + 1)
        onToggle()
      }}
      className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full"
    >
      <span
        className={cn(
          'grid size-7 place-items-center rounded-full border-[2.5px] border-foreground transition-colors',
          done ? 'bg-done' : 'bg-card',
        )}
      >
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
          <motion.path
            d="M4 12.5l5.5 5.5L20 6.5"
            fill="none"
            stroke="white"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: done ? 1 : 0, opacity: done ? 1 : 0 }}
            transition={{ duration: 0.25 }}
          />
        </svg>
      </span>
      {burst > 0 && done && (
        <span key={burst} aria-hidden className="pointer-events-none absolute inset-0">
          {SPARKS.map((color, i) => {
            const angle = (i / SPARKS.length) * Math.PI * 2
            return (
              <motion.span
                key={i}
                className="absolute top-1/2 left-1/2 -mt-1 -ml-1 size-2 rounded-full"
                style={{ backgroundColor: color }}
                initial={{ x: 0, y: 0, scale: 1 }}
                animate={{ x: Math.cos(angle) * 28, y: Math.sin(angle) * 28, scale: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            )
          })}
        </span>
      )}
    </motion.button>
  )
}
