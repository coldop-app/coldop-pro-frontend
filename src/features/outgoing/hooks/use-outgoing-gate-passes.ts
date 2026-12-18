export const outgoingGatePassesQueryKey = ['outgoing', 'gate-passes'] as const

export function outgoingGatePassesOrgQueryKey(organizationId: string) {
  return [...outgoingGatePassesQueryKey, organizationId] as const
}
