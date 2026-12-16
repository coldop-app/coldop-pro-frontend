import { QueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { ApiError } from '@/lib/api/client.ts'

function statusOf(error: unknown): number | undefined {
  if (error instanceof ApiError) return error.status
  if (axios.isAxiosError(error)) return error.response?.status
  return undefined
}

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false

  const status = statusOf(error)
  if (status !== undefined && status >= 400 && status < 500) return false

  return true
}

export const settingsListStaleTime = 5 * 60_000

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: shouldRetry,
    },
  },
})
