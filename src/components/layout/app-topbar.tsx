import { Link, useMatch, useNavigate, useRouterState } from '@tanstack/react-router'
import { Check, LogOut, Moon, Sun } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { Fragment, useState, useSyncExternalStore, type ReactNode } from 'react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useFarmer } from '@/features/people/hooks/use-farmer'
import { useTradingLedgers } from '@/features/trading/hooks.ts'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarTrigger } from '@/components/ui/sidebar'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { toast } from '@/components/ui/toast'
import { useFacilityOptions } from '@/features/owner/hooks/use-facility-options.ts'
import { switchWorkspace } from '@/features/owner/switch-workspace.ts'
import type { WorkspaceOption } from '@/features/owner/types.ts'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

const tapSpring = { type: 'spring' as const, stiffness: 500, damping: 34, mass: 0.4 }

const THEME_STORAGE_KEY = 'theme'

type ThemeMode = 'light' | 'dark'

const THEME_COLOR: Record<ThemeMode, string> = {
  light: '#ffffff',
  dark: '#09090b',
}
type RegisteredPath =
  | '/daybook'
  | '/shed'
  | '/people'
  | '/analytics'
  | '/finances'
  | '/settings'
  | '/dashboard'

type BreadcrumbCrumb = {
  label: string
  to?: RegisteredPath
}

const registeredPaths = new Set<string>([
  '/daybook',
  '/shed',
  '/people',
  '/analytics',
  '/finances',
  '/settings',
  '/dashboard',
])

function readStoredTheme(): ThemeMode | null {
  const stored = localStorage.getItem(THEME_STORAGE_KEY)
  return stored === 'dark' || stored === 'light' ? stored : null
}

function syncThemeColor(mode: ThemeMode) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[mode])
}

function applyTheme(mode: ThemeMode) {
  document.documentElement.classList.toggle('dark', mode === 'dark')
  localStorage.setItem(THEME_STORAGE_KEY, mode)
  syncThemeColor(mode)
}

if (typeof window !== 'undefined') {
  const stored = readStoredTheme()
  if (stored) {
    document.documentElement.classList.toggle('dark', stored === 'dark')
    syncThemeColor(stored)
  }
}

function readTheme(): ThemeMode {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function subscribeTheme(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })
  return () => observer.disconnect()
}

function useThemeMode() {
  return useSyncExternalStore(subscribeTheme, readTheme, () => 'light' as const)
}

function linkablePath(path: string | undefined): RegisteredPath | undefined {
  if (path && registeredPaths.has(path)) {
    return path as RegisteredPath
  }

  return undefined
}

function crumbs(...items: { label: string; path?: string }[]): BreadcrumbCrumb[] {
  return items.map((item, index) => {
    const isLast = index === items.length - 1
    const to = isLast ? undefined : linkablePath(item.path)
    return to ? { label: item.label, to } : { label: item.label }
  })
}

function getBreadcrumbs(pathname: string): BreadcrumbCrumb[] {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname

  if (path === '/dashboard') {
    return crumbs({ label: 'Owner dashboard', path: '/dashboard' })
  }

  if (path === '/daybook') {
    return crumbs({ label: 'Daybook', path: '/daybook' })
  }

  if (path === '/shed') {
    return crumbs({ label: 'Shed', path: '/shed' })
  }

  if (path === '/shed/new') {
    return crumbs({ label: 'Shed', path: '/shed' }, { label: 'Storage to Shed' })
  }

  if (path === '/shed/direct-new') {
    return crumbs({ label: 'Shed', path: '/shed' }, { label: 'Direct Entry' })
  }

  if (path === '/shed/receiving-new') {
    return crumbs({ label: 'Shed', path: '/shed' }, { label: 'Receiving' })
  }

  if (path === '/shed/trading-dispatch-new') {
    return crumbs({ label: 'Shed', path: '/shed' }, { label: 'Trading dispatch' })
  }

  if (path === '/trading/ledgers') {
    return crumbs({ label: 'Owner dashboard', path: '/dashboard' }, { label: 'Trading ledgers' })
  }

  if (path.startsWith('/trading/ledgers/')) {
    return crumbs(
      { label: 'Owner dashboard', path: '/dashboard' },
      { label: 'Trading ledgers' },
      { label: 'Party' },
    )
  }

  if (path === '/trading/purchases') {
    return crumbs({ label: 'Owner dashboard', path: '/dashboard' }, { label: 'Purchases' })
  }

  if (path === '/trading/sales') {
    return crumbs({ label: 'Owner dashboard', path: '/dashboard' }, { label: 'Sales' })
  }

  if (path === '/trading/linking') {
    return crumbs({ label: 'Owner dashboard', path: '/dashboard' }, { label: 'Linking' })
  }

  if (path === '/trading/books' || path.startsWith('/trading/books/')) {
    if (path.startsWith('/trading/books/ledgers/')) {
      return crumbs(
        { label: 'Finances', path: '/trading/books' },
        { label: 'Ledger statement' },
      )
    }
    return crumbs({ label: 'Owner dashboard', path: '/dashboard' }, { label: 'Finances' })
  }

  if (path === '/shed/direct-edit') {
    return crumbs({ label: 'Shed', path: '/shed' }, { label: 'Edit direct entry' })
  }

  if (path === '/shed/grading-new') {
    return crumbs({ label: 'Shed', path: '/shed' }, { label: 'Grading' })
  }

  if (path === '/shed/dispatch-new') {
    return crumbs({ label: 'Shed', path: '/shed' }, { label: 'Dispatch' })
  }

  if (path === '/shed/edit') {
    return crumbs({ label: 'Shed', path: '/shed' }, { label: 'Edit shed form' })
  }

  if (path === '/shed/edit-history') {
    return crumbs({ label: 'Shed', path: '/shed' }, { label: 'Shed edit history' })
  }

  if (path === '/incoming/new') {
    return crumbs(
      { label: 'Daybook', path: '/daybook' },
      { label: 'Create incoming form' },
    )
  }

  if (path === '/outgoing/new') {
    return crumbs(
      { label: 'Daybook', path: '/daybook' },
      { label: 'Create outgoing form' },
    )
  }

  if (path === '/outgoing/edit') {
    return crumbs(
      { label: 'Daybook', path: '/daybook' },
      { label: 'Edit outgoing form' },
    )
  }

  if (path === '/outgoing/edit-history') {
    return crumbs(
      { label: 'Daybook', path: '/daybook' },
      { label: 'Outgoing edit history' },
    )
  }

  if (path === '/transfer/new') {
    return crumbs(
      { label: 'Daybook', path: '/daybook' },
      { label: 'Create transfer form' },
    )
  }

  if (path === '/incoming/edit') {
    return crumbs(
      { label: 'Daybook', path: '/daybook' },
      { label: 'Edit incoming form' },
    )
  }

  if (path === '/incoming/edit-history') {
    return crumbs(
      { label: 'Daybook', path: '/daybook' },
      { label: 'Incoming edit history' },
    )
  }

  if (path === '/people') {
    return crumbs({ label: 'People', path: '/people' })
  }

  if (path.startsWith('/people/')) {
    return crumbs(
      { label: 'People', path: '/people' },
      { label: 'Farmer profile' },
    )
  }

  if (path === '/analytics') {
    return crumbs({ label: 'Analytics', path: '/analytics' })
  }

  if (path === '/finances' || path.startsWith('/finances/')) {
    if (path.startsWith('/finances/ledgers/')) {
      return crumbs(
        { label: 'Finances', path: '/finances' },
        { label: 'Ledger statement' },
      )
    }
    return crumbs({ label: 'Finances', path: '/finances' })
  }

  if (path === '/reports/incoming') {
    return crumbs({ label: 'Reports', path: '/reports' }, { label: 'Incoming Report' })
  }

  if (path === '/reports/outgoing') {
    return crumbs({ label: 'Reports', path: '/reports' }, { label: 'Outgoing Report' })
  }

  if (path === '/reports/transfer-stock') {
    return crumbs({ label: 'Reports', path: '/reports' }, { label: 'Transfer Stock Reports' })
  }

  if (path === '/reports/shed-storage-to-shed') {
    return crumbs({ label: 'Reports', path: '/reports' }, { label: 'Storage to Shed Report' })
  }

  if (path === '/reports/shed-direct-entry') {
    return crumbs({ label: 'Reports', path: '/reports' }, { label: 'Direct Entry Report' })
  }

  if (path === '/reports/shed-grading') {
    return crumbs({ label: 'Reports', path: '/reports' }, { label: 'Grading Report' })
  }

  if (path === '/reports/shed-dispatch') {
    return crumbs({ label: 'Reports', path: '/reports' }, { label: 'Dispatch Report' })
  }

  if (path === '/settings/preferences') {
    return crumbs({ label: 'Settings', path: '/settings' }, { label: 'Preferences' })
  }

  if (path === '/settings/profile') {
    return crumbs({ label: 'Settings', path: '/settings' }, { label: 'Profile' })
  }

  if (path === '/settings/users') {
    return crumbs({ label: 'Settings', path: '/settings' }, { label: 'Manage Users' })
  }

  if (path.startsWith('/settings')) {
    return crumbs({ label: 'Settings', path: '/settings' })
  }

  return crumbs({ label: 'Dashboard' })
}

function PageBreadcrumb({ items }: { items: BreadcrumbCrumb[] }) {
  return (
    <Breadcrumb className="font-heading min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {items.map((item, index) => {
          const isLast = index === items.length - 1

          return (
            <Fragment key={`${item.label}-${index}`}>
              {index > 0 ? <BreadcrumbSeparator /> : null}
              <BreadcrumbItem className="min-w-0">
                {isLast ? (
                  <BreadcrumbPage className="truncate" title={item.label}>
                    {item.label}
                  </BreadcrumbPage>
                ) : item.to ? (
                  <BreadcrumbLink render={<Link to={item.to} />}>{item.label}</BreadcrumbLink>
                ) : (
                  <span className="truncate">{item.label}</span>
                )}
              </BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

function MobileSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        data-motion-press=""
        className="rounded-t-3xl px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div aria-hidden className="bg-muted-foreground/30 mx-auto mb-2 h-1 w-10 rounded-full" />
        <SheetHeader className="px-3 pt-1 pb-2">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription className="sr-only">{description}</SheetDescription>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  )
}

function SheetAction({
  icon: Icon,
  label,
  onClick,
  selected = false,
  destructive = false,
}: {
  icon: typeof Sun
  label: string
  onClick: () => void
  selected?: boolean
  destructive?: boolean
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      transition={tapSpring}
      onClick={onClick}
      className={cn(
        'font-heading flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-medium',
        selected && 'bg-primary/10 text-primary',
        destructive && 'text-destructive',
      )}
    >
      <Icon className="size-5 shrink-0" />
      <span className="flex-1">{label}</span>
      {selected ? <Check className="size-4" /> : null}
    </motion.button>
  )
}

function ThemeToggle() {
  const mode = useThemeMode()
  const isDark = mode === 'dark'
  const [open, setOpen] = useState(false)

  function chooseTheme(next: ThemeMode) {
    applyTheme(next)
    setOpen(false)
  }

  const icon = isDark ? <Moon className="size-4" /> : <Sun className="size-4" />

  return (
    <MotionConfig reducedMotion="user">
      <div className="hidden md:contents">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                aria-label="Change theme"
                title="Theme"
              />
            }
          >
            {icon}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Appearance</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={mode}
              onValueChange={(value) => {
                if (value === 'light' || value === 'dark') {
                  applyTheme(value)
                }
              }}
            >
              <DropdownMenuRadioItem value="light">
                <Sun />
                Light
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <Moon />
                Dark
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <motion.div
        data-motion-press=""
        whileTap={{ scale: 0.92 }}
        transition={tapSpring}
        className="md:hidden"
      >
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          aria-label="Change theme"
          aria-expanded={open}
          aria-haspopup="dialog"
          title="Theme"
          onClick={() => setOpen(true)}
        >
          {icon}
        </Button>
      </motion.div>

      <MobileSheet
        open={open}
        onOpenChange={setOpen}
        title="Appearance"
        description="Choose light or dark mode"
      >
        <SheetAction
          icon={Sun}
          label="Light"
          selected={mode === 'light'}
          onClick={() => chooseTheme('light')}
        />
        <SheetAction
          icon={Moon}
          label="Dark"
          selected={mode === 'dark'}
          onClick={() => chooseTheme('dark')}
        />
      </MobileSheet>
    </MotionConfig>
  )
}

function TeamOption({
  team,
  selected,
  onSelect,
}: {
  team: WorkspaceOption
  selected: boolean
  onSelect: () => void
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      transition={tapSpring}
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'font-heading flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left',
        selected && 'bg-primary/10',
      )}
    >
      <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-medium">
        {team.mark}
      </span>
      <span className="grid min-w-0 flex-1 leading-tight">
        <span className="truncate text-sm font-medium">{team.name}</span>
        <span className="text-muted-foreground truncate text-xs">{team.plan}</span>
      </span>
      {selected ? <Check className="text-primary size-4 shrink-0" /> : null}
    </motion.button>
  )
}

function userInitials(name: string | undefined) {
  const trimmed = name?.trim()
  if (!trimmed) return 'U'
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0]!.slice(0, 1).toUpperCase()
  return `${parts[0]!.slice(0, 1)}${parts[1]!.slice(0, 1)}`.toUpperCase()
}

function UserMenu() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const user = useSessionStore((state) => state.user)
  const { options, active, isOwner } = useFacilityOptions()
  const displayName = user?.name?.trim() || 'User'
  const roleLabel = user?.companyRole === 'owner' ? 'Owner' : 'User'
  const initials = userInitials(user?.name)

  function logout() {
    setOpen(false)
    useSessionStore.getState().clearSession()
    toast.add({ type: 'success', title: 'Logged out' })
    void navigate({ to: '/login', search: { redirect: '/daybook' } })
  }

  async function selectWorkspace(id: string) {
    if (id === active.id) {
      setOpen(false)
      return
    }
    try {
      const mode = await switchWorkspace(id)
      setOpen(false)
      await navigate({ to: mode === 'owner' ? '/dashboard' : '/daybook' })
    } catch (error) {
      toast.add({
        type: 'error',
        title: error instanceof Error ? error.message : 'Could not switch cold storage',
        priority: 'high',
      })
    }
  }

  const profile = (
    <>
      <Avatar className="size-7">
        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
          {initials}
        </AvatarFallback>
      </Avatar>
      <span className="hidden max-w-24 truncate text-sm font-medium lg:inline">
        {displayName}
      </span>
    </>
  )

  return (
    <MotionConfig reducedMotion="user">
      <div className="hidden md:contents">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                className="hover:bg-accent hover:text-accent-foreground h-9 gap-2 rounded-md px-2"
              />
            }
          >
            {profile}
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col gap-1">
                  <p className="text-foreground text-sm font-medium">{displayName}</p>
                  <span className="bg-secondary text-secondary-foreground mt-1 w-fit rounded-md px-1.5 py-0.5 text-xs">
                    {roleLabel}
                  </span>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={logout}>
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <motion.div
        data-motion-press=""
        whileTap={{ scale: 0.92 }}
        transition={tapSpring}
        className="md:hidden"
      >
        <Button
          variant="ghost"
          className="hover:bg-accent hover:text-accent-foreground h-9 gap-2 rounded-md px-2"
          aria-label="Account"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {profile}
        </Button>
      </motion.div>

      <MobileSheet
        open={open}
        onOpenChange={setOpen}
        title="Account"
        description="Signed-in account, cold storage, and sign out"
      >
        <div className="flex items-center gap-3 px-3 pb-2">
          <Avatar className="size-10">
            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="font-heading truncate text-sm font-medium">{displayName}</p>
            <span className="bg-secondary text-secondary-foreground mt-1 inline-flex rounded-md px-1.5 py-0.5 text-xs">
              {roleLabel}
            </span>
          </div>
        </div>
        {isOwner ? (
          <>
            <p className="text-muted-foreground font-heading px-3 pt-2 pb-1 text-xs font-medium">
              Cold storage
            </p>
            {options.map((team) => (
              <TeamOption
                key={team.id}
                team={team}
                selected={team.id === active.id}
                onSelect={() => void selectWorkspace(team.id)}
              />
            ))}
            <div className="bg-border mx-3 my-2 h-px" />
          </>
        ) : null}
        <SheetAction icon={LogOut} label="Log out" destructive onClick={logout} />
      </MobileSheet>
    </MotionConfig>
  )
}

function TradingLedgerProfileTitle({ ledgerId }: { ledgerId: string }) {
  const ledgersQuery = useTradingLedgers()
  const name = (ledgersQuery.data ?? []).find((row) => row.id === ledgerId)?.name.trim() || ''

  if (!name) {
    return (
      <Skeleton
        className="h-5 w-36 max-w-full"
        aria-label="Loading trading ledger name"
      />
    )
  }

  return (
    <h1
      className="font-heading text-foreground truncate text-sm font-medium"
      title={name}
    >
      {name}
    </h1>
  )
}

function FarmerProfileTitle({
  farmerAccountId,
  prefix,
}: {
  farmerAccountId: string
  prefix?: string
}) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const farmerQuery = useFarmer(organizationId, farmerAccountId)
  const name = farmerQuery.data?.localName?.trim() || ''

  if (!name) {
    return (
      <Skeleton
        className="h-5 w-36 max-w-full"
        aria-label="Loading farmer name"
      />
    )
  }

  const title = prefix ? `${prefix} — ${name}` : name

  return (
    <h1
      className="font-heading text-foreground truncate text-sm font-medium"
      title={title}
    >
      {title}
    </h1>
  )
}

export function AppTopbar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const farmerMatch = useMatch({
    from: '/_authenticated/people_/$id',
    shouldThrow: false,
  })
  const stockLedgerMatch = useMatch({
    from: '/_authenticated/people_/$id_/stock-ledger',
    shouldThrow: false,
  })
  const farmerAccountId =
    stockLedgerMatch?.params.id ?? farmerMatch?.params.id
  const tradingLedgerMatch = useMatch({
    from: '/_authenticated/trading/ledgers_/$id',
    shouldThrow: false,
  })
  const tradingLedgerId = tradingLedgerMatch?.params.id
  const items = getBreadcrumbs(pathname)

  return (
    <header className="bg-background flex h-14 shrink-0 items-center border-b px-4 max-md:h-[calc(3.5rem+env(safe-area-inset-top))] max-md:pt-[env(safe-area-inset-top)]">
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <SidebarTrigger className="-ml-1 hidden md:inline-flex" />
        <div
          role="separator"
          aria-orientation="vertical"
          className="bg-muted-foreground/25 mx-2 hidden h-6 w-px shrink-0 rounded-full md:block"
        />
        {farmerAccountId ? (
          <FarmerProfileTitle
            farmerAccountId={farmerAccountId}
            prefix={stockLedgerMatch ? 'Stock Ledger' : undefined}
          />
        ) : tradingLedgerId ? (
          <TradingLedgerProfileTitle ledgerId={tradingLedgerId} />
        ) : (
          <PageBreadcrumb items={items} />
        )}
      </div>

      <div className="ml-3 flex shrink-0 items-center gap-2">
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}
