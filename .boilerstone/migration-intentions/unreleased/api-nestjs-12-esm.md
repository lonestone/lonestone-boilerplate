---
id: unreleased/api-nestjs-12-esm
domain: api
classification: breaking-manual
---

# Run the API on NestJS 12 as ESM, built with Vite

## Goal

The API runs on stable NestJS 12.6 as an ES module, validates and documents routes with Nest's built-in Standard Schema support instead of `@lonestone/nzoth`, and builds, runs in dev and tests through one Vite + SWC config.

## Why

NestJS 12 packages are ESM-only, so the API package becomes `"type": "module"`. Nest 12 also ships Standard Schema support: a validation pipe, a serializer interceptor, a `schema` option on `@Body` / `@Param` / `@Query`, and `standardSchema` on Swagger response decorators. That covers what `@lonestone/nzoth` provided, so the API drops it.

Build, dev and tests share one Vite config, and Vitest already depended on Vite. Vite's own compiler, Oxc, writes the decorator metadata that Nest's dependency injection and MikroORM read, so SWC is gone. For a class type, Oxc writes the class like tsc does; a type that only exists at compile time (an interface, a `z.infer` type) becomes `Object`, as it already did at runtime with SWC. The MikroORM CLI loads the TypeScript sources through the Oxc loader `@oxc-node/core` instead of `@swc-node/register`. Vite emits one file per module (`preserveModules`), migrations included: a single bundle would rename clashing class names (`Post` becomes `Post$1`), which renames MikroORM entities and OpenAPI schemas. A Nest CLI Rspack build was tried first and dropped: it needed custom externals for the hoisted pnpm layout and a hand-built migrations list.

In dev, `vite-node --watch` re-runs `main.ts` in the same process instead of restarting it. `main.ts` therefore closes the app before each re-run and initializes telemetry only once. Without that, the dev server keeps serving the old code and logs `EADDRINUSE`.

The image still applies migrations with `pnpm db:migrate:up` and the `MIKRO_ORM_CLI_*` variables from `v1.2.0/api-image-mikro-orm-prefer-ts`. The MikroORM CLI loads `dist/modules/db/db.config.js`, so the build lists `db.config.ts` as an entry: a module nothing imports by default would lose its default export.

## Applies When

- The project has `apps/api` and `@nestjs/core` is 11.x in `apps/api/package.json`. Being on Nest 11 is the starting state, not a skip reason.
- `apps/api/package.json` has no `"type": "module"`, or still depends on `@lonestone/nzoth`, or its `build` script is `nest build`.

## Do Not Apply When

- The project has no API app.
- The API depends on a Nest package with no Nest 12 release and no peer range that accepts 12 (check `npm view <pkg> peerDependencies`). Stop and list the blockers.
- The API relies on CommonJS-only runtime behavior (`require()` of local files, `__dirname` without `import.meta.dirname`, CJS-only plugins). Stop and ask.
- A human reviewed this intention and decided to stay on Nest 11. Record as skipped with that reason.

## Observable Gaps

Work gap by gap. Skip example modules the project removed. Keep business logic as is: only decorators, imports and config move.

1. **Dependencies and ESM** — signal: `apps/api/package.json` has `@nestjs/core` 11.x, no `"type": "module"`, or lists `@lonestone/nzoth`.
   Align the Nest pins (`@nestjs/*` 12.6.x, `@nestjs/config` / `swagger` 12.1.x, `cli` / `schematics` 12.0.x), `@amplication/opentelemetry-nestjs` 7, `@mikro-orm/nestjs` 7.1, `express` 5 and `nestjs-pino` 5 with the staged reference. If the project pins `zod` to `~4.3` for nzoth, lift the pin. Register `SentryGlobalFilter` through a factory that passes `HttpAdapterHost.httpAdapter`, as the staged `app.module.ts` does: `@sentry/nestjs` 10 ships without decorator metadata, and Nest 12.6 warns about it at every start. Move every other `@nestjs/*` package the project uses to a release that accepts Nest 12 (for example `@nestjs/schedule` 12.0.x), or remove it if nothing imports it: the reference dropped `@nestjs/schedule` for that reason. Add `"type": "module"`. Remove `@lonestone/nzoth` from every app. In `pnpm-workspace.yaml`, remove any `allowAny` on `@nestjs/*` and add only the scoped `@sentry/nestjs>@nestjs/*` exception.
   Done when: `pnpm install` passes with `strictPeerDependencies: true` and `rg @lonestone/nzoth apps/*/package.json` returns nothing.

2. **TypeScript module settings** — signal: `apps/api/tsconfig.json` uses `"module": "nodenext"` or lacks `verbatimModuleSyntax`.
   Use `module: ESNext`, `moduleResolution: bundler`, `isolatedModules` and `verbatimModuleSyntax` like the staged reference. Convert type-only imports to `import type`.
   Done when: `pnpm --filter=api typecheck` passes.

3. **Validation, serialization and OpenAPI** — signal: `rg "@lonestone/nzoth" apps/api/src` returns matches (`TypedRoute`, `TypedBody`, `TypedParam`, `TypedQuery`, `registerSchema`).
   Register `StandardSchemaValidationPipe` and `StandardSchemaSerializerInterceptor` globally in `main.ts`. Replace each typed decorator with the Nest decorator plus `{ schema }`, `@SerializeOptions({ schema })` and `@ApiOkResponse({ standardSchema })`, following the staged posts and comments controllers. Copy `apps/api/src/common/http/`: its OpenAPI converter turns each `.meta({ title })` into a named component, as nzoth did, so the generated client keeps type names such as `CommentSchema`; its `sort` / `filter` helpers keep the `format` the OpenAPI generator turns into typed arrays. Swagger marks every named `@Query` as required, so add `@ApiQuery({ name, required: false })` for optional ones such as `sort` and `filter`. Declare path parameters the method does not read with `@ApiParam`. For a multipart route, replace `TypedMultipartBody(schema)` with `@Body({ schema })` and add `@ApiConsumes('multipart/form-data')`; keep `@MultipartFile`, which puts the file in the body before validation, as in the staged cover image routes. Replace each nzoth `registerSchema()` with the one from `common/http/openapi.ts`. Build the document with `SwaggerModule.createDocument(app, config, { standardSchemaConverter })`, then call `addRegisteredSchemas(document)`, where the project builds it: `apps/api/src/openapi.ts` once `unreleased/openapi-export-without-server` is applied, `main.ts` before. Set `app.set('query parser', 'extended')`, because Express 5 no longer expands nested query keys.
   Validation errors change shape. nzoth answered `{ statusCode, timestamp, path, errors }`, with the Zod issues in `errors`. Nest answers `{ statusCode, error, message }`, where `message` holds one `"field: reason"` string per issue. A response that fails its schema becomes a plain 500. Update any client, frontend form or test that reads `errors`.
   Done when: `rg @lonestone/nzoth apps/api/src` returns nothing, and after `pnpm generate` the frontend apps typecheck with no change to their imports.

4. **Entity discovery and snapshot name** — signal: `apps/api/src/modules/db/entities.ts` does not exist, or the migrations folder still has a `.snapshot-<dbName>.json`.
   Keep the folder globs in `db.config.ts` (`./dist/**/*.entity.js` and `./src/**/*.entity.ts`): the MikroORM CLI uses them, from the sources in dev and from `dist/` in the image. Copy `entities.ts`. Its `import.meta.glob` collects every class exported by a `*.entity.ts` file, and Vite turns it into static imports in dev, tests and the build. Pass it as `entities` and `entitiesTs` in `db.service.ts` and in the test ORM helpers. Under vite-node and Vitest, MikroORM cannot import `.ts` entity files by path, so code that runs through Vite needs class references. Never import `entities.ts` from `db.config.ts`, because the CLI does not run through Vite. The staged `db.config.ts` also sets `migrations.snapshotName: 'snapshot'`, so the snapshot no longer depends on the database name. In the same commit, `git mv` the project's `.snapshot-<dbName>.json` to `src/modules/db/migrations/snapshot.json`, or the next `db:migrate:create` runs without a snapshot.
   Done when: `dotenvx run -- npx mikro-orm migration:check` in `apps/api` reports the schema as up to date, no `.snapshot-*.json` remains, and the API boots and serves a route that reads the database.

5. **Build, dev and tests on Vite** — signal: `apps/api/package.json` runs `nest build` / `nest start`, or `apps/api/vitest.config.ts` exists.
   Replace it with the staged `apps/api/vite.config.ts`. Keep the project's own test settings when you move them, such as `forceRerunTriggers` and the e2e project's `isolate: false`. Adopt the `build`, `start`, `dev`, `test` and `test:changed` scripts. If the project has the `openapi:export` script, run `src/openapi-export.ts` with `vite-node` instead of `node -r @swc-node/register`, as in the staged script. Copy the reload hook and the one-time telemetry guard from the staged `main.ts`. Remove `@nestjs/cli`, `@nestjs/schematics` and `nest-cli.json`, and their `ignoreDependencies` entries in `knip.json`: nothing builds or runs through the Nest CLI any more. Delete `.swcrc`, and remove `@swc/cli`, `@swc/core`, `unplugin-swc` and `@swc-node/register` from `apps/api/package.json`. Add `@oxc-node/core` as a devDependency: the MikroORM CLI picks it up on its own. In `src/modules/auth/auth.cli.mts`, replace `require('@swc-node/register')` and the `require()` of `.ts` files with `createImporter` from `@oxc-node/core/importer`, as in the staged file: on Node below 26.2 the Oxc register hook cannot `require()` a decorated ES module.
   Done when: `pnpm --filter=api build` emits one file per module, including `dist/main.js`, `dist/modules/db/db.config.js` (with its default export) and `dist/modules/db/migrations/*.js`; `pnpm --filter=api test` passes; `dotenvx run -- npx mikro-orm debug` in `apps/api` reports TypeScript support enabled (oxc); `pnpm --filter=api auth:generate` finishes without error; `pnpm generate` leaves the client unchanged; and editing a controller twice while `pnpm --filter=api dev` runs serves the new code both times without `EADDRINUSE`.

## Out of Scope

- Upgrading `@sentry/nestjs` to 11. It keeps a scoped peer exception for now.
- Sentry's automatic tracing under ESM. Sentry documents an `--import` preload for ES modules. `start` has none, and `initialiazeTelemetry()` runs after the app's imports, so HTTP and database spans may be missing. Error capture goes through `SentryGlobalFilter` and does not depend on the preload. Neither was checked against a real DSN.
- The schema-drift check in `src/test/setup/test.global-setup.ts`. Adopt it separately if wanted.
- The Better Auth integration. `v1.3.0/01-nestjs-better-auth` covers it and must have run first: the staged controllers use its `@AllowAnonymous()`, `@OptionalAuth()` and `Session`.
- Entities, services, business queries and migration files themselves.
- Frontend apps beyond removing `@lonestone/nzoth`: replace a `FilterRule` value such as `FilterRule.LIKE` with its string, `'like'`.

## Reference Paths

- `apps/api/package.json` — **adapt**
- `pnpm-workspace.yaml` — **adapt**
- `apps/api/tsconfig.json` — **adapt**
- `apps/api/vite.config.ts` — **adapt**
- `apps/api/src/main.ts` — **adapt**
- `apps/api/src/modules/auth/auth.cli.mts` — **adapt**
- `apps/api/src/common/http/` — **copy**
- `apps/api/src/modules/db/db.config.ts` — **adapt**
- `apps/api/src/modules/db/db.service.ts` — **adapt**
- `apps/api/src/modules/db/entities.ts` — **copy**
- `apps/api/src/modules/example/posts/posts.controller.ts` — **adapt**
- `apps/api/src/modules/example/comments/comments.controller.ts` — **adapt**

## Validation

- `pnpm install` passes with strict peer dependencies.
- `pnpm typecheck` and `pnpm lint` pass.
- `pnpm --filter=api test` passes.
- `pnpm --filter=api build` emits `dist/main.js`, `dist/modules/db/db.config.js` and the compiled migrations.
- `docker build -f apps/api/Dockerfile .` succeeds, and the image applies all migrations on an empty Postgres, then `/api/` returns 200.
- `pnpm generate` still produces the frontend clients without type errors.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/api-nestjs-12-esm --applied` after validation passes, or record it as skipped with a reason. The id stays `unreleased/…` until the boilerplate release promotes it.
