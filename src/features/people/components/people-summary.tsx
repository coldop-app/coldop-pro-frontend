import { RefreshCwIcon, type LucideIcon } from "lucide-react"
import { motion, MotionConfig } from "motion/react"

import { Button } from "@/components/ui/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { pressScaleCompact, tapSpring } from "@/lib/motion"

export function PeopleSummary({
  count,
  singular,
  plural,
  icon: Icon,
  onRefresh,
}: {
  count: number
  singular: string
  plural: string
  icon: LucideIcon
  onRefresh: () => void
}) {
  const noun = count === 1 ? singular : plural

  return (
    <MotionConfig reducedMotion="user">
      <Item
        variant="outline"
        size="xs"
        className="bg-card font-sans md:gap-3.5 md:px-3.5 md:py-3"
      >
        <ItemMedia
          variant="icon"
          className="bg-primary/10 text-primary size-6 rounded-lg md:size-8"
        >
          <Icon />
        </ItemMedia>
        <ItemContent>
          <ItemTitle className="font-sans">
            {count.toLocaleString()} {noun}
          </ItemTitle>
        </ItemContent>
        <ItemActions>
          <motion.div
            className="inline-flex"
            whileTap={{ scale: pressScaleCompact }}
            transition={tapSpring}
          >
            <Button
              variant="outline"
              size="icon-sm"
              type="button"
              className="sm:hidden"
              aria-label="Refresh"
              onClick={onRefresh}
            >
              <RefreshCwIcon />
            </Button>
            <Button
              variant="outline"
              size="sm"
              type="button"
              className="hidden sm:inline-flex"
              onClick={onRefresh}
            >
              <RefreshCwIcon />
              Refresh
            </Button>
          </motion.div>
        </ItemActions>
      </Item>
    </MotionConfig>
  )
}
