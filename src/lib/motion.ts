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

/** Shared-layout active pills (sidebar, mobile tabs) */
export const indicatorSpring = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.55,
}

/**
 * Hover feedback duration (ms) — opacity / color / transform only.
 * Match with Tailwind `duration-[180ms]` on nav ghosts and icon nudges.
 * Do not animate background-color next to a sliding layoutId pill.
 */
export const hoverDurationMs = 180
