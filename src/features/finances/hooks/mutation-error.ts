import { toast } from '@/components/ui/toast'
import { ApiError } from '@/lib/api/client'

export function toastMutationError(error: unknown, fallback: string) {
  const message =
    error instanceof ApiError && error.message ? error.message : fallback
  toast.add({ type: 'error', title: message })
}
