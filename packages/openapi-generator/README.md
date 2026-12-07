# OpenAPI Generator

Generates the typed TypeScript client (types, Zod schemas, SDK) that the frontend apps use to call the API.

```bash
pnpm generate
```

It needs neither a running API nor a database: the API exports its OpenAPI document from its modules, then `@hey-api/openapi-ts` writes the client to `./client`. Commit the client.

How it works, and how to use the client: see the guide [Generating types and SDKs](../../apps/documentation/src/content/docs/guides/generating-types.mdx).
