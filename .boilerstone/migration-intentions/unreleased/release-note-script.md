---
id: unreleased/release-note-script
domain: tooling
classification: migration
---

# Add `pnpm release:note` to put the release note on the Release PR

## Goal

The project has a `pnpm release:note <file>` command that commits a release note on the open Release PR and pushes it, with the git hooks running.

## Why

The `project-release` skill said what to write in the release note, but not how to put the file on the branch that release-please owns. Each time, the agent built a worktree of the bot branch, installed what the hooks need, committed and pushed. That cost many tokens each time, and the agent sometimes tried to push without the hooks.

The script does those steps the same way every time. The agent writes only the text. The hooks always run, and the push is never forced.

## Applies When

- The project versions with release-please (`release-please-config.json` exists).
- `scripts/` exists and `tsx` is a dev dependency of the root `package.json`.
- `commitlint.config.ts` exports `SCOPES`.

## Do Not Apply When

- The project does not use versions, so it has no Release PR.

## Observable Gaps

1. **The script** — signal: `scripts/release-note.ts` is missing.
   Copy the staged file. Its `ci` scope is read from `SCOPES`; if the project has no `ci` scope, the script falls back to the first scope.
   Done when: `pnpm exec tsc -p scripts` passes.

2. **The command** — signal: no `release:note` key in the root `package.json`.
   Add `"release:note": "tsx ./scripts/release-note.ts"` next to the other `scripts` commands. Touch no other key.
   Done when: `pnpm release:note --help` prints the usage.

3. **The written path** — signal: `rg "release:note" apps/documentation` finds nothing.
   Add the section "Put the note on the Release PR" from the staged release reference page, after the section "Changelog and release notes". Keep the project's own text around it.
   Done when: `rg "pnpm release:note" apps/documentation` finds the section.

4. **The skill** — signal: `.claude/skills/project-release/SKILL.md` (and `.cursor/skills/project-release/SKILL.md`, if it exists) step 4 does not mention `pnpm release:note`.
   Replace step 4 with the staged one, in each copy.
   Done when: `rg "pnpm release:note" .claude/skills .cursor/skills` finds each copy.

## Out of Scope

- release-please's configuration and the CI workflows.
- The release note's content, and the version choice.

## Reference Paths

- `scripts/release-note.ts` — **copy**
- `package.json` — **adapt**
- `apps/documentation/src/content/docs/references/1_release_and_versionning.mdx` — **adapt**
- `.claude/skills/project-release/SKILL.md` — **adapt**
- `.cursor/skills/project-release/SKILL.md` — **adapt**

## Validation

- `pnpm fmt:check` passes.
- `pnpm exec tsc -p scripts` passes.
- `pnpm release:note --help` prints the usage.

## Record Result

Run `pnpm boilerplate upgrade record --id vX.Y.Z/release-note-script --applied` after validation passes, or record it as skipped with a reason.
