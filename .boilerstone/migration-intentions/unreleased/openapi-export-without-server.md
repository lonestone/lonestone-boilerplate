---
id: unreleased/openapi-export-without-server
domain: tooling
classification: migration
---

# Generate the OpenAPI client without a running API

## Goal

`pnpm generate` builds the OpenAPI document from the API modules, with no HTTP server and no database, then generates the client as before.

## Why

The generator used to fetch `${API_URL}/docs.json`. So the API had to run, in development mode, with its database. Developers and agents lost time on it: wrong port, database down, or an API that started half-way and produced a client with missing routes. The document only depends on the controllers and their decorators. Nest's preview mode builds the module graph without running any provider, so the API can write the document to a file on its own. The client stays identical.

## Applies When

- `packages/openapi-generator/preprocess/index.js` fetches `${process.env.API_URL}/docs.json`.
- `apps/api/src/main.ts` builds the document with `createOpenApiDocument` and a `DocumentBuilder`.

## Do Not Apply When

- The project has no `packages/openapi-generator` (no web app).
- The project generates its client from a remote API it does not own.

## Observable Gaps

1. **Shared document builder** — signal: `new DocumentBuilder()` in `apps/api/src/main.ts`. Move it into `apps/api/src/openapi.ts` (`API_PREFIX`, `createApiOpenApiDocument`), and make `main.ts` use them. Keep the project's own title, description and tags. Done when: `main.ts` no longer imports `DocumentBuilder` and `/api/docs.json` still answers in development.
2. **Export script** — signal: no `apps/api/src/openapi-export.ts`, no `openapi:export` script in `apps/api/package.json`. Add both from the reference. Done when: `pnpm --filter @boilerstone/api openapi:export /tmp/x.json` writes a document with the API stopped and Postgres down.
3. **Generator scripts** — signal: `wait-on`, `node-fetch` or `dotenvx` in `packages/openapi-generator/package.json`. Align the `dev`, `export`, `preprocess` and `generate` scripts and the devDependencies with the reference. Done when: `pnpm generate` succeeds with the API stopped.
4. **Preprocess input** — signal: `fetch(` in `packages/openapi-generator/preprocess/index.js`. It now reads `tmp/openapi.raw.json`. Keep any project-specific transform in `transformSpec`. Done when: `pnpm generate` leaves `packages/openapi-generator/client` unchanged (`git diff --stat` empty) on a project whose client was up to date.
5. **Dead config** — signal: `packages/openapi-generator/.env.example`, `API_URL` written for the generator in `.boilerstone/cli/src/setup.ts` or listed in `scripts/worktree.ts`. Remove them, and the `cp` line in the root README. Done when: `git grep -n "openapi-generator/.env"` returns nothing.
6. **Ignored tmp folder** — signal: `./packages/openapi-generator/tmp` in `.gitignore`, or `packages/openapi-generator/tmp/openapi.json` tracked. Use `packages/openapi-generator/tmp/` and untrack the file. Done when: `git ls-files packages/openapi-generator/tmp` is empty.

## Out of Scope

- The generated client itself: never edit it by hand.
- The project's controllers, schemas and modules.
- The `openapi-ts.config.ts` plugins.
- Serving `/api/docs.json` in production: it stays closed.

## Reference Paths

- `apps/api/src/openapi.ts` — **adapt**
- `apps/api/src/openapi-export.ts` — **copy**
- `apps/api/src/main.ts` — **adapt**
- `apps/api/package.json` — **adapt**
- `packages/openapi-generator/package.json` — **adapt**
- `packages/openapi-generator/preprocess/index.js` — **adapt**
- `packages/openapi-generator/README.md` — **copy**
- `apps/documentation/src/content/docs/guides/generating-types.mdx` — **adapt**

## Validation

- With the API stopped and no database, `pnpm generate` succeeds.
- `git diff --stat packages/openapi-generator/client` is empty right after, if the client was up to date before.
- `pnpm --filter @boilerstone/api typecheck` and `pnpm lint` pass.
- In development, the API still serves `/api/docs.json`.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/openapi-export-without-server --applied`.
