import { HistoryBackButton } from '@/components/layout/history-back-button'
import { PageContent } from '@/components/layout/page-content'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

const rows = [
  { name: 'w-28', email: 'w-40', phone: 'w-28', role: 'w-16', joined: 'w-24' },
  { name: 'w-36', email: 'w-44', phone: 'w-24', role: 'w-14', joined: 'w-20' },
  { name: 'w-24', email: 'w-36', phone: 'w-28', role: 'w-20', joined: 'w-24' },
  { name: 'w-32', email: 'w-48', phone: 'w-24', role: 'w-14', joined: 'w-20' },
  { name: 'w-40', email: 'w-32', phone: 'w-28', role: 'w-16', joined: 'w-24' },
] as const

function pulse(delayMs: number) {
  return { animationDelay: `${delayMs}ms` } as const
}

/** Members list / table skeleton — used inside the users page shell. */
export function UsersSettingsPageSkeleton() {
  return (
    <div
      className="flex flex-col gap-3"
      aria-busy="true"
      aria-label="Loading users"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Skeleton className="h-5 w-48 max-w-full" style={pulse(40)} />
        <Skeleton className="h-9 w-28 rounded-4xl" style={pulse(80)} />
      </div>

      <div className="bg-card overflow-hidden rounded-4xl shadow-md ring-1 ring-foreground/5 dark:ring-foreground/10">
        <Table className="min-w-[40rem]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>
                <Skeleton className="h-3 w-14" style={pulse(100)} />
              </TableHead>
              <TableHead>
                <Skeleton className="h-3 w-12" style={pulse(120)} />
              </TableHead>
              <TableHead>
                <Skeleton className="h-3 w-10" style={pulse(140)} />
              </TableHead>
              <TableHead>
                <Skeleton className="h-3 w-14" style={pulse(160)} />
              </TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow
                key={row.name}
                className="hover:bg-transparent"
                style={pulse(180 + index * 60)}
              >
                <TableCell>
                  <div className="flex min-w-0 items-center gap-3">
                    <Skeleton
                      className="size-8 shrink-0 rounded-full"
                      style={pulse(180 + index * 60)}
                    />
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <Skeleton
                        className={cn('h-4', row.name)}
                        style={pulse(200 + index * 60)}
                      />
                      <Skeleton
                        className={cn('h-3', row.email)}
                        style={pulse(220 + index * 60)}
                      />
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Skeleton
                    className={cn('h-4', row.phone)}
                    style={pulse(240 + index * 60)}
                  />
                </TableCell>
                <TableCell>
                  <Skeleton
                    className={cn('h-5 rounded-full', row.role)}
                    style={pulse(260 + index * 60)}
                  />
                </TableCell>
                <TableCell>
                  <Skeleton
                    className={cn('h-4', row.joined)}
                    style={pulse(280 + index * 60)}
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Skeleton
                    className="ml-auto size-8 rounded-xl"
                    style={pulse(300 + index * 60)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

/** Route pendingComponent — page chrome + layout-matched skeleton. */
export function UsersSettingsPending() {
  return (
    <PageContent>
      <HistoryBackButton fallbackTo="/settings" />
      <UsersSettingsPageSkeleton />
    </PageContent>
  )
}
