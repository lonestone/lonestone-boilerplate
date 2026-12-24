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

- `scripts/lint-pr.ts` exists and calls `lint()` without `plugins`.

## Do Not Apply When

- The project has no `scripts/lint-pr.ts`.

## Observable Gaps

1. **Local rules** — signal: `rg "plugins" scripts/lint-pr.ts` has no match. Take `getLintOptions` from the reference. Touch no other function. Done when: `pnpm exec tsc -p scripts/tsconfig.json` passes and `rg "plugins" scripts/lint-pr.ts` matches.
2. **Lowercase subject** — signal: `CONTRIBUTING.md` does not say that the subject starts with a lowercase letter. Add the paragraph from the reference. Done when: the paragraph is there.
3. **Ticket codes** — signal: the project uses ticket codes, and no rule in `commitlint.config.ts` keeps them out of the subject. Ask the human if they want the rule. If yes, add the example from the comment in the reference `commitlint.config.ts`, with the project's prefix, and the sentence of `CONTRIBUTING.md`. Done when: `pnpm lint:pr` refuses a title that holds a code, or the human said no.

## Out of Scope

- The other rules, types and scopes of `commitlint.config.ts`.
- Commits already merged.

## Reference Paths

- `scripts/lint-pr.ts` — **adapt**
- `commitlint.config.ts` — **adapt**
- `CONTRIBUTING.md` — **adapt**

## Validation

- `pnpm exec tsc -p scripts/tsconfig.json` passes.
- `pnpm lint:pr --title "fix(api): correct the login" --body-file <file>` is clean for a valid description.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/lint-pr-local-rules --applied`.
