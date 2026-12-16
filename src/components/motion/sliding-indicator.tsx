import { motion } from 'motion/react'
import { indicatorSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'

type SlidingIndicatorProps = {
  layoutId: string
  className?: string
}

/** Shared-layout active pill — reuse for sidebar, tabs, and filter chips. */
export function SlidingIndicator({ layoutId, className }: SlidingIndicatorProps) {
  return (
    <motion.span
      layoutId={layoutId}
      className={cn('pointer-events-none absolute inset-0 z-[1] rounded-xl', className)}
      transition={indicatorSpring}
    />
  )
}
