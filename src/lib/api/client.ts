import axios, { type AxiosError } from 'axios'
import { useSessionStore } from '@/stores/session-store.ts'

export class ApiError extends Error {
  readonly status: number | undefined

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function messageFrom(error: AxiosError): string {
  const data = error.response?.data

  if (
    typeof data === 'object' &&
    data !== null &&
    'message' in data &&
    typeof data.message === 'string'
  ) {
    return data.message
  }

  if (typeof data === 'string' && data.length > 0) return data

  return error.message
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15_000,
  headers: {
    Accept: 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = useSessionStore.getState().accessToken

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error)

    if (error.response?.status === 401) {
      useSessionStore.getState().clearSession()
    }

    return Promise.reject(
      new ApiError(messageFrom(error), error.response?.status),
    )
  },
)
