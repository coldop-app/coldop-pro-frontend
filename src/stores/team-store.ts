import { create } from 'zustand'

export const teams = [
  { id: 'north', name: 'North Cold Store', plan: 'Operations', mark: 'N' },
  { id: 'riverside', name: 'Riverside Facility', plan: 'Operations', mark: 'R' },
  { id: 'metro', name: 'Metro Warehouse', plan: 'View only', mark: 'M' },
]

export type Team = (typeof teams)[number]

type TeamState = {
  activeTeamId: Team['id']
  setActiveTeamId: (id: Team['id']) => void
}

export const useTeamStore = create<TeamState>()((set) => ({
  activeTeamId: teams[0].id,
  setActiveTeamId: (activeTeamId) => set({ activeTeamId }),
}))

export function useActiveTeam() {
  const activeTeamId = useTeamStore((state) => state.activeTeamId)
  return teams.find((team) => team.id === activeTeamId) ?? teams[0]
}
