---
id: unreleased/sentry-environment
domain: monitoring
classification: migration
---

# Name the Sentry and Langfuse environment apart from NODE_ENV

## Goal

The API files its Sentry and Langfuse events under `SENTRY_ENVIRONMENT`, and under `NODE_ENV` when that variable is unset or empty.

## Why

The API gave `NODE_ENV` to Sentry and Langfuse as the environment. A pre-production runs with `NODE_ENV=production`, so its events were filed with the production ones. This was seen on a client project after Sentry was set up. `NODE_ENV` keeps its meaning for the runtime, and one optional variable names the deployment. One variable serves both tools: a deployment has one name, and two variables could disagree.

## Applies When

- `apps/api/src/instrument.ts` passes `environment: config.env` to Sentry or to the Langfuse span processor.

## Do Not Apply When

- The project has no `apps/api`.
- The API already names the Sentry and Langfuse environment with its own variable.
- The project removed both Sentry and Langfuse.

## Observable Gaps

1. **Env schema** — signal: no `SENTRY_ENVIRONMENT` in `apps/api/src/config/env.config.ts`. Add it as an optional string, and expose `config.deploymentEnvironment`, which falls back to `NODE_ENV` when the value is unset or empty. Add `env.config.spec.ts` from the reference. Done when: `pnpm --filter=<api> typecheck` passes and both cases of `env.config.spec.ts` pass.
2. **Environment sent** — signal: `environment: config.env` in `apps/api/src`. Replace it with `config.deploymentEnvironment` in `instrument.ts` and in `modules/ai/langfuse.service.ts`. Done when: `git grep -n "environment: config.env" apps/api/src` returns nothing.
3. **Example env** — signal: no `SENTRY_ENVIRONMENT` in `apps/api/.env.example`. Add it, empty. Done when: the line is there.
4. **Deployments** — signal: an environment other than production runs with `NODE_ENV=production`. Ask the human to set `SENTRY_ENVIRONMENT` on it, for example `staging`: lowercase letters, digits, `-` and `_`, 40 characters at most, not starting with `langfuse`. Done when: the human confirms the variable is set, or says it is not needed.

## Out of Scope

- The frontends.
- `NODE_ENV` itself, and what else reads it.
- Sentry alert rules and saved searches that filter on the old environment name.

## Reference Paths

- `apps/api/src/config/env.config.ts` — **adapt**
- `apps/api/src/config/env.config.spec.ts` — **adapt**
- `apps/api/src/instrument.ts` — **adapt**
- `apps/api/src/modules/ai/langfuse.service.ts` — **adapt**
- `apps/api/.env.example` — **adapt**
- `apps/documentation/src/content/docs/core-features/2_monitoring.mdx` — **adapt**
- `apps/documentation/src/content/docs/core-features/4_ai.mdx` — **adapt**

## Validation

- `pnpm lint` and `pnpm typecheck` pass.
- `pnpm --filter=<api> test src/config/env.config.spec.ts` passes.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/sentry-environment --applied`.
