import { api } from '@/lib/api/client.ts'
import type {
  GetSessionResult,
  RequestPasswordResetInput,
  RequestPasswordResetResult,
  SignInInput,
  SignInResult,
} from '@/features/auth/types.ts'

export async function signIn(input: SignInInput): Promise<SignInResult> {
  const { data } = await api.post<SignInResult>(
    '/api/auth/sign-in/phone-number',
    input,
  )
  return data
}

export async function getSession(): Promise<GetSessionResult> {
  const { data } = await api.get<GetSessionResult>('/api/auth/get-session')
  return data
}

export async function requestPasswordReset(
  input: RequestPasswordResetInput,
): Promise<RequestPasswordResetResult> {
  const { data } = await api.post<RequestPasswordResetResult>(
    '/api/v1/auth/forgot-password',
    input,
  )
  return data
}
