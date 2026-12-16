import { ApiError } from '@/lib/api/client.ts'

const memberErrorCopy: Record<string, string> = {
  already_in_company: 'This person already belongs to your company.',
  user_in_other_company: 'This person belongs to another company.',
  email_taken: 'That email is already in use.',
  phone_taken: 'That phone number is already in use.',
  cannot_remove_self: 'You cannot remove yourself.',
  last_owner: 'The last owner of the company cannot be removed.',
  not_found: 'This person is no longer a member of this cold storage.',
  forbidden: 'Only an owner can change people at this cold storage.',
}

export function memberErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.code && memberErrorCopy[error.code]) return memberErrorCopy[error.code]
    if (error.message) return error.message
  }

  return fallback
}

export function isMemberNotFound(error: unknown) {
  return error instanceof ApiError && error.code === 'not_found'
}
