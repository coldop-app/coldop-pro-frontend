import axios, { type AxiosError } from 'axios'
import { useSessionStore } from '@/stores/session-store.ts'

export class ApiError extends Error {
  readonly status: number | undefined
  readonly code: string | undefined

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

type ErrorFields = {
  message: string
  code?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function stringField(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function errorFieldsFrom(error: AxiosError): ErrorFields {
  const data = error.response?.data

  if (isRecord(data)) {
    const nested = data.error
    if (isRecord(nested)) {
      const message = stringField(nested, 'message')
      if (message) return { message, code: stringField(nested, 'code') }
    }

    const message = stringField(data, 'message')
    if (message) return { message, code: stringField(data, 'code') }
  }

  if (typeof data === 'string' && data.length > 0) return { message: data }

  return { message: error.message }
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

    const { message, code } = errorFieldsFrom(error)

    return Promise.reject(new ApiError(message, error.response?.status, code))
  },
)
