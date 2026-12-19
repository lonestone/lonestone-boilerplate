---
id: unreleased/full-test-suites-only-in-ci
domain: ci
classification: migration
---

# Run the full test suites only in the CI, once, on the pull request

## Goal

The CI runs every suite once, on the pull request, and no longer runs on `main` after a merge. Locally, agents run the test files of what they changed. They run the full suite only to debug a CI failure, and never from several tasks at once.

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
   Write the rule in one place, the project's testing guide, section "When to run what": the CI runs every suite once, on the pull request. Locally, run `pnpm test:changed`. If it reruns a large part of the suite, run only the test files of the module you changed, and leave the rest to the CI. Give the command that runs one test file. Run the full suite locally only to debug a CI failure, never from several tasks at once. Make `AGENTS.md` and the other docs point to that section instead of repeating it.
   Done when: the rule is written once, and no other file asks for a full local run.

2. **Hidden test results** — signal: the `test:changed` script of `apps/api/package.json` has no `--reporter`.
   Add `--reporter=default`. Since 4.1, Vitest hides the files that pass when it detects an AI agent, so the agent cannot see what ran.
   Done when: `pnpm test:changed` run by an agent lists each test file it ran.

3. **No CI on main** — signal: `rg "branches: \[main\]" -B1 .github/workflows/ci.yml` shows a `push` trigger.
   Remove the `push` trigger of `ci.yml`, and of any other workflow that runs tests or checks. Keep `pull_request`. Keep the workflows that publish, deploy or build images on `main`. Update the `concurrency` group and its comment: only pull requests remain.
   Done when: `rg "^  push:" .github/workflows/ci.yml` returns nothing.

4. **Merge rule** — signal: the contributing guide does not tell the merger to check that the pull request is up to date with `main`.
   Add the rule where the project explains how to merge: before a merge, check that the pull request is up to date with `main`, and update the branch if it is not.
   Done when: the project's testing guide or contributing guide says so.

## Out of Scope

- Branch protection and required checks. Only a human changes them.
- The Release PR: it runs every job, the test suites included.
- Limiting how many tasks run at once on a machine.

## Reference Paths

- `.github/workflows/ci.yml` — **adapt**
- `AGENTS.md` — **adapt**
- `apps/api/package.json` — **adapt**
- `apps/documentation/src/content/docs/guides/api-testing.mdx` — **adapt**

## Validation

- `rg "^  push:" .github/workflows/ci.yml` returns nothing, and the pull request still starts the CI.
- `pnpm lint` and `pnpm typecheck` pass.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/full-test-suites-only-in-ci --applied` after validation passes, or record it as skipped with a reason.
