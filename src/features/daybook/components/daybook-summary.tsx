import { FileTextIcon, RefreshCwIcon } from "lucide-react"
import { motion, MotionConfig } from "motion/react"

import { Button } from "@/components/ui/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"

const tapSpring = { type: "spring" as const, stiffness: 500, damping: 34, mass: 0.4 }

export function DaybookSummary({
  totalGatePasses,
  onRefresh,
}: {
  totalGatePasses: number
  onRefresh: () => void
}) {
  const countLabel = totalGatePasses === 1 ? "gate pass" : "gate passes"

  return (
    <MotionConfig reducedMotion="user">
      <Item
        variant="outline"
        size="xs"
        className="font-sans bg-card md:gap-3.5 md:px-3.5 md:py-3"
      >
        <ItemMedia
          variant="icon"
          className="bg-primary/10 text-primary size-6 rounded-lg md:size-8"
        >
          <FileTextIcon />
        </ItemMedia>
        <ItemContent>
          <ItemTitle className="font-sans">
            {totalGatePasses.toLocaleString()} {countLabel}
          </ItemTitle>
        </ItemContent>
        <ItemActions>
          <motion.div
            className="inline-flex"
            whileTap={{ scale: 0.92 }}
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
