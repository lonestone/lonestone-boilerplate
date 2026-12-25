import type { OpenAPIObject, OperationObject } from '@nestjs/swagger'
import { z } from 'zod'

const JSON_QUERY = 'x-json-query'

/**
 * A query parameter that carries JSON, for values a query string cannot hold, such as a list of objects:
 * `?filter=[{"property":"title","rule":"like","value":"John"}]`.
 * The OpenAPI document declares it as `application/json` content, and the generated client sends it as JSON.
 */
export function jsonQuery<T extends z.ZodType>(schema: T) {
  return z
    .preprocess((value) => (typeof value === 'string' ? parseJson(value) : value), schema)
    .meta({ [JSON_QUERY]: true })
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value)
  } catch {
    // Left as is, so the schema rejects it with a 400.
    return value
  }
}

/** Declares every `jsonQuery()` parameter as `content: application/json`, the OpenAPI way to send JSON in a query parameter. */
export function describeJsonQueryParameters(document: OpenAPIObject): void {
  for (const pathItem of Object.values(document.paths)) {
    for (const operation of Object.values(pathItem) as OperationObject[]) {
      for (const parameter of operation.parameters ?? []) {
        if (!('schema' in parameter) || !parameter.schema || !(JSON_QUERY in parameter.schema)) {
          continue
        }
        const { [JSON_QUERY]: _, ...schema } = parameter.schema as Record<string, unknown>
        parameter.content = { 'application/json': { schema } }
        delete parameter.schema
      }
    }
  }
}
