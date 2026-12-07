import fs from 'node:fs'
import path from 'node:path'

/**
 * Preprocess the OpenAPI spec to add dynamic filter/sort arrays
 * The OpenAPI from Nzoth will have the sort and filter parameters as strings with items schema, we need to convert them to arrays for client strong typing
 * It'll then be converted back to correctly formatted strings before being sent to the server (See index.ts at root of the package)
 * Nzoth will handle the backend verification of the sort and filter strings
 */
function transformSpec(spec) {
  spec.components = spec.components || {}
  spec.components.schemas = spec.components.schemas || {}

  for (const [, pathObj] of Object.entries(spec.paths || {})) {
    for (const [, op] of Object.entries(pathObj || {})) {
      const parameters = op.parameters || []
      op.parameters = parameters.map((param) => {
        // Only process sort and filter schemas
        if (
          param.in === 'query' &&
          param.schema?.type === 'string' &&
          param.schema.items &&
          param.schema.items.type === 'object' &&
          (param.name.includes('sort') || param.name.includes('filter')) &&
          (param.schema?.format === 'filter' || param.schema?.format === 'sort')
        ) {
          const item = param.schema.items
          const baseName = `${op.operationId}_${param.name}`

          // Create a unique component name for the item
          const itemName = `${baseName}Item`
          const arrName = `${baseName}Array`

          // Add item schema
          spec.components.schemas[itemName] = {
            type: 'object',
            properties: item.properties,
            required: item.required,
            additionalProperties: item.additionalProperties ?? false,
          }

          // Add array schema
          spec.components.schemas[arrName] = {
            type: 'array',
            items: { $ref: `#/components/schemas/${itemName}` },
          }

          // Replace the inline schema with a $ref
          return {
            ...param,
            schema: {
              $ref: `#/components/schemas/${arrName}`,
            },
            style: 'form',
            explode: false,
          }
        }

        // No transform
        return param
      })
    }
  }

  return spec
}

function main() {
  // Written by `pnpm export`, which builds the document from the API modules
  const input = path.resolve('tmp', 'openapi.raw.json')
  const output = path.resolve('tmp', 'openapi.json')
  if (!fs.existsSync(input)) {
    throw new Error(`${input} is missing: run \`pnpm generate\`, which exports it first`)
  }
  const spec = transformSpec(JSON.parse(fs.readFileSync(input, 'utf8')))

  fs.writeFileSync(output, JSON.stringify(spec, null, 2))
  // oxlint-disable-next-line no-console
  console.log('✔ OpenAPI spec transformed with dynamic filter/sort arrays')
}

main()
