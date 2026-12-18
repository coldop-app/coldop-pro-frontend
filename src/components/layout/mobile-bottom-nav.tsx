import { Link, useRouterState } from '@tanstack/react-router'
import {
  BookOpen,
  ChartColumn,
  Ellipsis,
  FileBarChart,
  Settings,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import { LayoutGroup, motion, MotionConfig } from 'motion/react'
import { useLayoutEffect, useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import {
  indicatorSpring,
  pressScaleCompact,
  pressScaleRow,
  tapSpring,
} from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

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

type TabItem = {
  name: string
  icon: LucideIcon
  to: AppPath
}

const tabs: TabItem[] = [
  { name: 'Daybook', to: '/daybook', icon: BookOpen },
  { name: 'People', to: '/people', icon: Users },
  { name: 'Analytics', to: '/analytics', icon: ChartColumn },
  { name: 'Finances', to: '/finances', icon: Wallet },
]

const reportDestinations: { name: string; to: AppPath }[] = [
  { name: 'Incoming', to: '/reports/incoming' },
  { name: 'Outgoing', to: '/reports/outgoing' },
  { name: 'Transfer Stock', to: '/reports/transfer-stock' },
]

const shedReportDestinations: { name: string; to: AppPath }[] = [
  { name: 'Storage to Shed', to: '/reports/shed-storage-to-shed' },
  { name: 'Direct Entry', to: '/reports/shed-direct-entry' },
  { name: 'Grading', to: '/reports/shed-grading' },
  { name: 'Dispatch', to: '/reports/shed-dispatch' },
]

function matchesPath(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(`${to}/`)
}

function isMoreRoute(pathname: string) {
  return (
    pathname === '/more' ||
    pathname.startsWith('/reports') ||
    pathname.startsWith('/settings') ||
    pathname.startsWith('/shed')
  )
}

function TabIndicator() {
  return (
    <motion.span
      layoutId="mobile-tab-indicator"
      className="bg-primary/10 absolute inset-x-2 inset-y-0 rounded-full"
      transition={indicatorSpring}
    />
  )
}

function TabGlyph({
  icon: Icon,
  label,
  active,
}: {
  icon: LucideIcon
  label: string
  active: boolean
}) {
  return (
    <>
      <span className="relative flex h-8 w-full items-center justify-center">
        {active ? <TabIndicator /> : null}
        <Icon
          className={cn(
            'relative z-10 size-5 transition-colors duration-200',
            active ? 'text-primary' : 'text-muted-foreground',
          )}
        />
      </span>
      <span
        className={cn(
          'text-[10px] leading-none font-medium transition-colors duration-200',
          active ? 'text-primary' : 'text-muted-foreground',
        )}
      >
        {label}
      </span>
    </>
  )
}

const tabClassName =
  'relative flex h-(--mobile-tab-bar-height) min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-none px-0.5 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

function MoreLink({
  to,
  icon: Icon,
  label,
  indented = false,
  active,
  onNavigate,
}: {
  to: AppPath
  icon?: LucideIcon
  label: string
  indented?: boolean
  active: boolean
  onNavigate: () => void
}) {
  return (
    <motion.div whileTap={{ scale: pressScaleRow }} transition={tapSpring}>
      <Link
        to={to}
        aria-current={active ? 'page' : undefined}
        onClick={onNavigate}
        className={cn(
          'font-heading flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-medium',
          indented && 'pl-11',
          active && 'bg-primary/10 text-primary',
        )}
      >
        {Icon ? <Icon className="text-muted-foreground size-5 shrink-0" /> : null}
        {label}
      </Link>
    </motion.div>
  )
}

function MoreSheet({
  open,
  onOpenChange,
  pathname,
  shedEnabled,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  pathname: string
  shedEnabled: boolean
}) {
  function close() {
    onOpenChange(false)
  }
  const reports = shedEnabled
    ? [...reportDestinations, ...shedReportDestinations]
    : reportDestinations

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        data-motion-press=""
        className="rounded-t-3xl px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div
          aria-hidden
          className="bg-muted-foreground/30 mx-auto mb-2 h-1 w-10 rounded-full"
        />
        <SheetHeader className="px-3 pt-1 pb-2">
          <SheetTitle>More</SheetTitle>
          <SheetDescription className="sr-only">Reports and settings</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col">
          {shedEnabled ? (
            <>
              <MoreLink
                to="/shed"
                icon={Warehouse}
                label="Shed"
                active={matchesPath(pathname, '/shed')}
                onNavigate={close}
              />
              <div className="bg-border mx-3 my-2 h-px" />
            </>
          ) : null}
          <div className="text-muted-foreground font-heading flex items-center gap-3 px-3 pt-1 pb-1 text-xs font-medium">
            <FileBarChart className="size-5" />
            Reports
          </div>
          {reports.map((item) => (
            <MoreLink
              key={item.name}
              to={item.to}
              label={item.name}
              indented
              active={matchesPath(pathname, item.to)}
              onNavigate={close}
            />
          ))}
          <div className="bg-border mx-3 my-2 h-px" />
          <MoreLink
            to="/settings"
            icon={Settings}
            label="Settings"
            active={matchesPath(pathname, '/settings')}
            onNavigate={close}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}

const toastOffsetWithNav = 'var(--mobile-tab-bar-clearance)'

export function MobileBottomNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const [moreOpen, setMoreOpen] = useState(false)
  const moreActive = moreOpen || isMoreRoute(pathname)
  const activeOrganizationId = useSessionStore((state) => state.activeOrganizationId)
  const profileQuery = useFacilityProfile(activeOrganizationId)
  const financesEnabled =
    profileQuery.data?.enabledFeatures.includes('FINANCES') ?? false
  const shedEnabled =
    profileQuery.data?.enabledFeatures.includes('SHED') ?? false
  const visibleTabs = financesEnabled
    ? tabs
    : tabs.filter((tab) => tab.to !== '/finances')

  useLayoutEffect(() => {
    const root = document.documentElement
    const previous = root.style.getPropertyValue('--toast-offset')
    root.style.setProperty('--toast-offset', toastOffsetWithNav)
    return () => {
      if (previous) {
        root.style.setProperty('--toast-offset', previous)
      } else {
        root.style.removeProperty('--toast-offset')
      }
    }
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id="mobile-tabs">
        <nav
          aria-label="Primary"
          data-motion-press=""
          className="font-heading fixed inset-x-3 z-40 bottom-(--mobile-tab-bar-inset) select-none"
        >
          <div className="border-border/80 bg-background/80 flex items-stretch overflow-hidden rounded-full border shadow-lg backdrop-blur-xl">
            {visibleTabs.map((tab) => {
              const active = !moreActive && matchesPath(pathname, tab.to)
              const Icon = tab.icon

              return (
                <motion.div
                  key={tab.name}
                  className="flex min-w-0 flex-1"
                  whileTap={{ scale: pressScaleCompact }}
                  transition={tapSpring}
                >
                  <Link
                    to={tab.to}
                    aria-current={active ? 'page' : undefined}
                    className={tabClassName}
                  >
                    <TabGlyph icon={Icon} label={tab.name} active={active} />
                  </Link>
                </motion.div>
              )
            })}
            <motion.button
              type="button"
              className={tabClassName}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              whileTap={{ scale: pressScaleCompact }}
              transition={tapSpring}
              onClick={() => setMoreOpen(true)}
            >
              <TabGlyph icon={Ellipsis} label="More" active={moreActive} />
            </motion.button>
          </div>
        </nav>
        <MoreSheet
          open={moreOpen}
          onOpenChange={setMoreOpen}
          pathname={pathname}
          shedEnabled={shedEnabled}
        />
      </LayoutGroup>
    </MotionConfig>
  )
}
