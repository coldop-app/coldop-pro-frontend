import { useCallback, useEffect, useRef, useState } from 'react'

type UseStickyTableScrollOptions = {
  /** Re-run elevation checks when row/column counts change. */
  deps?: unknown[]
}

/**
 * Sticky thead/tfoot scroll state for tables inside a vertical overflow shell.
 * Matches features people-report / incoming-report chrome.
 */
export function useStickyTableScroll(options: UseStickyTableScrollOptions = {}) {
  const { deps = [] } = options
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false)
  const [isFooterElevated, setIsFooterElevated] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const scrollRafRef = useRef<number | null>(null)
  const isHeaderScrolledRef = useRef(false)
  const isFooterElevatedRef = useRef(false)

  const syncScrollState = useCallback(() => {
    const el = scrollRef.current
    if (!el) return

    const nextHeaderScrolled = el.scrollTop > 0
    const hasOverflow = el.scrollHeight > el.clientHeight
    const isAtBottom =
      Math.ceil(el.scrollTop + el.clientHeight) >= el.scrollHeight
    const nextFooterElevated = hasOverflow && !isAtBottom

    if (nextHeaderScrolled !== isHeaderScrolledRef.current) {
      isHeaderScrolledRef.current = nextHeaderScrolled
      setIsHeaderScrolled(nextHeaderScrolled)
    }

    if (nextFooterElevated !== isFooterElevatedRef.current) {
      isFooterElevatedRef.current = nextFooterElevated
      setIsFooterElevated(nextFooterElevated)
    }
  }, [])

  const onScroll = useCallback(() => {
    if (scrollRafRef.current !== null) return

    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null
      syncScrollState()
    })
  }, [syncScrollState])

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current)
      }
    }
  }, [])

  useEffect(() => {
    syncScrollState()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caller passes explicit deps
  }, [syncScrollState, ...deps])

  const resetScrollTop = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ left: el.scrollLeft, top: 0 })
  }, [])

  return {
    scrollRef,
    onScroll,
    isHeaderScrolled,
    isFooterElevated,
    resetScrollTop,
    syncScrollState,
  }
}
