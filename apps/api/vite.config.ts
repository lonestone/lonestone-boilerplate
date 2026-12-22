import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import dotenvx from '@dotenvx/dotenvx'
import { defineConfig } from 'vite-plus'

const apiRoot = import.meta.dirname
const migrationsDir = resolve(apiRoot, 'src/modules/db/migrations')
const seedersDir = resolve(apiRoot, 'src/seeders')

/** Every `.ts` file of a folder, as build entries: files loaded by path must exist in dist. */
const entriesOf = (dir: string): string[] =>
  readdirSync(dir)
    .filter((file) => file.endsWith('.ts'))
    .map((file) => resolve(dir, file))

/** An absolute glob with forward slashes: Vitest matches the triggers with picomatch, even on Windows. */
const projectGlob = (path: string): string => resolve(apiRoot, path).replaceAll('\\', '/')

const resolveAlias = {
  src: resolve(apiRoot, './src'),
}

export default defineConfig(({ mode }) => {
  // Tests run on the example values. Dev and start get `.env` from `dotenvx run`, so a missing
  // key fails the Zod validation in env.config.ts instead of falling back to an example value.
  if (mode === 'test') {
    dotenvx.config({ path: resolve(apiRoot, '.env.example') })
  }

  return {
    appType: 'custom',
    // Nest's dependency injection and MikroORM's ReflectMetadataProvider read the types that
    // emitDecoratorMetadata writes. Oxc, Vite's own compiler, emits them like tsc for classes.
    oxc: {
      decorator: {
        legacy: true,
        emitDecoratorMetadata: true,
      },
    },
    resolve: {
      alias: resolveAlias,
    },
    server: {
      fs: {
        strict: false,
      },
    },
    ssr: {
      target: 'node',
    },
    build: {
      ssr: true,
      sourcemap: true,
      minify: false,
      target: 'node24',
      outDir: 'dist',
      emptyOutDir: true,
      rolldownOptions: {
        // The MikroORM CLI in the image loads dist/modules/db/db.config.js (MIKRO_ORM_CLI_CONFIG)
        // and finds the migrations and seeders by folder (dist/modules/db/migrations, dist/seeders).
        // Nothing imports them, so only as entries do they reach dist, with their exports.
        input: [
          resolve(apiRoot, 'src/main.ts'),
          resolve(apiRoot, 'src/modules/db/db.config.ts'),
          ...entriesOf(migrationsDir),
          ...entriesOf(seedersDir),
        ],
        output: {
          format: 'es',
          // One file per module: a bundle renames clashing class names (Post becomes Post$1),
          // which would rename MikroORM entities and OpenAPI schemas.
          preserveModules: true,
          preserveModulesRoot: resolve(apiRoot, 'src'),
          entryFileNames: '[name].js',
        },
      },
    },
    test: {
      root: resolve(apiRoot, './src/test'),
      environment: 'node',
      pool: 'threads',
      globals: true,
      globalSetup: resolve(apiRoot, './src/test/setup/test.global-setup.ts'),
      // `--changed` follows the imports of the test files. It cannot see the setup files, the schema
      // built from every entity, the config nor the dependencies: a change to one of them runs every test.
      forceRerunTriggers: [
        projectGlob('package.json'),
        projectGlob('tsconfig.json'),
        projectGlob('vite.config.ts'),
        projectGlob('src/test/**'),
        projectGlob('src/**/*.entity.ts'),
        projectGlob('src/modules/db/**'),
        projectGlob('../../pnpm-lock.yaml'),
      ],
      // Since Vitest 5, inline projects inherit this config (plugins, alias, globals, environment).
      projects: [
        {
          test: {
            name: 'unit',
            include: ['../**/*.spec.ts'],
            setupFiles: [resolve(apiRoot, './src/test/setup/test.setup.ts')],
          },
        },
        {
          test: {
            name: 'e2e',
            // A worker loads the app modules once and reuses them for its next test files.
            // Each test still gets an emptied database and its own app (test.e2e-setup.ts).
            isolate: false,
            include: ['../**/*.e2e-spec.ts'],
            setupFiles: [
              resolve(apiRoot, './src/test/setup/test.setup.ts'),
              resolve(apiRoot, './src/test/setup/test.e2e-setup.ts'),
            ],
            // Container startup (PostgreSQL via testcontainers) can take >10s in CI
            hookTimeout: 60000,
          },
        },
      ],
    },
  }
})
