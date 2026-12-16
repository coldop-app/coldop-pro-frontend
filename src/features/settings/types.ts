export const facilityRoles = ['owner', 'admin', 'operator', 'viewer'] as const

export type FacilityRole = (typeof facilityRoles)[number]

/** Roles an owner can assign when creating/editing staff. */
export const assignableFacilityRoles = ['admin', 'operator', 'viewer'] as const

export type AssignableFacilityRole = (typeof assignableFacilityRoles)[number]

export const assignableFacilityRoleOptions: {
  value: AssignableFacilityRole
  label: string
}[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'operator', label: 'Operator' },
  { value: 'viewer', label: 'Viewer' },
]

export type ColdStorageMember = {
  id: string
  userId: string
  role: string
  createdAt: string
  name: string
  email: string
  phoneNumber: string
  banned: boolean | null
}

export type CreateMemberInput = {
  name: string
  email: string
  phoneNumber: string
  password: string
  role: string
}

export type UpdateMemberInput = {
  name?: string
  email?: string
  phoneNumber?: string
  role?: string
}

export function isOwnerRole(role: string) {
  return role.split(',').some((part) => part.trim() === 'owner')
}

export function isAssignableFacilityRole(
  role: string,
): role is AssignableFacilityRole {
  return assignableFacilityRoles.some((known) => known === role)
}
