---
id: unreleased/release-every-package-version
domain: ci
classification: migration
requires:
  - v1.1.0/adopt-release-please
---

# Release every package with the project version

## Goal

The Release PR sets the project version in the `package.json` of every app and package, not only in the root one.

## Why

release-please only updated the root `package.json`. The API reads its own `package.json` to name its release in Sentry, and `pnpm run start` prints that version at startup. Both stayed at `0.0.1` whatever was deployed, so an error could not be linked to a release.

Two globs in the config were preferred to one entry per package: an app added or removed later needs no change in the config.

## Applies When

- `release-please-config.json` exists, and its `extra-files` do not cover `apps/*/package.json` and `packages/*/package.json`.

## Do Not Apply When

- The project stays without versions.
- The project gives its packages their own versions, for example to publish them.

## Observable Gaps

1. **Release config** — signal: `rg "(apps|packages)/\*/package.json" release-please-config.json` prints fewer than two lines. Add the missing `glob` entries from the reference `release-please-config.json` to `extra-files`. Do not copy the `.boilerstone/cli/package.json` entry: only the boilerplate has that package. Done when: the command prints two lines.
2. **Current versions** — signal: a `package.json` in `apps/*` or `packages/*` has no `version`, or not the one in `.release-please-manifest.json`. Set it to the manifest version. release-please updates the field, but never adds it. Done when: `grep '"version"' package.json apps/*/package.json packages/*/package.json` prints one line per file, all with the manifest version.
3. **Release guide** — signal: the project has the release page, and `rg "every app and package" apps/documentation/src/content/docs/references/1_release_and_versionning.mdx` has no match. Add the paragraph from the reference. Done when: the command matches.

## Out of Scope

- The project version itself. Do not bump it.
- Dependencies between workspace packages (`workspace:*`).

## Reference Paths

- `release-please-config.json` — **adapt**
- `apps/documentation/src/content/docs/references/1_release_and_versionning.mdx` — **adapt**

## Validation

- `pnpm install --frozen-lockfile` passes: the lockfile does not change.
- Later, on the next Release PR: the version changes in every `package.json`.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/release-every-package-version --applied`.
