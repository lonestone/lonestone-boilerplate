import { z } from 'zod'
import { jsonQuery } from './json-query'

/**
 * `sort` query parameter: a list of `{ property, direction }`, the first one sorts first.
 * Sent as JSON: `?sort=[{"property":"createdAt","direction":"desc"}]`.
 */
export function createSortingQuerySchema<T extends readonly [string, ...string[]]>(enabledKeys: T) {
  return jsonQuery(
    z.array(
      z.object({
        property: z.enum(enabledKeys),
        direction: z.enum(['asc', 'desc']),
      }),
    ),
  )
    .optional()
    .meta({ description: 'Sort order. The first item sorts first.' })
}
