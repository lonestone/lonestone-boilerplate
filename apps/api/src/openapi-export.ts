// Writes the OpenAPI document to a file, with no HTTP server and no database.
// Usage: pnpm --filter @boilerstone/api openapi:export <output-file>
//
// Nest's preview mode builds the module graph without running any provider
// factory or lifecycle hook: MikroORM never connects, Better Auth never starts.
// The document only needs the controllers and their decorators.
//
// The package script loads .env, then .env.example for the values .env lacks:
// env.config.ts validates every variable, and placeholders are enough here.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { API_PREFIX, createApiOpenApiDocument } from './openapi'

async function exportOpenApiDocument(): Promise<void> {
  const outputArg = process.argv[2]
  if (!outputArg) {
    throw new Error('Usage: openapi-export <output-file>')
  }
  const output = resolve(outputArg)

  const app = await NestFactory.create(AppModule, {
    preview: true,
    bodyParser: false,
    logger: ['error'],
  })
  app.setGlobalPrefix(API_PREFIX)

  const document = createApiOpenApiDocument(app)
  await app.close()

  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, JSON.stringify(document, null, 2))
}

exportOpenApiDocument().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
