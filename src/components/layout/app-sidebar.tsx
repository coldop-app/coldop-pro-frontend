import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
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
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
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
import { useFacilityOptions } from '@/features/owner/hooks/use-facility-options.ts'
import { switchWorkspace } from '@/features/owner/switch-workspace.ts'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store.ts'

type AppPath =
  | '/daybook'
  | '/people'
  | '/analytics'
  | '/finances'
  | '/settings'
  | '/reports/incoming'
  | '/reports/outgoing'
  | '/reports/transfer-stock'
  | '/dashboard'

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

const reportNavItems: { name: string; to: AppPath }[] = [
  { name: 'Incoming', to: '/reports/incoming' },
  { name: 'Outgoing', to: '/reports/outgoing' },
  { name: 'Transfer Stock', to: '/reports/transfer-stock' },
]

const settingsNavItem = {
  name: 'Settings',
  to: '/settings',
  icon: Settings,
} satisfies NavItem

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

function isReportsNavActive(pathname: string) {
  return pathname === '/reports' || pathname.startsWith('/reports/')
}

function ReportsNavMenu({ pathname }: { pathname: string }) {
  const reportsActive = isReportsNavActive(pathname)
  const [open, setOpen] = useState(reportsActive)
  const [wasActive, setWasActive] = useState(reportsActive)

  if (reportsActive !== wasActive) {
    setWasActive(reportsActive)
    if (reportsActive) {
      setOpen(true)
    }
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip="Reports"
        isActive={reportsActive}
        data-state={open ? 'open' : 'closed'}
        onClick={() => setOpen((current) => !current)}
      >
        <FileBarChart />
        <span>Reports</span>
        <ChevronRight
          className={cn(
            'ml-auto size-4 shrink-0 transition-transform duration-200',
            open && 'rotate-90',
          )}
        />
      </SidebarMenuButton>
      {open ? (
        <SidebarMenuSub>
          {reportNavItems.map((item) => (
            <SidebarMenuSubItem key={item.name}>
              <SidebarMenuSubButton
                isActive={pathname === item.to}
                render={<Link to={item.to} />}
              >
                <span>{item.name}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      ) : null}
    </SidebarMenuItem>
  )
}

function NavMain() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const SettingsIcon = settingsNavItem.icon

  return (
    <SidebarGroup className="font-heading px-2 py-3">
      <SidebarGroupLabel className="text-muted-foreground font-heading h-7 px-3 text-xs font-medium tracking-normal normal-case">
        Core operations
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="gap-1">
          {coreNavItems.map((item) => {
            const Icon = item.icon

            return (
              <SidebarMenuItem key={item.name}>
                <SidebarMenuButton
                  isActive={pathname === item.to || pathname.startsWith(`${item.to}/`)}
                  tooltip={item.name}
                  render={<Link to={item.to} />}
                >
                  <Icon />
                  <span>{item.name}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
          <ReportsNavMenu pathname={pathname} />
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={
                pathname === settingsNavItem.to || pathname.startsWith(`${settingsNavItem.to}/`)
              }
              tooltip={settingsNavItem.name}
              render={<Link to={settingsNavItem.to} />}
            >
              <SettingsIcon />
              <span>{settingsNavItem.name}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

function OwnerNavMain() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (
    <SidebarGroup className="font-heading px-2 py-3">
      <SidebarGroupLabel className="text-muted-foreground font-heading h-7 px-3 text-xs font-medium tracking-normal normal-case">
        Owner
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="gap-1">
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={pathname === '/dashboard'}
              tooltip="Dashboard"
              render={<Link to="/dashboard" />}
            >
              <LayoutDashboard />
              <span>Dashboard</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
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
