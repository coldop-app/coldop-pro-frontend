import { Link } from '@tanstack/react-router'
import {
  ChevronRight,
  SlidersHorizontal,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { PageContent } from '@/components/layout/page-content'
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { pressScaleRow, tapSpring } from '@/lib/motion'

const settingsModules: {
  title: string
  description: string
  to: '/settings/profile' | '/settings/preferences' | '/settings/users'
  icon: LucideIcon
}[] = [
  {
    title: 'Profile',
    description: 'Cold storage details and layout',
    to: '/settings/profile',
    icon: UserRound,
  },
  {
    title: 'Preferences',
    description: 'General settings, charges, and commodities',
    to: '/settings/preferences',
    icon: SlidersHorizontal,
  },
  {
    title: 'Manage Users',
    description: 'People who can access this cold storage',
    to: '/settings/users',
    icon: Users,
  },
]

export function SettingsPage() {
  return (
    <PageContent>
      <MotionConfig reducedMotion="user">
        <nav
          aria-label="Settings"
          data-motion-press=""
          className="select-none"
        >
          <ul className="grid gap-3 md:grid-cols-2">
            {settingsModules.map((item) => {
              const Icon = item.icon

              return (
                <li key={item.to}>
                  <motion.div
                    whileTap={{ scale: pressScaleRow }}
                    transition={tapSpring}
                    className="h-full"
                  >
                    <Link
                      to={item.to}
                      className="block h-full rounded-4xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                      <Card className="card-hover border-border/60 h-full overflow-hidden">
                        <CardHeader className="items-center">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-lg md:size-8 [&_svg]:size-4">
                              <Icon />
                            </span>
                            <div className="min-w-0">
                              <CardTitle>{item.title}</CardTitle>
                              <CardDescription>{item.description}</CardDescription>
                            </div>
                          </div>
                          <CardAction className="self-center">
                            <ChevronRight
                              className="text-muted-foreground size-4"
                              aria-hidden
                            />
                          </CardAction>
                        </CardHeader>
                      </Card>
                    </Link>
                  </motion.div>
                </li>
              )
            })}
          </ul>
        </nav>
      </MotionConfig>
    </PageContent>
  )
}
