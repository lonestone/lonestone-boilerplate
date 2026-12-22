import {
  Logger as NestLogger,
  StandardSchemaSerializerInterceptor,
  StandardSchemaValidationPipe,
} from '@nestjs/common'
import { NestFactory, Reflector } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { apiReference } from '@scalar/nestjs-api-reference'
import express from 'express'
import { Logger, LoggerErrorInterceptor } from 'nestjs-pino'
import { AppModule } from './app.module'
import { config } from './config/env.config'
import { initialiazeTelemetry } from './instrument'
import { API_PREFIX, createApiOpenApiDocument } from './openapi'

async function bootstrap() {
  // Initialize telemetry once: in dev, vite-node re-runs this file in the same process
  // on every change, and Sentry and OpenTelemetry register global state.
  if (!import.meta.hot?.data.telemetryInitialized) {
    initialiazeTelemetry()
    if (import.meta.hot) import.meta.hot.data.telemetryInitialized = true
  }

  // bodyParser must be false so Better Auth (@thallesp/nestjs-better-auth) can
  // handle the raw body on /api/auth and re-add JSON parsers for other routes.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    // By default Nest exits the process when the app fails to start. In dev that process also
    // runs the vite-node watcher, so an error must not end it: bootstrap() rejects instead.
    abortOnError: !import.meta.hot,
  })
  // Free the port and the database pool before vite-node re-runs this file.
  import.meta.hot?.on('vite:beforeFullReload', () => app.close())

  // Use Pino logger
  app.useLogger(app.get(Logger))

  // Adding error details to the logs
  // https://github.com/iamolegga/nestjs-pino?tab=readme-ov-file#expose-stack-trace-and-error-class-in-err-property
  app.useGlobalInterceptors(
    new LoggerErrorInterceptor(),
    new StandardSchemaSerializerInterceptor(app.get(Reflector)),
  )
  app.useGlobalPipes(new StandardSchemaValidationPipe())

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

bootstrap().catch((error: unknown) => {
  if (!import.meta.hot) throw error
  // Dev only: keep the watcher alive, and start again on the next saved change.
  // Nest logs dependency errors itself, but not those of lifecycle hooks or listen(): keep the stack.
  new NestLogger('Bootstrap').error(
    'The API did not start. Waiting for a change.',
    error instanceof Error ? error.stack : String(error),
  )
})
