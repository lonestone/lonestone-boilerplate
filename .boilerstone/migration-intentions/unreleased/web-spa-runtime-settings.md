---
id: unreleased/web-spa-runtime-settings
domain: frontend
classification: migration
---

# Serve the web-spa settings from an uncached file

## Goal

A changed `VITE_*` variable reaches visitors after a redeploy, even behind a CDN or with a warm browser cache. The container writes `/runtime-settings.js` when it starts, nginx never caches it, and the app reads its settings from it.

## Why

The container used to replace `%VITE_*%` placeholders inside the built JS files. Those files have a hashed name that does not change when a variable changes, and nginx served them with `max-age=31536000`. A CDN (Cloudflare) and browsers kept the old value after a variable change and a redeploy. On a client project, a Sentry DSN was set and the container restarted, but the served file still held an empty DSN. A separate settings file, served with `no-store`, cannot go stale.

## Applies When

- `apps/web-spa/docker-entrypoint.sh` replaces `%VITE_*%` placeholders with `sed`.
- `apps/web-spa/nginx.conf` serves `.js` files with `max-age=31536000` and has no rule for `/runtime-settings.js`.

## Do Not Apply When

- The project has no `apps/web-spa`.
- The project serves its SPA without nginx and has its own way to inject settings.

## Observable Gaps

1. **Settings module** — signal: no `apps/web-spa/app/lib/runtime-settings.ts`. Add it from the reference. Keep the project's own setting names in `RUNTIME_SETTING_NAMES`. Done when: the file exports `readRuntimeSetting`, and `window.ENV` is typed.
2. **Direct reads** — signal: `import.meta.env.VITE_` in `apps/web-spa/app` (other than `VITE_APP_VERSION` or build-time flags). Read each one with `readRuntimeSetting('<NAME>')`. Done when: `git grep -n "import.meta.env.VITE_" apps/web-spa/app` shows only settings that are meant to be fixed at build time.
3. **Start script** — signal: `sed -i "s|%${var}%|` in `docker-entrypoint.sh`. Replace it with the script from the reference: it writes `/usr/share/nginx/html/runtime-settings.js`. List the same names as `RUNTIME_SETTING_NAMES`. Done when: `RUNTIME_SETTINGS_FILE=/tmp/x.js VITE_API_URL=a sh apps/web-spa/docker-entrypoint.sh` writes a file that sets `window.ENV`.
4. **Page loads the file** — signal: no `/runtime-settings.js` script in the `<head>` of `apps/web-spa/app/root.tsx`. Add `<script src="/runtime-settings.js" />` before everything else in `<head>`, and `apps/web-spa/public/runtime-settings.js` (`window.ENV = {}`) so `pnpm dev` does not answer 404. Done when: the built `index.html` lists the script before the app modules.
5. **nginx and Dockerfile** — signal: no `location = /runtime-settings.js` in `nginx.conf`. Add that rule with `Cache-Control "no-store"` and `location = /index.html` with `no-cache`. In the Dockerfile, remove the `ARG`/`ENV` lines for the `VITE_*` settings that change per environment (for example `VITE_API_URL`), and copy the script as `/docker-entrypoint.d/99-write-runtime-settings.sh`. Then remove the same `--build-arg` flags from the project's CI and deploy scripts, and set each variable on the running container (Dokploy environment variables, `docker run -e`): a build argument no longer has any effect. Done when: a built container answers `/runtime-settings.js` with `Cache-Control: no-store` and `/index.html` with `no-cache`.
6. **Tests** — signal: no `apps/web-spa/app/lib/docker-entrypoint.spec.ts`. Add vitest to web-spa (`vitest.config.ts`, `test` scripts) and the spec from the reference (it runs the start script and checks the file it writes). The staged files use Vite+. If the project has not applied `unreleased/tooling-vite-plus`, import from `vitest` and `vitest/config` instead of `vite-plus/test` and `vite-plus`, and run `vitest run` instead of `vp test run`. Done when: `pnpm --filter <web-spa> test` passes.
7. **Docs** — signal: `%VITE_` in `apps/web-spa/README.md`. Rewrite its environment variables and Docker sections from the reference, and add the "Public settings of `web-spa`" section to the release reference. Done when: `git grep -n "%VITE_"` returns nothing.

## Out of Scope

- `web-ssr`: it already writes `window.ENV` from its server.
- Settings that are compared at build time: they stay build arguments.
- Any secret: the file is public.

## Reference Paths

- `apps/web-spa/app/lib/runtime-settings.ts` — **adapt**
- `apps/web-spa/app/lib/docker-entrypoint.spec.ts` — **adapt**
- `apps/web-spa/vitest.config.ts` — **copy**
- `apps/web-spa/docker-entrypoint.sh` — **adapt**
- `apps/web-spa/public/runtime-settings.js` — **copy**
- `apps/web-spa/nginx.conf` — **adapt**
- `apps/web-spa/Dockerfile` — **adapt**
- `apps/web-spa/app/root.tsx` — **adapt**
- `apps/web-spa/README.md` — **adapt**
- `apps/documentation/src/content/docs/references/1_release_and_versionning.mdx` — **adapt**

## Validation

- `pnpm --filter <web-spa> test` and `pnpm check` pass (before `unreleased/tooling-vite-plus`: `pnpm --filter <web-spa> typecheck` and `pnpm lint`).
- Build the image, run it with `-e VITE_API_URL=https://x.example`, then `curl -si localhost/runtime-settings.js` shows `Cache-Control: no-store` and the value, and `curl -si localhost/index.html` shows `Cache-Control: no-cache`.
- Restart the container with another value: the same URL now returns the new value.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/web-spa-runtime-settings --applied`.
