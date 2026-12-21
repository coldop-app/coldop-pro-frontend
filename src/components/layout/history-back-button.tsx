import { ArrowLeftIcon } from 'lucide-react'
import { useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { motion, MotionConfig } from 'motion/react'
import { Button } from '@/components/ui/button'
import { pressScaleCompact, tapSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'

type HistoryBackButtonProps = {
  /** Used when there is no in-app history entry to return to. */
  fallbackTo?:
    | '/dashboard'
    | '/daybook'
    | '/settings'
    | '/people'
    | '/shed'
    | '/trading/ledgers'
  /**
   * Always navigate to `fallbackTo` instead of `history.back()`.
   * Use when the logical parent is fixed (e.g. farmer profile → people)
   * and browser history may include sibling detail routes.
   */
  alwaysFallback?: boolean
  className?: string
}

export function HistoryBackButton({
  fallbackTo = "/dashboard",
  alwaysFallback = false,
  className,
}: HistoryBackButtonProps) {
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()

  function handleBack() {
    if (!alwaysFallback && canGoBack) {
      router.history.back()
      return
    }
    void navigate({ to: fallbackTo })
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        data-motion-press=""
        className="w-fit select-none"
        whileTap={{ scale: pressScaleCompact }}
        transition={tapSpring}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleBack}
          className={cn(
            "text-muted-foreground hover:text-foreground h-8 w-fit shrink-0 gap-1 rounded-full px-2.5 shadow-none",
            className,
          )}
          aria-label="Go back"
        >
          <ArrowLeftIcon className="size-3.5" data-icon="inline-start" />
          Back
        </Button>
      </motion.div>
    </MotionConfig>
  )
}
