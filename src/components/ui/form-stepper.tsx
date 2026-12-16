import { CheckIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type FormStepperStep = {
  id: string
  label: string
}

type FormStepperProps = {
  steps: readonly FormStepperStep[]
  currentIndex: number
  furthestIndex: number
  onStepSelect?: (index: number) => void
  className?: string
}

export function FormStepper({
  steps,
  currentIndex,
  furthestIndex,
  onStepSelect,
  className,
}: FormStepperProps) {
  const progress = ((currentIndex + 1) / steps.length) * 100

  return (
    <div className={cn('space-y-3', className)}>
      <div className="bg-muted h-1.5 overflow-hidden rounded-full md:hidden">
        <div
          className="bg-primary h-full rounded-full transition-[width] duration-300 ease-out"
          style={{ width: `${progress}%` }}
          role="progressbar"
          aria-valuenow={currentIndex + 1}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-label={`Step ${currentIndex + 1} of ${steps.length}`}
        />
      </div>

      <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase md:hidden">
        Step {currentIndex + 1} of {steps.length}
      </p>

      <ol className="hidden items-center gap-1 md:flex">
        {steps.map((step, index) => {
          const isCurrent = index === currentIndex
          const isComplete = index < currentIndex
          const isReachable = index <= furthestIndex
          const canSelect = Boolean(onStepSelect) && isReachable && !isCurrent

          return (
            <li key={step.id} className="flex min-w-0 flex-1 items-center gap-1">
              <button
                type="button"
                disabled={!canSelect}
                onClick={() => onStepSelect?.(index)}
                className={cn(
                  'flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors',
                  canSelect && 'hover:bg-muted/60 cursor-pointer',
                  !canSelect && 'cursor-default',
                  isCurrent && 'bg-primary/5',
                )}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors',
                    isComplete && 'bg-primary text-primary-foreground',
                    isCurrent && 'bg-primary text-primary-foreground ring-primary/25 ring-4',
                    !isComplete &&
                      !isCurrent &&
                      isReachable &&
                      'bg-muted text-foreground',
                    !isReachable && 'bg-muted/60 text-muted-foreground',
                  )}
                >
                  {isComplete ? <CheckIcon className="size-3.5" aria-hidden /> : index + 1}
                </span>
                <span className="min-w-0">
                  <span
                    className={cn(
                      'block truncate text-sm font-medium',
                      isCurrent ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {step.label}
                  </span>
                </span>
              </button>
              {index < steps.length - 1 ? (
                <span
                  className={cn(
                    'bg-border mx-0.5 hidden h-px w-4 shrink-0 sm:block lg:w-8',
                    index < currentIndex && 'bg-primary/40',
                  )}
                  aria-hidden
                />
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
