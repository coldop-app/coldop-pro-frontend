import { useMutation } from '@tanstack/react-query'
import { signIn } from '@/features/auth/api.ts'
import { loadSession, refreshSession } from '@/features/auth/session.ts'
import type { SignInInput } from '@/features/auth/types.ts'
import { setActiveFacility } from '@/features/owner/api.ts'
import { ApiError } from '@/lib/api/client.ts'
import { useSessionStore } from '@/stores/session-store.ts'

export function useLogin() {
  return useMutation({
    mutationFn: async (input: SignInInput) => {
      const result = await signIn(input)
      useSessionStore.getState().setAccessToken(result.token)

      const user = await loadSession()
      if (!user) {
        throw new ApiError('Your session has ended. Sign in again.')
      }

      if (user.companyRole === 'owner') {
        await setActiveFacility(null)
        await refreshSession()
      }

      return user
    },
  })
}
