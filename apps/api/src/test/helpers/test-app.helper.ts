// TEST UTILS
//
// Test data comes from the module factories (`<module>.factory.ts`) and createUserData.
// These helpers are for app setup/teardown and request helpers only.
// Arrange-Act-Assert pattern should be followed in all test files.

import type { INestApplication, ModuleMetadata } from '@nestjs/common'
import type { NestExpressApplication } from '@nestjs/platform-express'
import type { BetterAuthSession } from '../../modules/auth/auth.config'
import { MikroORM } from '@mikro-orm/core'
import { MikroOrmModule } from '@mikro-orm/nestjs'
import { StandardSchemaSerializerInterceptor, StandardSchemaValidationPipe } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Test } from '@nestjs/testing'
import express from 'express'
import { Account, Session, User, Verification } from '../../modules/auth/auth.entity'
import {
  createMockAuthHandle,
  createTestAuthModule,
  testSessionMiddleware,
} from './test-auth.helper'

// ============================================================
// Test App Context
// ============================================================

export interface TestAppContext {
  app: INestApplication
  orm: MikroORM
  /** Configure auth session for tests that share one session on the mock handle */
  setSession: (session: BetterAuthSession) => void
  clearSession: () => void
}

interface InitializeTestAppOptions {
  orm: MikroORM
}

function registerMiddleware(app: INestApplication, middleware: express.RequestHandler): void {
  app.use(middleware)
}

/**
 * Initializes a NestJS application on the test's own database.
 * Auth uses @thallesp/nestjs-better-auth with a mocked auth.api.getSession
 * (AuthGuard reads session from module options, not AuthService).
 *
 * @param options The options for the test application
 * @returns An object containing the app, ORM, and setSession/clearSession functions
 */
export async function initializeTestApp(
  options: InitializeTestAppOptions,
  metadata: ModuleMetadata,
): Promise<TestAppContext> {
  try {
    // Use test ORM config (entities as classes) to avoid require() on .ts paths → SyntaxError.
    // One DB per test (isolation), copied from the run's template: config comes from test-db.helper (contextName there is for the test ORM only).
    // Nest uses contextName: undefined so MikroOrmModule registers the default EntityManager token (UserService/repos inject EntityManager); named tokens are only for multi-connection apps.
    const testOrmOptions = {
      ...options.orm.config.getAll(),
      contextName: undefined,
      pool: {
        min: 0,
        max: 1,
      },
    }
    const mikroOrmModule = await MikroOrmModule.forRoot(testOrmOptions)
    const mockAuth = createMockAuthHandle()
    const moduleBuilder = Test.createTestingModule({
      imports: [
        mikroOrmModule,
        MikroOrmModule.forFeature([User, Session, Account, Verification]),
        createTestAuthModule(mockAuth),
        ...(metadata.imports ?? []),
      ],
      controllers: [...(metadata.controllers ?? [])],
    })

    if (metadata.providers) {
      for (const provider of metadata.providers) {
        if (
          provider &&
          typeof provider === 'object' &&
          'provide' in provider &&
          'useValue' in provider
        ) {
          moduleBuilder.overrideProvider(provider.provide).useValue(provider.useValue)
        }
      }
    }

    const moduleFixture = await moduleBuilder.compile()

    const { setSession, clearSession } = mockAuth

    // Create the application
    const app = moduleFixture.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    })
    app.set('query parser', 'extended')

    app.useGlobalPipes(new StandardSchemaValidationPipe())
    app.useGlobalInterceptors(new StandardSchemaSerializerInterceptor(app.get(Reflector)))

    registerMiddleware(app, testSessionMiddleware)

    // Body parsing: AuthModule is disableControllers in tests (no lib parsers),
    // so re-add JSON parsing here. Skip /api/auth if a real handler is ever mounted.
    const jsonBodyParser: express.RequestHandler = (req, res, next) => {
      if (req.originalUrl.startsWith('/auth') || req.originalUrl.startsWith('/api/auth')) {
        return next()
      }
      express.json({ limit: '50mb' })(req, res, next)
    }

    registerMiddleware(app, jsonBodyParser)
    app.enableCors({
      origin: '*',
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
      credentials: true,
    })

    await app.init()

    return {
      orm: options.orm,
      app,
      setSession,
      clearSession,
    }
  } catch (error) {
    console.error('Error during test app initialization:', error)
    throw error
  }
}
// ============================================================
// Cleanup helpers
// ============================================================

/**
 * Closes the app. The test ORM and its database are cleaned up by cleanupTestOrm (test.e2e-setup.ts).
 * @param context The test app context
 */
export async function closeTestApp(context: TestAppContext): Promise<void> {
  if (!context) {
    console.warn('closeTestApp called with null context')
    return
  }

  try {
    await context.app.close()
  } catch (error: unknown) {
    // Ignore "Connection is closed" errors from Redis as they're expected during cleanup
    // This happens when BullMQ closes Redis connections during app.close()
    if (error instanceof Error && error.message.includes('Connection is closed')) {
      return
    }
    console.error('Error during test app cleanup:', error)
    // Continue cleanup even if there are errors
  }
}
