import { format, isValid, parseISO } from 'date-fns'
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { ColdStorageMember } from '@/features/settings/types'

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const letters =
    parts.length === 1
      ? parts[0]!.slice(0, 2)
      : `${parts[0]![0]}${parts[parts.length - 1]![0]}`
  return letters.toUpperCase()
}

function roleLabel(role: string) {
  if (!role) return 'Member'
  return role.charAt(0).toUpperCase() + role.slice(1)
}

function roleBadgeVariant(role: string) {
  if (role === 'owner') return 'default' as const
  if (role === 'admin') return 'secondary' as const
  return 'outline' as const
}

function phoneLabel(phoneNumber: string) {
  const digits = phoneNumber.replace(/\D/g, '')
  if (digits.startsWith('91') && digits.length === 12) {
    const local = digits.slice(2)
    return `+91 ${local.slice(0, 5)} ${local.slice(5)}`
  }
  return phoneNumber
}

function joinedLabel(createdAt: string) {
  const date = parseISO(createdAt)
  if (!isValid(date)) return '—'
  return format(date, 'd MMM yyyy')
}

function MemberIdentity({
  member,
  isCurrentUser,
}: {
  member: ColdStorageMember
  isCurrentUser: boolean
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar>
        <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
          {initials(member.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate font-medium">{member.name}</p>
          {isCurrentUser ? <Badge variant="secondary">You</Badge> : null}
          {member.banned ? <Badge variant="secondary">Banned</Badge> : null}
        </div>
        <p className="text-muted-foreground truncate text-xs">{member.email}</p>
      </div>
    </div>
  )
}

function MemberActions({
  member,
  isCurrentUser,
  onEdit,
  onRemove,
}: {
  member: ColdStorageMember
  isCurrentUser: boolean
  onEdit: (member: ColdStorageMember) => void
  onRemove: (member: ColdStorageMember) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${member.name}`}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEdit(member)}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          disabled={isCurrentUser}
          onClick={() => onRemove(member)}
        >
          <Trash2Icon />
          Remove
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type MembersListProps = {
  members: ColdStorageMember[]
  currentUserId: string | null
  canManage: boolean
  onEdit: (member: ColdStorageMember) => void
  onRemove: (member: ColdStorageMember) => void
}

export function MembersList({
  members,
  currentUserId,
  canManage,
  onEdit,
  onRemove,
}: MembersListProps) {
  return (
    <div className="bg-card overflow-x-auto rounded-4xl shadow-md ring-1 ring-foreground/5 dark:ring-foreground/10">
      <Table className="min-w-[40rem]">
        <TableHeader>
          <TableRow>
            <TableHead>Person</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Joined</TableHead>
            {canManage ? (
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => {
            const isCurrentUser = member.userId === currentUserId

            return (
              <TableRow key={member.id}>
                <TableCell>
                  <MemberIdentity
                    member={member}
                    isCurrentUser={isCurrentUser}
                  />
                </TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">
                  {phoneLabel(member.phoneNumber)}
                </TableCell>
                <TableCell>
                  <Badge variant={roleBadgeVariant(member.role)}>
                    {roleLabel(member.role)}
                  </Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {joinedLabel(member.createdAt)}
                </TableCell>
                {canManage ? (
                  <TableCell className="text-right">
                    <MemberActions
                      member={member}
                      isCurrentUser={isCurrentUser}
                      onEdit={onEdit}
                      onRemove={onRemove}
                    />
                  </TableCell>
                ) : null}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
