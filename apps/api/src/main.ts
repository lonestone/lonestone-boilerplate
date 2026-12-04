import {
  ZodSerializationExceptionFilter,
  ZodValidationExceptionFilter,
} from '@lonestone/nzoth/server'
import { NestFactory } from '@nestjs/core'
import { apiReference } from '@scalar/nestjs-api-reference'
import * as express from 'express'
import { Logger, LoggerErrorInterceptor } from 'nestjs-pino'
import { AppModule } from './app.module'
import { config } from './config/env.config'
import { initialiazeTelemetry } from './instrument'
import { API_PREFIX, createApiOpenApiDocument } from './openapi'

async function bootstrap() {
  // Initialize telemetry
  initialiazeTelemetry()

  // bodyParser must be false so Better Auth (@thallesp/nestjs-better-auth) can
  // handle the raw body on /api/auth and re-add JSON parsers for other routes.
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    // Hold startup logs until Pino is in place, so they come out in the same
    // format as the rest (JSON outside development).
    bufferLogs: true,
  })

  // Use Pino logger
  app.useLogger(app.get(Logger))

  // Adding error details to the logs
  // https://github.com/iamolegga/nestjs-pino?tab=readme-ov-file#expose-stack-trace-and-error-class-in-err-property
  app.useGlobalInterceptors(new LoggerErrorInterceptor())

  // Registering custom exception filter for the Nzoth package
  app.useGlobalFilters(new ZodValidationExceptionFilter(), new ZodSerializationExceptionFilter())

  // Stripe webhooks need the raw body for signature verification.
  // AuthModule enables req.rawBody via bodyParser.rawBody; this early middleware
  // keeps express.raw for the webhook path when a Stripe handler is added.
  // The global AuthGuard also applies to that handler: mark it @AllowAnonymous().
  app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.originalUrl.startsWith(`${API_PREFIX}/stripe/webhook`)) {
      return express.raw({ type: 'application/json' })(req, res, next)
    }
    next()
  })

  app.enableCors({
    origin: config.betterAuth.trustedOrigins,
    credentials: true,
  })

  app.setGlobalPrefix(API_PREFIX)

  if (config.env === 'development') {
    const document = createApiOpenApiDocument(app)

    app.use(`${API_PREFIX}/docs.json`, (_: express.Request, res: express.Response) => {
      res.json(document)
    })

    app.use(
      `${API_PREFIX}/docs`,
      apiReference({
        url: `${API_PREFIX}/docs.json`,
      }),
    )
  }

  app.enableShutdownHooks()
  await app.listen(config.api.port)
}

bootstrap()
