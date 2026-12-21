import {
  Link,
  useLocation,
  useMatchRoute,
  useNavigate,
} from '@tanstack/react-router'
import {
  BookOpen,
  ChartColumn,
  ChevronRight,
  ChevronsUpDown,
  FileBarChart,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import {
  LayoutGroup,
  motion,
  MotionConfig,
} from 'motion/react'
import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { SlidingIndicator } from '@/components/motion/sliding-indicator'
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
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { toast } from '@/components/ui/toast'
import { useOwnerDashboardSelected } from '@/features/auth/session.ts'
import { useCompanyProfile } from '@/features/trading/hooks.ts'
import { useFacilityOptions } from '@/features/owner/hooks/use-facility-options.ts'
import { switchWorkspace } from '@/features/owner/switch-workspace.ts'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { pressScaleCompact, tapSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store.ts'

type AppPath =
  | '/daybook'
  | '/shed'
  | '/people'
  | '/analytics'
  | '/finances'
  | '/settings'
  | '/reports/incoming'
  | '/reports/outgoing'
  | '/reports/transfer-stock'
  | '/reports/shed-storage-to-shed'
  | '/reports/shed-direct-entry'
  | '/reports/shed-grading'
  | '/reports/shed-dispatch'
  | '/dashboard'
  | '/trading/ledgers'
  | '/trading/purchases'
  | '/trading/sales'
  | '/trading/linking'
  | '/trading/books'

type NavItem = {
  name: string
  icon: LucideIcon
  to: AppPath
}

const coreNavItems: NavItem[] = [
  { name: 'Daybook', to: '/daybook', icon: BookOpen },
  { name: 'People', to: '/people', icon: Users },
  { name: 'Analytics', to: '/analytics', icon: ChartColumn },
  { name: 'Finances', to: '/finances', icon: Wallet },
]

const shedNavItem: NavItem = {
  name: 'Shed',
  to: '/shed',
  icon: Warehouse,
}

const reportNavItems: { name: string; to: AppPath }[] = [
  { name: 'Incoming', to: '/reports/incoming' },
  { name: 'Outgoing', to: '/reports/outgoing' },
  { name: 'Transfer Stock', to: '/reports/transfer-stock' },
]

const shedReportNavItems: { name: string; to: AppPath }[] = [
  { name: 'Storage to Shed', to: '/reports/shed-storage-to-shed' },
  { name: 'Direct Entry', to: '/reports/shed-direct-entry' },
  { name: 'Grading', to: '/reports/shed-grading' },
  { name: 'Dispatch', to: '/reports/shed-dispatch' },
]

const settingsNavItem = {
  name: 'Settings',
  to: '/settings',
  icon: Settings,
} satisfies NavItem

const daybookRelatedPaths = [
  '/incoming/new',
  '/incoming/edit',
  '/incoming/edit-history',
  '/outgoing/edit-history',
  '/outgoing/new',
  '/outgoing/edit',
  '/transfer/new',
] as const

// Keep button background transparent — hover wash lives on NavHoverGhost so it
// never fights the sliding active pill (optimistic data-active before layout).
const navButtonActiveClass =
  'group/menu-button relative overflow-visible transition-colors duration-[180ms] ease-out hover:bg-transparent hover:text-primary data-active:bg-transparent data-active:text-primary-foreground data-active:hover:bg-transparent data-active:hover:text-primary-foreground dark:data-active:bg-transparent dark:data-active:hover:bg-transparent dark:data-active:hover:text-primary-foreground'

const reportSubButtonClass =
  'group/menu-button relative overflow-visible transition-colors duration-[180ms] ease-out hover:bg-transparent hover:text-primary data-active:bg-transparent data-active:hover:bg-transparent'

const navIconClass =
  'relative z-10 transition-transform duration-[180ms] ease-out motion-reduce:transition-none [@media(hover:hover)]:group-hover/menu-button:translate-x-px group-data-active/menu-button:!translate-x-0'

type PendingNavContextValue = {
  pendingTo: AppPath | null
  setPendingTo: (to: AppPath | null) => void
}

const PendingNavContext = createContext<PendingNavContextValue>({
  pendingTo: null,
  setPendingTo: () => {},
})

function PendingNavProvider({ children }: { children: ReactNode }) {
  const pathname = useLocation({ select: (location) => location.pathname })
  const [pending, setPending] = useState<{ to: AppPath; fromPath: string } | null>(
    null,
  )

  // Drop optimistic selection once the URL has moved (incl. back/forward).
  if (pending && pending.fromPath !== pathname) {
    setPending(null)
  }

  const setPendingTo = useCallback(
    (to: AppPath | null) => {
      setPending(to ? { to, fromPath: pathname } : null)
    },
    [pathname],
  )

  return (
    <PendingNavContext.Provider
      value={{ pendingTo: pending?.to ?? null, setPendingTo }}
    >
      {children}
    </PendingNavContext.Provider>
  )
}

/** Neutral tone-step wash — opacity only; hidden on active / pending rows. */
const NavHoverGhost = memo(function NavHoverGhost() {
  return (
    <span
      aria-hidden
      className="bg-sidebar-accent pointer-events-none absolute inset-0 z-0 rounded-xl opacity-0 transition-opacity duration-[180ms] ease-out motion-reduce:transition-none [@media(hover:hover)]:group-hover/menu-button:opacity-100 group-data-active/menu-button:!opacity-0"
    />
  )
})

function useOptimisticNavActive(to: AppPath, routeActive: boolean) {
  const { pendingTo, setPendingTo } = useContext(PendingNavContext)
  const isActive = pendingTo ? pendingTo === to : routeActive

  const onNavigate = useCallback(() => {
    setPendingTo(to)
  }, [setPendingTo, to])

  return { isActive, onNavigate }
}

function TeamSwitcher() {
  const navigate = useNavigate()
  const { isMobile, state } = useSidebar()
  const { options, active, statusMessage } = useFacilityOptions()
  const selectedId = options.some((team) => team.id === active.id) ? active.id : ''

  async function selectWorkspace(id: string) {
    if (id === active.id) return
    try {
      const mode = await switchWorkspace(id)
      await navigate({ to: mode === 'owner' ? '/dashboard' : '/daybook' })
    } catch (error) {
      toast.add({
        type: 'error',
        title: error instanceof Error ? error.message : 'Could not switch cold storage',
        priority: 'high',
      })
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={`Switch cold storage, ${active.name}`}
            className="font-heading hover:bg-sidebar-accent flex w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
          />
        }
      >
        <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-medium">
          {active.mark}
        </span>
        <span className="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate text-sm font-medium">{active.name}</span>
          <span className="text-muted-foreground truncate text-xs">{active.plan}</span>
        </span>
        <ChevronsUpDown className="text-muted-foreground size-4 shrink-0 group-data-[collapsible=icon]:hidden" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="font-heading min-w-56"
        align="start"
        side={state === 'collapsed' && !isMobile ? 'right' : 'bottom'}
        sideOffset={8}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Cold storage</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {statusMessage ? (
          <p className="text-muted-foreground px-3 py-2 text-xs">{statusMessage}</p>
        ) : null}
        {options.length > 0 ? (
          <DropdownMenuRadioGroup
            value={selectedId}
            onValueChange={(value) => {
              const next = options.find((team) => team.id === value)
              if (next) void selectWorkspace(next.id)
            }}
          >
            {options.map((team) => (
              <DropdownMenuRadioItem key={team.id} value={team.id}>
                <span className="bg-muted text-foreground flex size-6 items-center justify-center rounded-md text-xs">
                  {team.mark}
                </span>
                <span className="grid min-w-0">
                  <span className="truncate">{team.name}</span>
                  {team.plan ? (
                    <span className="text-muted-foreground truncate text-xs">{team.plan}</span>
                  ) : null}
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const SidebarNavItem = memo(function SidebarNavItem({
  to,
  tooltip,
  icon: Icon,
  label,
  exact = false,
}: {
  to: AppPath
  tooltip: string
  icon: LucideIcon
  label: string
  exact?: boolean
}) {
  const matchRoute = useMatchRoute()
  const routeActive =
    Boolean(matchRoute({ to, fuzzy: !exact })) ||
    (to === '/daybook' &&
      daybookRelatedPaths.some((path) => Boolean(matchRoute({ to: path }))))
  const { isActive, onNavigate } = useOptimisticNavActive(to, routeActive)

  return (
    <SidebarMenuItem>
      <motion.div
        className="w-full"
        data-motion-press=""
        whileTap={{ scale: pressScaleCompact }}
        transition={tapSpring}
      >
        <SidebarMenuButton
          isActive={isActive}
          tooltip={tooltip}
          className={navButtonActiveClass}
          render={<Link to={to} preload={false} onClick={onNavigate} />}
        >
          <NavHoverGhost />
          {isActive ? (
            <SlidingIndicator
              layoutId="sidebar-nav-indicator"
              className="bg-primary"
            />
          ) : null}
          <Icon className={navIconClass} />
          <span className="relative z-10 group-data-[collapsible=icon]:hidden">
            {label}
          </span>
        </SidebarMenuButton>
      </motion.div>
    </SidebarMenuItem>
  )
})

const ReportNavItem = memo(function ReportNavItem({
  to,
  label,
}: {
  to: AppPath
  label: string
}) {
  const matchRoute = useMatchRoute()
  const routeActive = Boolean(matchRoute({ to, fuzzy: false }))
  const { isActive, onNavigate } = useOptimisticNavActive(to, routeActive)

  return (
    <SidebarMenuSubItem>
      <motion.div
        className="w-full"
        data-motion-press=""
        whileTap={{ scale: pressScaleCompact }}
        transition={tapSpring}
      >
        <SidebarMenuSubButton
          isActive={isActive}
          className={reportSubButtonClass}
          render={<Link to={to} preload={false} onClick={onNavigate} />}
        >
          <NavHoverGhost />
          {isActive ? (
            <SlidingIndicator
              layoutId="sidebar-report-indicator"
              className="bg-sidebar-accent"
            />
          ) : null}
          <span className="relative z-10">{label}</span>
        </SidebarMenuSubButton>
      </motion.div>
    </SidebarMenuSubItem>
  )
})

function ReportsNavMenu({
  items,
}: {
  items: { name: string; to: AppPath }[]
}) {
  const navigate = useNavigate()
  const matchRoute = useMatchRoute()
  const { isMobile, state } = useSidebar()
  const { pendingTo, setPendingTo } = useContext(PendingNavContext)
  const collapsed = state === 'collapsed' && !isMobile
  const reportsRouteActive = items.some((item) =>
    Boolean(matchRoute({ to: item.to, fuzzy: true })),
  )
  const reportsPending = pendingTo
    ? items.some((item) => item.to === pendingTo)
    : false
  const reportsActive = pendingTo ? reportsPending : reportsRouteActive
  const [open, setOpen] = useState(reportsActive)

  useEffect(() => {
    if (reportsActive) setOpen(true)
  }, [reportsActive])

  return (
    <SidebarMenuItem>
      {collapsed ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                aria-label="Reports"
                isActive={reportsActive}
                className={navButtonActiveClass}
              />
            }
          >
            <NavHoverGhost />
            {reportsActive ? (
              <SlidingIndicator
                layoutId="sidebar-nav-indicator"
                className="bg-primary"
              />
            ) : null}
            <FileBarChart className={navIconClass} />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="font-heading min-w-44"
            side="right"
            align="start"
            sideOffset={8}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>Reports</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            {items.map((item) => {
              const routeActive = Boolean(
                matchRoute({ to: item.to, fuzzy: false }),
              )
              const isActive = pendingTo ? pendingTo === item.to : routeActive
              return (
                <DropdownMenuItem
                  key={item.name}
                  className={cn(isActive && 'bg-accent')}
                  onClick={() => {
                    setPendingTo(item.to)
                    void navigate({ to: item.to })
                  }}
                >
                  {item.name}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <>
          <SidebarMenuButton
            tooltip="Reports"
            isActive={reportsActive}
            className={navButtonActiveClass}
            data-state={open ? 'open' : 'closed'}
            onClick={() => setOpen((current) => !current)}
          >
            <NavHoverGhost />
            {reportsActive ? (
              <SlidingIndicator
                layoutId="sidebar-nav-indicator"
                className="bg-primary"
              />
            ) : null}
            <FileBarChart className={navIconClass} />
            <span className="relative z-10">Reports</span>
            <ChevronRight
              className={cn(
                'relative z-10 ml-auto size-4 shrink-0 transition-transform duration-200 ease-out',
                open && 'rotate-90',
              )}
            />
          </SidebarMenuButton>
          {open ? (
            <SidebarMenuSub>
              {items.map((item) => (
                <ReportNavItem key={item.name} to={item.to} label={item.name} />
              ))}
            </SidebarMenuSub>
          ) : null}
        </>
      )}
    </SidebarMenuItem>
  )
}

function NavMain() {
  const activeOrganizationId = useSessionStore((state) => state.activeOrganizationId)
  const profileQuery = useFacilityProfile(activeOrganizationId)
  const financesEnabled =
    profileQuery.data?.enabledFeatures.includes('FINANCES') ?? false
  const shedEnabled =
    profileQuery.data?.enabledFeatures.includes('SHED') ?? false
  const baseNavItems = financesEnabled
    ? coreNavItems
    : coreNavItems.filter((item) => item.to !== '/finances')
  const navItems = shedEnabled
    ? baseNavItems.flatMap((item) =>
        item.to === '/daybook' ? [item, shedNavItem] : [item],
      )
    : baseNavItems
  const reportItems = shedEnabled
    ? [...reportNavItems, ...shedReportNavItems]
    : reportNavItems

  return (
    <MotionConfig reducedMotion="user">
      <PendingNavProvider>
        <LayoutGroup id="sidebar-nav">
          <SidebarGroup
            className="font-heading px-2 py-3"
            data-motion-press=""
          >
            <SidebarGroupLabel className="text-muted-foreground font-heading h-7 px-3 text-xs font-medium tracking-normal normal-case">
              Core operations
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1 select-none">
                {navItems.map((item) => (
                  <SidebarNavItem
                    key={item.name}
                    to={item.to}
                    tooltip={item.name}
                    icon={item.icon}
                    label={item.name}
                  />
                ))}
                <ReportsNavMenu items={reportItems} />
                <SidebarNavItem
                  to={settingsNavItem.to}
                  tooltip={settingsNavItem.name}
                  icon={settingsNavItem.icon}
                  label={settingsNavItem.name}
                />
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </LayoutGroup>
      </PendingNavProvider>
    </MotionConfig>
  )
}

function OwnerNavMain() {
  const company = useCompanyProfile(true)
  const tradingOn = company.data?.enabledFeatures.includes('POTATO_TRADING') ?? false
  return (
    <MotionConfig reducedMotion="user">
      <PendingNavProvider>
        <LayoutGroup id="sidebar-owner-nav">
          <SidebarGroup
            className="font-heading px-2 py-3"
            data-motion-press=""
          >
            <SidebarGroupLabel className="text-muted-foreground font-heading h-7 px-3 text-xs font-medium tracking-normal normal-case">
              Owner
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1 select-none">
                <SidebarNavItem
                  to="/dashboard"
                  tooltip="Dashboard"
                  icon={LayoutDashboard}
                  label="Dashboard"
                  exact
                />
                {tradingOn ? (
                  <>
                    <SidebarNavItem
                      to="/trading/ledgers"
                      tooltip="Trading ledgers"
                      icon={Users}
                      label="Trading ledgers"
                    />
                    <SidebarNavItem
                      to="/trading/purchases"
                      tooltip="Purchases"
                      icon={Warehouse}
                      label="Purchases"
                    />
                    <SidebarNavItem
                      to="/trading/sales"
                      tooltip="Sales"
                      icon={BookOpen}
                      label="Sales"
                    />
                    <SidebarNavItem
                      to="/trading/linking"
                      tooltip="Linking"
                      icon={FileBarChart}
                      label="Linking"
                    />
                    <SidebarNavItem
                      to="/trading/books"
                      tooltip="Finances"
                      icon={Wallet}
                      label="Finances"
                    />
                  </>
                ) : null}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </LayoutGroup>
      </PendingNavProvider>
    </MotionConfig>
  )
}

export function AppSidebar() {
  const ownerDashboard = useOwnerDashboardSelected()
  const isCompanyOwner = useSessionStore((state) => state.user?.companyRole) === 'owner'

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center gap-0 border-b px-5 py-0 group-data-[collapsible=icon]:px-2">
        <Link
          to={ownerDashboard ? '/dashboard' : '/daybook'}
          className="flex w-full min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary group-data-[collapsible=icon]:justify-center"
        >
          <Avatar>
            <AvatarImage src="https://github.com/shadcn.png" alt="" />
            <AvatarFallback>CN</AvatarFallback>
          </Avatar>
          <div className="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
            <span className="font-heading truncate text-sm tracking-tight">
              <span className="text-sidebar-foreground font-medium">Coldop</span>
              <span className="text-muted-foreground ml-1.5 text-xs font-normal">1.0.0</span>
            </span>
            <span className="text-muted-foreground font-heading truncate text-xs">Cold Storage</span>
          </div>
        </Link>
      </SidebarHeader>

      {isCompanyOwner ? (
        <div className="px-2 pt-2 group-data-[collapsible=icon]:px-2">
          <TeamSwitcher />
        </div>
      ) : null}

      <SidebarContent>
        {ownerDashboard ? <OwnerNavMain /> : <NavMain />}
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  )
}
