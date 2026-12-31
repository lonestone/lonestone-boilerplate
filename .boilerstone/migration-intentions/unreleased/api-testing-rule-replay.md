---
id: unreleased/api-testing-rule-replay
domain: tooling
classification: migration
pr: 255
---

# Test the routes and the complex logic

## Goal

The project's agent rules say which tests to write (API e2e tests for routes, unit tests for complex business logic only) and which not to write (unit tests of what routes already cover, tests for one-off scripts).

## Why

`v1.6.0/api-testing-rule` carried this change, but it was published under a domain that no project tracks, so it reached no project. Without the rule, agents write many tests, some with little value, and those cost time to write, run and maintain.

## Applies When

- The project has the `api` app.

A project that already changed its rules by hand matches too. Check the gaps: when all of them are closed, propose to apply it with no edit, then record it as applied.

## Do Not Apply When

- The team chose another testing policy on purpose (for example, unit tests required). Record as skipped with that reason.

## Observable Gaps

Each `rg` command finds candidates. Judge a gap by what the rules say, whatever their words and headings.

1. **Rules that ask for unit tests by default** — signal: `rg -i "write (unit|acceptance) tests|unit tests? for (each|every|all|services)" AGENTS.md apps/documentation/src/content/docs`.
   Replace those rules with the matching ones from the staged reference files.
   Done when: no rule asks for a unit test of every function, service or module.

2. **The rule is not written** — signal: `rg -i "complex .*logic" AGENTS.md apps/documentation/src/content/docs` finds no rule that keeps unit tests for complex logic.
   Add the section "The rule: test the routes, and the complex logic" from the staged `api-testing.mdx`, above the project's own sections.
   Done when: the project's rules, in `AGENTS.md` or the documentation, say what to test and what not to test, as in the Goal.

3. **Agents are not told** — signal: `rg -i "api-testing|complex .*logic" AGENTS.md` returns nothing.
   Add the line that starts with `Tests:` from the staged `AGENTS.md`.
   Done when: `AGENTS.md` states the rule or names the page that does.

## Out of Scope

- Existing tests. The project's team decides whether to delete its `*.spec.ts` files.
- The project's own modules and scripts.

## Reference Paths

- `apps/documentation/src/content/docs/guides/api-testing.mdx` — **adapt**
- `apps/documentation/src/content/docs/references/general.mdx` — **adapt**
- `apps/documentation/src/content/docs/references/backend.mdx` — **adapt**
- `AGENTS.md` — **adapt**

## Validation

Only when a file changed:

- `pnpm lint` passes.
- `pnpm -r build` passes (the documentation build checks the guide's links).

## Record Result

Run `pnpm boilerplate upgrade record --id vX.Y.Z/api-testing-rule-replay --applied` after validation passes, or record it as skipped with a reason.
