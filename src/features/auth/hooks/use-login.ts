import { useMutation } from '@tanstack/react-query'
import { signIn } from '@/features/auth/api.ts'
import { useSessionStore } from '@/stores/session-store.ts'

export function useLogin() {
  return useMutation({
    mutationFn: signIn,
    onSuccess: (result) => {
      useSessionStore.getState().setAccessToken(result.token)
    },
  })
}
