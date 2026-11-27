import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { LogOut, Moon, Sun } from 'lucide-react'
import { Fragment, useSyncExternalStore } from 'react'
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
import { useSessionStore } from '@/stores/session-store'

const THEME_STORAGE_KEY = 'theme'

type ThemeMode = 'light' | 'dark'
type RegisteredPath = '/daybook'

type BreadcrumbCrumb = {
  label: string
  to?: RegisteredPath
}

const registeredPaths = new Set<string>(['/daybook'])

function readStoredTheme(): ThemeMode | null {
  const stored = localStorage.getItem(THEME_STORAGE_KEY)
  return stored === 'dark' || stored === 'light' ? stored : null
}

function applyTheme(mode: ThemeMode) {
  document.documentElement.classList.toggle('dark', mode === 'dark')
  localStorage.setItem(THEME_STORAGE_KEY, mode)
}

if (typeof window !== 'undefined') {
  const stored = readStoredTheme()
  if (stored) {
    document.documentElement.classList.toggle('dark', stored === 'dark')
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

function readSearchString(search: unknown, key: string) {
  if (!search || typeof search !== 'object') {
    return undefined
  }

  const value = (search as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : undefined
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

function getBreadcrumbs(pathname: string, detailName?: string): BreadcrumbCrumb[] {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname

  if (path === '/daybook') {
    return crumbs({ label: 'Daybook', path: '/daybook' })
  }

  if (path === '/incoming') {
    return crumbs({ label: 'Incoming Gate Pass', path: '/incoming' })
  }

  if (path === '/incoming/edit-history') {
    return crumbs(
      { label: 'Incoming Gate Pass', path: '/incoming' },
      { label: 'Edit History' },
    )
  }

  if (path.startsWith('/incoming-gate-pass/')) {
    return crumbs({ label: 'Incoming Gate Pass', path: '/incoming' })
  }

  if (path.startsWith('/incoming/')) {
    return crumbs(
      { label: 'Incoming Gate Pass', path: '/incoming' },
      { label: 'Edit Incoming Gate Pass' },
    )
  }

  if (path === '/outgoing') {
    return crumbs({ label: 'Outgoing Gate Pass', path: '/outgoing' })
  }

  if (path === '/outgoing/edit-history') {
    return crumbs(
      { label: 'Outgoing Gate Pass', path: '/outgoing' },
      { label: 'Edit History' },
    )
  }

  if (path.startsWith('/outgoing/')) {
    return crumbs(
      { label: 'Outgoing Gate Pass', path: '/outgoing' },
      { label: 'Edit Outgoing Gate Pass' },
    )
  }

  if (path === '/people') {
    return crumbs({ label: 'People', path: '/people' })
  }

  if (path.startsWith('/people/')) {
    const farmerName = detailName?.trim() || 'Farmer'

    if (path.endsWith('/report')) {
      return crumbs(
        { label: 'People', path: '/people' },
        { label: farmerName },
        { label: 'Stock Ledger' },
      )
    }

    return crumbs({ label: 'People', path: '/people' }, { label: farmerName })
  }

  if (path === '/analytics') {
    return crumbs({ label: 'Analytics', path: '/analytics' })
  }

  if (path === '/analytics/advanced') {
    return crumbs(
      { label: 'Analytics', path: '/analytics' },
      { label: 'Location Wise Analytics' },
    )
  }

  if (path === '/analytics/variety-breakdown') {
    const varietyName = detailName?.trim()
    return crumbs(
      { label: 'Analytics', path: '/analytics' },
      { label: varietyName ? `Variety Breakdown — ${varietyName}` : 'Variety Breakdown' },
    )
  }

  if (path === '/finances') {
    return crumbs({ label: 'Finances', path: '/finances' })
  }

  if (path.startsWith('/finances/ledgers/')) {
    return crumbs({ label: 'Finances', path: '/finances' }, { label: 'Ledger Statement' })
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

  if (path === '/settings/preferences') {
    return crumbs({ label: 'Settings', path: '/settings' }, { label: 'Preferences' })
  }

  if (path === '/settings/profile') {
    return crumbs({ label: 'Settings', path: '/settings' }, { label: 'Profile' })
  }

  if (path.startsWith('/settings')) {
    return crumbs({ label: 'Settings', path: '/settings' })
  }

  if (path === '/more') {
    return crumbs({ label: 'More', path: '/more' })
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

function ThemeToggle() {
  const mode = useThemeMode()
  const isDark = mode === 'dark'

  return (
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
        {isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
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
  )
}

function UserMenu() {
  const navigate = useNavigate()

  function logout() {
    useSessionStore.getState().clearSession()
    void navigate({ to: '/login', search: { redirect: '/daybook' } })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="hover:bg-accent hover:text-accent-foreground h-9 gap-2 rounded-md px-2"
          />
        }
      >
        <Avatar className="size-7">
          <AvatarFallback className="bg-primary text-primary-foreground text-xs">U</AvatarFallback>
        </Avatar>
        <span className="hidden max-w-24 truncate text-sm font-medium lg:inline">User</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col gap-1">
              <p className="text-foreground text-sm font-medium">User</p>
              <span className="bg-secondary text-secondary-foreground mt-1 w-fit rounded-md px-1.5 py-0.5 text-xs">
                User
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
  )
}

export function AppTopbar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const detailName = useRouterState({
    select: (state) => {
      if (state.location.pathname === '/analytics/variety-breakdown') {
        return readSearchString(state.location.search, 'variety')
      }

      if (
        !state.location.pathname.startsWith('/people/') ||
        state.location.pathname === '/people'
      ) {
        return undefined
      }

      return readSearchString(state.location.search, 'name')
    },
  })
  const items = getBreadcrumbs(pathname, detailName)

  return (
    <header className="bg-background flex h-14 shrink-0 items-center border-b px-4">
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <SidebarTrigger className="-ml-1 hidden md:inline-flex" />
        <div
          role="separator"
          aria-orientation="vertical"
          className="bg-muted-foreground/25 mx-2 hidden h-6 w-px shrink-0 rounded-full md:block"
        />
        <PageBreadcrumb items={items} />
      </div>

      <div className="ml-3 flex shrink-0 items-center gap-2">
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}
