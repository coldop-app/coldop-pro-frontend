import { MoreHorizontal, Plus, RefreshCw, Search, X } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from '@/components/ui/item'
import { Separator } from '@/components/ui/separator'
import { pressScaleCompact, tapSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'

export function TradingEmpty({
  title,
  description,
  icon: Icon,
  action,
}: {
  title: string
  description: string
  icon?: LucideIcon
  action?: ReactNode
}) {
  return (
    <Empty className="border border-dashed">
      <EmptyHeader>
        {Icon ? (
          <EmptyMedia variant="icon">
            <Icon />
          </EmptyMedia>
        ) : null}
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action}
    </Empty>
  )
}

export function TradingCountStrip({
  icon: Icon,
  label,
  isRefreshing,
  onRefresh,
}: {
  icon: LucideIcon
  label: string
  isRefreshing?: boolean
  onRefresh: () => void
}) {
  return (
    <Item
      variant="outline"
      size="xs"
      className="font-sans bg-card md:gap-3.5 md:px-3.5 md:py-3"
    >
      <ItemMedia
        variant="icon"
        className="bg-primary/10 text-primary size-6 rounded-lg md:size-8"
      >
        <Icon />
      </ItemMedia>
      <ItemContent>
        <ItemTitle className="font-sans">{label}</ItemTitle>
      </ItemContent>
      <ItemActions>
        <Button
          variant="outline"
          size="sm"
          type="button"
          disabled={isRefreshing}
          onClick={onRefresh}
        >
          <RefreshCw className={cn(isRefreshing && 'animate-spin')} />
          Refresh
        </Button>
      </ItemActions>
    </Item>
  )
}

export function TradingToolbar({
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  action,
}: {
  search: string
  onSearchChange: (value: string) => void
  searchPlaceholder: string
  filters?: ReactNode
  action?: ReactNode
}) {
  return (
    <>
      <div className="bg-background/90 sticky top-14 z-10 flex items-center gap-2 pb-1 backdrop-blur-md md:hidden">
        <InputGroup className="h-11 min-w-0 flex-1 rounded-2xl">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            className="text-base"
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {search ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label="Clear search"
                onClick={() => onSearchChange('')}
              >
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>

      <div className="border-border bg-card text-card-foreground hidden overflow-hidden rounded-xl border shadow-sm md:block">
        <div className="p-3 sm:p-4">
          <InputGroup>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              placeholder={searchPlaceholder}
              inputMode="search"
              aria-label={searchPlaceholder}
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </InputGroup>
        </div>
        {filters || action ? (
          <>
            <Separator />
            <div className="bg-muted/20 flex flex-col gap-3 p-3 md:flex-row md:items-center md:justify-between md:p-4">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{filters}</div>
              {action ? <div className="shrink-0">{action}</div> : null}
            </div>
          </>
        ) : null}
      </div>
      {filters ? <div className="flex flex-wrap gap-2 md:hidden">{filters}</div> : null}
    </>
  )
}

export function TradingFab({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <MotionConfig reducedMotion="user">
      <div
        data-motion-press=""
        className="fixed right-4 z-40 select-none md:hidden"
        style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <motion.button
          type="button"
          aria-label={label}
          whileTap={{ scale: pressScaleCompact }}
          transition={tapSpring}
          onClick={onClick}
          className="bg-primary text-primary-foreground flex h-14 min-w-14 items-center justify-center rounded-full px-4 shadow-lg"
        >
          <Plus className="size-6" />
        </motion.button>
      </div>
    </MotionConfig>
  )
}

export function TradingRowMenu({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label={label} />
        }
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  )
}

export { DropdownMenuItem as TradingRowMenuItem }

export const TRADING_TABLE_SHELL =
  'border-border bg-card min-w-0 overflow-hidden rounded-xl border'
