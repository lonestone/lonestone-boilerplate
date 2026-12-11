---
id: unreleased/full-test-suites-only-in-ci
domain: ci
classification: migration
---

# Run the full test suites only in the CI, once, on the pull request

## Goal

Agents and developers run `pnpm test:changed` on their machine, never `pnpm test`. The CI runs every suite once, on the pull request, and no longer runs on `main` after a merge. The Release PR skips the heavy test jobs.

## Why

Several tasks ran the full suites on one machine at the same time. The machine slowed down until tasks timed out. The CI has runners built for this load, and it queues suites instead of stacking them. A full run on the machine also repeated the run the CI does anyway. A run on `main` after a merge repeated the run of the pull request.

GitHub cannot require a pull request to be up to date with `main` on a free account. So whoever merges checks it by hand.

## Applies When

- The project tracks the `ci` domain.
- `AGENTS.md` or the testing guide tells agents to run `pnpm test` before a pull request.
- Or `.github/workflows/ci.yml` runs on `push` to `main`.

## Do Not Apply When

- `.boilerstone/migration-intentions/` exists. This is the boilerplate repository, or a fork that publishes its own intentions. Record as skipped.
- A human decided that this project runs its tests on `main` too, or on its own machines. Record as skipped with that reason.

## Observable Gaps

1. **Local rule** — signal: `rg "pnpm test\b" AGENTS.md` shows an instruction to run the full suite before a pull request.
   Replace it with: run `pnpm test:changed` only, never `pnpm test`, because the CI runs the full suites on the pull request. Do the same in the project's testing guide, section "When to run what".
   Done when: no agent instruction asks for `pnpm test` on a machine other than the CI.

2. **No CI on main** — signal: `rg "branches: \[main\]" -B1 .github/workflows/ci.yml` shows a `push` trigger.
   Remove the `push` trigger of `ci.yml`, and of any other workflow that runs tests or checks. Keep `pull_request`. Keep the workflows that publish, deploy or build images on `main`. Update the `concurrency` group and its comment: only pull requests remain.
   Done when: `rg "^  push:" .github/workflows/ci.yml` returns nothing.

3. **Merge rule** — signal: the contributing guide does not tell the merger to check that the pull request is up to date with `main`.
   Add the rule where the project explains how to merge: before a merge, check that the pull request is up to date with `main`, and update the branch if it is not.
   Done when: the project's testing guide or contributing guide says so.

4. **Release PR** — signal: the test job in `ci.yml` has no condition on the `autorelease: pending` label, and the project uses release-please.
   Add `if: "${{ !contains(github.event.pull_request.labels.*.name, 'autorelease: pending') }}"` on the heaviest test jobs. A skipped job counts as a pass for a required check. Skip this gap if the project has no Release PR.
   Done when: `rg "autorelease: pending" .github/workflows/ci.yml` matches on the test job.

## Out of Scope

- Branch protection and required checks. Only a human changes them.
- Jobs that are not tests: lint, types, build and knip keep running on the Release PR.
- Limiting how many tasks run at once on a machine.

## Reference Paths

- `.github/workflows/ci.yml` — **adapt**
- `AGENTS.md` — **adapt**
- `apps/documentation/src/content/docs/guides/api-testing.mdx` — **adapt**

## Validation

- `rg "^  push:" .github/workflows/ci.yml` returns nothing, and the pull request still starts the CI.
- `rg "autorelease: pending" .github/workflows/ci.yml` matches on the test job, if the project has a Release PR.
- `pnpm lint` and `pnpm typecheck` pass.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/full-test-suites-only-in-ci --applied` after validation passes, or record it as skipped with a reason.
