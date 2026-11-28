export interface PageQuery {
  page: number
  perPage: number
  skip: number
  take: number
}

/**
 * Parse ?page=&perPage= into safe Prisma skip/take values.
 * perPage is capped to avoid unbounded queries (perf pass — task 10.6).
 */
export function parsePage(query: Record<string, any>, maxPerPage = 50): PageQuery {
  const page = Math.max(1, Number.parseInt(String(query.page ?? '1'), 10) || 1)
  const perPage = Math.min(
    maxPerPage,
    Math.max(1, Number.parseInt(String(query.perPage ?? query.per_page ?? '20'), 10) || 20)
  )
  return { page, perPage, skip: (page - 1) * perPage, take: perPage }
}

/** Consistent pagination envelope used by every list endpoint. */
export function pageEnvelope<T>(items: T[], total: number, p: PageQuery) {
  return {
    items,
    total,
    page: p.page,
    perPage: p.perPage,
    totalPages: Math.max(1, Math.ceil(total / p.perPage))
  }
}
