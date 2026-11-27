import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

type SessionState = {
  accessToken: string | null
  setAccessToken: (accessToken: string | null) => void
  clearSession: () => void
}

export const useSessionStore = create<SessionState>()(
  devtools(
    (set) => ({
      accessToken: null,
      setAccessToken: (accessToken) =>
        set({ accessToken }, undefined, 'session/setAccessToken'),
      clearSession: () =>
        set({ accessToken: null }, undefined, 'session/clearSession'),
    }),
    { name: 'session', enabled: import.meta.env.DEV },
  ),
)

export function isAuthenticated() {
  return useSessionStore.getState().accessToken !== null
}
