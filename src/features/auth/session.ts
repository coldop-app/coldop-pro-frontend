import { getSession } from '@/features/auth/api.ts'
import type { SessionUser } from '@/features/auth/types.ts'
import { ApiError } from '@/lib/api/client.ts'
import { useSessionStore } from '@/stores/session-store.ts'

type PersistApi = {
  hasHydrated: () => boolean
  onFinishHydration: (callback: () => void) => () => void
}

let loadedToken: string | null = null
let inflight: Promise<SessionUser | null> | null = null
let inflightToken: string | null = null

function whenHydrated(persist: PersistApi) {
  if (persist.hasHydrated()) return Promise.resolve()

  return new Promise<void>((resolve) => {
    const unsubscribe = persist.onFinishHydration(() => {
      unsubscribe()
      resolve()
    })

    if (persist.hasHydrated()) {
      unsubscribe()
      resolve()
    }
  })
}

async function readSession(token: string) {
  try {
    const result = await getSession()

    if (useSessionStore.getState().accessToken !== token) return null

    if (!result?.user) {
      loadedToken = null
      useSessionStore.getState().clearSession()
      return null
    }

    useSessionStore.getState().setUser(result.user)
    useSessionStore
      .getState()
      .setActiveOrganizationId(result.session.activeOrganizationId ?? null)
    loadedToken = token
    return result.user
  } catch (error) {
    if (useSessionStore.getState().accessToken !== token) return null

    if (error instanceof ApiError && error.status === 401) {
      loadedToken = null
      useSessionStore.getState().clearSession()
      return null
    }

    throw error
  }
}

export async function loadSession() {
  await whenHydrated(useSessionStore.persist)

  const token = useSessionStore.getState().accessToken
  if (!token) return null

  const user = useSessionStore.getState().user
  if (loadedToken === token && user) return user

  if (inflight && inflightToken === token) return inflight

  inflightToken = token
  inflight = readSession(token).finally(() => {
    inflight = null
    inflightToken = null
  })

  return inflight
}

/** Force a fresh get-session even if this token was already loaded. */
export async function refreshSession() {
  loadedToken = null
  return loadSession()
}

export function useOwnerDashboardSelected() {
  const companyRole = useSessionStore((state) => state.user?.companyRole)
  const activeOrganizationId = useSessionStore((state) => state.activeOrganizationId)

  return companyRole === 'owner' && activeOrganizationId === null
}
