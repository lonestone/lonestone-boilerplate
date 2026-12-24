---
id: unreleased/lint-pr-local-rules
domain: tooling
classification: migration
---

# Apply the project's own commitlint rules to pull requests

## Goal

`pnpm lint:pr` applies the rules a project adds with `plugins` in `commitlint.config.ts`, as the commit hook does.

## Why

`scripts/lint-pr.ts` passed the rules of the config to `lint()`, but not their implementation, which lives in `plugins`. As soon as a project added its own rule, `pnpm lint:pr` stopped with `Found rules without implementation`, and the CI check failed on every pull request, valid or not. The commit hook worked, so nothing showed it before the pull request.

The contributor guide also never said that a subject starts with a lowercase letter, although commitlint refuses a capital.

## Applies When

- `scripts/lint-pr.ts` exists and calls `lint()` without `plugins`, or `CONTRIBUTING.md` does not say that a subject starts with a lowercase letter.

## Do Not Apply When

- The project has no `scripts/lint-pr.ts`.

## Observable Gaps

1. **Local rules** — signal: `rg "plugins" scripts/lint-pr.ts` has no match. Take `getLintOptions` and the `LintOptions` type import from the reference. Touch no other function. Done when: the check with a temporary rule, under Validation, passes.
2. **Lowercase subject** — signal: `rg "starts with a lowercase letter" CONTRIBUTING.md` has no match. Add the paragraph from the reference. Done when: the command matches.
3. **Ticket codes** — signal: `git log --format=%s -50` shows ticket codes, and `rg "ticket-code" commitlint.config.ts` has no match. Ask the human if they want the rule. If yes, activate the example from the comment in the reference `commitlint.config.ts`, with the project's prefix, and say in `CONTRIBUTING.md` that codes go in the body. Done when: `pnpm lint:pr` refuses a title that holds a code, or the human said no.

## Out of Scope

- The other rules, types and scopes of `commitlint.config.ts`.
- Commits already merged.

## Reference Paths

- `scripts/lint-pr.ts` — **adapt**
- `commitlint.config.ts` — **adapt**
- `CONTRIBUTING.md` — **adapt**

## Validation

- `pnpm exec tsc -p scripts/tsconfig.json` passes.
- With the example rule active, `pnpm lint:pr --body-file <file>` accepts `--title "fix(api): correct the login"` and refuses `--title "fix(api): correct ABC-12"`. Remove the rule afterwards if the project does not want it.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/lint-pr-local-rules --applied`.
