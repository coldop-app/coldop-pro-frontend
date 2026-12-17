import { XIcon } from 'lucide-react'
import { motion } from 'motion/react'

import { pressScaleCompact, tapSpring } from '@/lib/motion'

export function ActiveFilterChip({
  label,
  onRemove,
}: {
  label: string
  onRemove: () => void
}) {
  return (
    <motion.button
      layout
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter: ${label}`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileTap={{ scale: pressScaleCompact }}
      transition={tapSpring}
      className="bg-primary/10 text-primary flex h-8 shrink-0 items-center gap-1 rounded-full pr-2 pl-3 text-xs font-medium select-none"
    >
      {label}
      <XIcon className="size-3.5" />
    </motion.button>
  )
}
