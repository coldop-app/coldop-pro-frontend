/** Sentinel books id for company-level potato-trading finances. */
export const COMPANY_BOOKS_ID = 'company'

export function isCompanyBooks(booksId: string): boolean {
  return booksId === COMPANY_BOOKS_ID
}
