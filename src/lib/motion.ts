/** Shared Motion press tokens — keep in sync with mobile bottom nav feel. */

export const tapSpring = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 34,
  mass: 0.4,
}

/** Compact controls (tab bar, icon buttons, back button) */
export const pressScaleCompact = 0.92

/** Cards, list rows, sheet links */
export const pressScaleRow = 0.98
