---
id: unreleased/readme-rule-in-agents-md
domain: tooling
classification: migration
pr: 240
requires:
  - unreleased/one-source-per-agent-rule
---

# Name the short-README rule in AGENTS.md

## Goal

The documentation pointer in `AGENTS.md` says that the rule covers any doc, a README included, that READMEs stay short and point to the documentation app, and that docs never go in a `docs/` folder.

## Why

The rule already lives in `references/0_documentation.mdx`. But `AGENTS.md` only said "when writing docs", and an agent did not link that to a README. It wrote a long README instead of a short one that points to the documentation app. The pointer now names the rule in one sentence and still sends the agent to the reference for the rest.

## Applies When

- The project has an `AGENTS.md` with a documentation pointer to `references/0_documentation.mdx`.

## Do Not Apply When

- The project has no `references/0_documentation.mdx`. The pointer would lead nowhere.
- A human explicitly decided that this project keeps long READMEs, after review.

## Observable Gaps

1. **Documentation pointer** — signal: `rg "when writing docs" AGENTS.md` matches.
   Replace that line with the staged one from the reference `AGENTS.md`. Keep the project's own other lines.
   Done when: `rg "a README included" AGENTS.md` matches.

## Out of Scope

- The content of `references/0_documentation.mdx`.
- Existing READMEs of the project. Do not rewrite them here.

## Reference Paths

- `AGENTS.md` — **adapt**

## Validation

- `pnpm fmt:check` passes.

## Record Result

Run `pnpm boilerplate upgrade record --id vX.Y.Z/readme-rule-in-agents-md --applied` after validation passes, or record it as skipped with a reason.
