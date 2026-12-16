import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Shared page shell — keep padding/gap aligned across authenticated screens. */
export function PageContent({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      className={cn('flex min-h-0 flex-1 flex-col gap-3 p-4', className)}
      {...props}
    />
  )
}
