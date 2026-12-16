import { useQueryClient } from '@tanstack/react-query'
import { LoaderCircleIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import {
  membersQueryKey,
  useDeleteFacilityMember,
} from '@/features/settings/hooks/use-facility-members'
import {
  isMemberNotFound,
  memberErrorMessage,
} from '@/features/settings/member-errors'
import type { ColdStorageMember } from '@/features/settings/types'

type RemoveMemberDialogProps = {
  organizationId: string
  member: ColdStorageMember | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function RemoveMemberDialog({
  organizationId,
  member,
  open,
  onOpenChange,
}: RemoveMemberDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const removeMember = useDeleteFacilityMember(organizationId)

  async function confirm() {
    if (!member) return
    setServerError(null)

    try {
      await removeMember.mutateAsync(member.userId)
      toast.add({ type: 'success', title: 'User removed' })
      onOpenChange(false)
    } catch (error) {
      const message = memberErrorMessage(error, 'Could not remove this user.')
      if (isMemberNotFound(error)) {
        void queryClient.invalidateQueries({
          queryKey: membersQueryKey(organizationId),
        })
        toast.add({ type: 'error', title: message })
        onOpenChange(false)
        return
      }
      setServerError(message)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (removeMember.isPending) return
        if (!next) setServerError(null)
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {member?.name ?? 'this user'}?</DialogTitle>
          <DialogDescription>
            Their account is permanently deleted from the company, including
            every cold storage they belong to.
          </DialogDescription>
        </DialogHeader>

        {serverError ? (
          <p className="text-destructive text-sm" role="alert">
            {serverError}
          </p>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={removeMember.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={removeMember.isPending || !member}
            onClick={() => void confirm()}
          >
            {removeMember.isPending ? (
              <LoaderCircleIcon className="animate-spin" />
            ) : null}
            {removeMember.isPending ? 'Removing…' : 'Remove user'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
