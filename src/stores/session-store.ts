import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { SessionUser } from '@/features/auth/types.ts'

type SessionState = {
  accessToken: string | null
  user: SessionUser | null
  activeOrganizationId: string | null
  setAccessToken: (accessToken: string | null) => void
  setUser: (user: SessionUser | null) => void
  setActiveOrganizationId: (activeOrganizationId: string | null) => void
  clearSession: () => void
}

export const useSessionStore = create<SessionState>()(
  devtools(
    persist(
      (set) => ({
        accessToken: null,
        user: null,
        activeOrganizationId: null,
        setAccessToken: (accessToken) =>
          set({ accessToken }, undefined, 'session/setAccessToken'),
        setUser: (user) => set({ user }, undefined, 'session/setUser'),
        setActiveOrganizationId: (activeOrganizationId) =>
          set({ activeOrganizationId }, undefined, 'session/setActiveOrganizationId'),
        clearSession: () =>
          set(
            { accessToken: null, user: null, activeOrganizationId: null },
            undefined,
            'session/clearSession',
          ),
      }),
      {
        name: 'session',
        partialize: (state) => ({ accessToken: state.accessToken }),
      },
    ),
    { name: 'session', enabled: import.meta.env.DEV },
  ),
)

export function isAuthenticated() {
  return useSessionStore.getState().accessToken !== null
}

export function isCompanyOwner() {
  return useSessionStore.getState().user?.companyRole === 'owner'
}

export function isOwnerDashboardMode() {
  const { user, activeOrganizationId } = useSessionStore.getState()
  return user?.companyRole === 'owner' && activeOrganizationId === null
}
