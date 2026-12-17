import { useState } from 'react'

export const PAGE_SIZE_OPTIONS = [10, 50, 100] as const

/**
 * Client-side pagination that jumps back to page 1 whenever `resetKey` changes
 * (new search, filters, or page size).
 */
export function usePagination<T>(rows: T[], resetKey: string) {
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState({ index: 0, resetKey })

  const pageIndex = page.resetKey === resetKey ? page.index : 0
  const pageCount = Math.max(Math.ceil(rows.length / pageSize), 1)
  const safePageIndex = Math.min(pageIndex, pageCount - 1)
  const start = safePageIndex * pageSize

  return {
    pageRows: rows.slice(start, start + pageSize),
    pageSize,
    pageCount,
    currentPage: safePageIndex + 1,
    rangeStart: rows.length === 0 ? 0 : start + 1,
    rangeEnd: Math.min(start + pageSize, rows.length),
    isPreviousDisabled: safePageIndex <= 0,
    isNextDisabled: safePageIndex >= pageCount - 1,
    setPageSize: (size: number) => {
      setPageSize(size)
      setPage({ index: 0, resetKey })
    },
    previousPage: () => setPage({ index: Math.max(safePageIndex - 1, 0), resetKey }),
    nextPage: () =>
      setPage({ index: Math.min(safePageIndex + 1, pageCount - 1), resetKey }),
  }
}
