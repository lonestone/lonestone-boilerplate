import type { INestApplication } from '@nestjs/common'
import type { OpenAPIObject } from '@nestjs/swagger'
import { createOpenApiDocument } from '@lonestone/nzoth/server'
import { DocumentBuilder } from '@nestjs/swagger'

export const API_PREFIX = '/api'

/**
 * Builds the OpenAPI document of the API.
 * main.ts serves it on /api/docs.json in development, and openapi-export.ts writes it to a file.
 */
export function createApiOpenApiDocument(app: INestApplication): OpenAPIObject {
  const swaggerConfig = new DocumentBuilder()
    .setOpenAPIVersion('3.1.0')
    .setTitle('Lonestone API')
    .setDescription('The Lonestone API description')
    .setVersion('1.0')
    .addTag('@lonestone')
    .build()

  return createOpenApiDocument(app, swaggerConfig)
}
