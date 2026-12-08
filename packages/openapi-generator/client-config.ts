import type { CreateClientConfig } from './client/client.gen'
import { createQuerySerializer } from './client/client/utils.gen'

const serializeWithHeyApi = createQuerySerializer()

/** Lists of objects and objects: hey-api's serializer rejects them. */
function isStructured(value: unknown): value is object {
  if (typeof value !== 'object' || value === null || value instanceof Date) {
    return false
  }
  return !Array.isArray(value) || value.some((item) => typeof item === 'object')
}

/**
 * Sends structured values as JSON (`?sort=[{"property":"title","direction":"asc"}]`), as the API's
 * `jsonQuery()` parameters expect. The OpenAPI document declares them `content: application/json`.
 * Every other value goes through hey-api's own serializer.
 */
function serializeQuery(query: Record<string, unknown>): string {
  const plain: Record<string, unknown> = {}
  const json = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (isStructured(value)) {
      json.append(key, JSON.stringify(value))
    } else {
      plain[key] = value
    }
  }
  return [serializeWithHeyApi(plain), json.toString()].filter(Boolean).join('&')
}

export const createClientConfig: CreateClientConfig = (config) => ({
  ...config,
  querySerializer: serializeQuery,
})
