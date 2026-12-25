---
id: unreleased/api-json-sort-filter
domain: api
classification: breaking-manual
requires:
  - unreleased/openapi-export-without-server
  - unreleased/api-nestjs-12-esm
  - unreleased/tooling-vite-plus
---

# Send `sort` and `filter` as JSON query parameters

## Goal

List routes read `sort` and `filter` as JSON lists of objects, the OpenAPI document declares them `content: application/json`, and `packages/openapi-generator` has no preprocess step.

## Why

The API documented `sort` and `filter` as strings with a made-up `format: 'sort' | 'filter'` and an `items` schema. That is not valid OpenAPI. Three hand-written pieces kept it working: an `override` in the API schemas, a preprocess script that rewrote the document before generation, and a global `requestValidator` that joined the lists back into `prop:dir,prop:dir` strings. It silently dropped a string written by hand, and a filter value could not contain `:` or `;`.

OpenAPI's standard way to put a list of objects in a query parameter is `content: application/json`. The API schema now describes exactly what it parses. The generated types stay the same (`Array<{ property, rule, value }>`), so the front calls do not change. Only one generic serializer remains in the client: hey-api's own serializer rejects lists of objects.

The wire format changes: `?sort=createdAt:desc` becomes `?sort=[{"property":"createdAt","direction":"desc"}]` (URL-encoded). The old format now gets a 400. A sort item needs an explicit direction.

## Applies When

- The OpenAPI document is built without `describeJsonQueryParameters` (in `apps/api/src/openapi.ts`, or `main.ts` before `unreleased/openapi-export-without-server`).
- `packages/openapi-generator/preprocess/` exists, or `packages/openapi-generator/index.ts` sets a `requestValidator`.

## Do Not Apply When

- A client the project does not generate (mobile app, partner, script) sends `sort` or `filter` in the old string format and cannot switch in the same release. A human decides first.
- `packages/openapi-generator/preprocess/index.js` holds transforms other than the sort/filter one. A human decides where they go first.

## Observable Gaps

1. **API helpers** — signal: `queryItemsSchema` or `format: 'sort'` under `apps/api/src/common/http/`. Copy `sorting.ts`, `filtering.ts` and `json-query.ts`. Remove `queryItemsSchema` and `stripTitles` from `openapi.ts`. Done when: `git grep -n "queryItemsSchema\|format: 'sort'\|format: 'filter'" apps/api/src` returns nothing.
2. **Contracts** — signal: `createSortingQueryStringSchema(` or `createFilterQueryStringSchema(` in `apps/api/src/modules`. Rename the calls to `createSortingQuerySchema` and `createFilterQuerySchema`. Keep each module's own key lists. Done when: `pnpm check` passes.
3. **OpenAPI document** — signal: no `describeJsonQueryParameters` in `apps/api/src/openapi.ts`. Call it after `addRegisteredSchemas`. Done when: in `packages/openapi-generator/tmp/openapi.json`, every `sort` and `filter` parameter has `content.application/json` and no `schema`.
4. **Generator** — signal: a `preprocess` script or `openapi.raw.json` in `packages/openapi-generator/package.json`. Delete `preprocess/` and export straight to `tmp/openapi.json`. Add `client-config.ts`, set `runtimeConfigPath: '../client-config'` on the `@hey-api/client-fetch` plugin, and list `client-config.ts` as an `entry` of `packages/openapi-generator` in `knip.json`. Done when: `pnpm generate` succeeds and `client/client.gen.ts` calls `createClientConfig`.
5. **Client entry** — signal: `requestValidator`, `SortingToString` or `FiltersToString` in `packages/openapi-generator/index.ts`. Copy the reference. Done when: `git grep -n "SortingToString\|FiltersToString" apps packages` returns nothing.
6. **Front types** — signal: a front imports a removed generated type: `*SortArray`, `*SortItem`, `*FilterArray`, `*FilterItem`, `SortingQueryStringSchema` or `FilterQueryStringSchema`. Use the route's query type instead, for example `NonNullable<PublicPostControllerGetPostsData['query']>['filter']`. Done when: `pnpm check` passes.

## Out of Scope

- The services' filter logic and their `buildOrderBy` calls.
- The generated client: regenerate it, never edit it.
- Other query parameters: they keep hey-api's default serializer.

## Reference Paths

- `apps/api/src/common/http/sorting.ts` — **copy**
- `apps/api/src/common/http/filtering.ts` — **copy**
- `apps/api/src/common/http/json-query.ts` — **copy**
- `apps/api/src/common/http/openapi.ts` — **adapt**
- `apps/api/src/openapi.ts` — **adapt**
- `packages/openapi-generator/client-config.ts` — **copy**
- `packages/openapi-generator/index.ts` — **copy**
- `packages/openapi-generator/openapi-ts.config.ts` — **adapt**
- `packages/openapi-generator/package.json` — **adapt**
- `knip.json` — **adapt**
- `apps/documentation/src/content/docs/guides/generating-types.mdx` — **adapt**

## Validation

- `pnpm generate` succeeds, and `client/sdk.gen.ts` has no `querySerializer` for `sort` or `filter`.
- `pnpm check` passes.
- `pnpm test` passes.
- In a browser, a list page with a filter and a sort shows the right items, and the request sends `sort=` and `filter=` as JSON.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/api-json-sort-filter --applied`.
