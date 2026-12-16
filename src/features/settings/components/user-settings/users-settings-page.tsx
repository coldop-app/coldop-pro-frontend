import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon, PlusIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageContent } from '@/components/layout/page-content'
import {
  filterAndSortOptions,
  SearchableOptionCombobox,
  type ComboboxOption,
} from '@/components/searchable-option-combobox'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { toast } from '@/components/ui/toast'
import { useFacilityOptions } from '@/features/owner/hooks/use-facility-options.ts'
import { switchWorkspace } from '@/features/owner/switch-workspace.ts'
import { OWNER_WORKSPACE_ID } from '@/features/owner/workspace.ts'
import { MemberFormDialog } from '@/features/settings/components/user-settings/member-form-dialog'
import { MembersList } from '@/features/settings/components/user-settings/members-list'
import { RemoveMemberDialog } from '@/features/settings/components/user-settings/remove-member-dialog'
import { UsersSettingsPageSkeleton } from '@/features/settings/components/user-settings/users-settings-page-skeleton'
import { useFacilityMembers } from '@/features/settings/hooks/use-facility-members'
import {
  isOwnerRole,
  type ColdStorageMember,
} from '@/features/settings/types'
import { ApiError } from '@/lib/api/client'
import { useSessionStore } from '@/stores/session-store'

function peopleLabel(count: number) {
  return count === 1 ? '1 person' : `${count} people`
}

export function UsersSettingsPage() {
  const currentUserId = useSessionStore((state) => state.user?.id ?? null)
  const isCompanyOwner =
    useSessionStore((state) => state.user?.companyRole) === 'owner'
  const activeOrganizationId = useSessionStore(
    (state) => state.activeOrganizationId,
  )
  const { options, statusMessage: listStatus } = useFacilityOptions()
  const storages = options.filter((option) => option.id !== OWNER_WORKSPACE_ID)
  const coldStorageId = activeOrganizationId
  const storageName =
    storages.find((storage) => storage.id === coldStorageId)?.name ??
    'Cold storage'
  const membersQuery = useFacilityMembers(coldStorageId)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<ColdStorageMember | null>(null)
  const [removing, setRemoving] = useState<ColdStorageMember | null>(null)
  const [storageSearch, setStorageSearch] = useState('')
  const [storageOpen, setStorageOpen] = useState(false)
  const [switching, setSwitching] = useState(false)

  const members = membersQuery.data ?? []
  const canManage = members.some(
    (member) =>
      member.userId === currentUserId && isOwnerRole(member.role),
  )
  const storageOptions = useMemo<ComboboxOption[]>(
    () =>
      storages.map((storage) => ({
        id: storage.id,
        label: storage.name,
      })),
    [storages],
  )
  const sortedStorageOptions = useMemo(
    () => filterAndSortOptions(storageSearch, storageOptions),
    [storageSearch, storageOptions],
  )

  function closeForm(open: boolean) {
    if (open) return
    setCreating(false)
    setEditing(null)
  }

  async function selectStorage(id: string) {
    setSwitching(true)
    try {
      await switchWorkspace(id)
    } catch (error) {
      toast.add({
        type: 'error',
        title:
          error instanceof Error
            ? error.message
            : 'Could not switch cold storage',
        priority: 'high',
      })
    } finally {
      setSwitching(false)
    }
  }

  if (coldStorageId && membersQuery.isPending) {
    return (
      <PageContent>
        <UsersSettingsPageSkeleton />
      </PageContent>
    )
  }

  if (isCompanyOwner && !coldStorageId && listStatus === 'Loading cold storages') {
    return (
      <PageContent>
        <UsersSettingsPageSkeleton />
      </PageContent>
    )
  }

  return (
    <PageContent>
      <Button
        nativeButton={false}
        variant="ghost"
        size="sm"
        className="text-muted-foreground w-fit gap-1.5 px-0 hover:bg-transparent"
        render={<Link to="/settings" />}
      >
        <ArrowLeftIcon className="size-4" />
        Settings
      </Button>

      {coldStorageId ? (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-muted-foreground min-w-0 text-sm">
            {storageName}
            {membersQuery.data ? ` · ${peopleLabel(members.length)}` : null}
          </p>
          {canManage ? (
            <Button onClick={() => setCreating(true)}>
              <PlusIcon />
              Add user
            </Button>
          ) : null}
        </div>
      ) : null}

      {coldStorageId ? (
        membersQuery.isError ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-destructive text-sm" role="alert">
              {membersQuery.error instanceof ApiError &&
              membersQuery.error.message
                ? membersQuery.error.message
                : 'Could not load users.'}
            </p>
            <Button
              variant="outline"
              onClick={() => void membersQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : members.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No people yet</CardTitle>
              <CardDescription>
                Nobody can access {storageName} yet.
              </CardDescription>
            </CardHeader>
            {canManage ? (
              <CardContent>
                <Button onClick={() => setCreating(true)}>
                  <PlusIcon />
                  Add user
                </Button>
              </CardContent>
            ) : null}
          </Card>
        ) : (
          <MembersList
            members={members}
            currentUserId={currentUserId}
            canManage={canManage}
            onEdit={setEditing}
            onRemove={setRemoving}
          />
        )
      ) : isCompanyOwner && listStatus && storages.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {listStatus === 'No cold storages'
                ? 'No cold storages'
                : 'Could not load cold storages'}
            </CardTitle>
            {listStatus === 'No cold storages' ? null : (
              <CardDescription>{listStatus}</CardDescription>
            )}
          </CardHeader>
        </Card>
      ) : isCompanyOwner ? (
        <Card>
          <CardHeader>
            <CardTitle>Select a cold storage</CardTitle>
            <CardDescription>
              Choose a cold storage to manage the people who can access it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="w-full sm:max-w-xs">
              <SearchableOptionCombobox
                id="cold-storage-picker"
                name="coldStorage"
                value=""
                onValueChange={(value) => {
                  if (value && !switching) void selectStorage(value)
                }}
                onBlur={() => undefined}
                isInvalid={false}
                placeholder="Cold storage"
                popupSearchPlaceholder="Search cold storages"
                emptyMessage="No cold storages found."
                options={storageOptions}
                sortedOptions={sortedStorageOptions}
                search={storageSearch}
                setSearch={setStorageSearch}
                open={storageOpen}
                setOpen={setStorageOpen}
                disabled={switching}
              />
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No active cold storage</CardTitle>
            <CardDescription>
              Sign out and sign in again, or ask an owner to assign you to a cold
              storage.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {coldStorageId ? (
        <MemberFormDialog
          key={editing?.userId ?? (creating ? 'create' : 'closed')}
          organizationId={coldStorageId}
          member={editing}
          open={creating || editing !== null}
          onOpenChange={closeForm}
        />
      ) : null}

      {coldStorageId ? (
        <RemoveMemberDialog
          organizationId={coldStorageId}
          member={removing}
          open={removing !== null}
          onOpenChange={(open) => {
            if (!open) setRemoving(null)
          }}
        />
      ) : null}
    </PageContent>
  )
}
