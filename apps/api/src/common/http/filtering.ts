import { z } from 'zod'
import { jsonQuery } from './json-query'

export enum FilterRule {
  EQUALS = 'eq',
  NOT_EQUALS = 'neq',
  GREATER_THAN = 'gt',
  GREATER_THAN_OR_EQUALS = 'gte',
  LESS_THAN = 'lt',
  LESS_THAN_OR_EQUALS = 'lte',
  LIKE = 'like',
  NOT_LIKE = 'nlike',
  IN = 'in',
  NOT_IN = 'nin',
  IS_NULL = 'isnull',
  IS_NOT_NULL = 'isnotnull',
}

const VALUELESS_RULES: ReadonlySet<FilterRule> = new Set([
  FilterRule.IS_NULL,
  FilterRule.IS_NOT_NULL,
])

/**
 * `filter` query parameter: a list of `{ property, rule, value }`. `isnull` and `isnotnull` take no value.
 * Sent as JSON: `?filter=[{"property":"title","rule":"like","value":"John"}]`.
 */
export function createFilterQuerySchema<T extends readonly [string, ...string[]]>(
  availableFilteringKeys: T,
) {
  return jsonQuery(
    z.array(
      z
        .object({
          property: z.enum(availableFilteringKeys),
          rule: z.enum(FilterRule),
          value: z.string().optional(),
        })
        .refine((item) => VALUELESS_RULES.has(item.rule) === (item.value === undefined), {
          message: 'isnull and isnotnull take no value; every other rule needs one',
        }),
    ),
  )
    .optional()
    .meta({ description: 'Filters. All of them must match.' })
}
