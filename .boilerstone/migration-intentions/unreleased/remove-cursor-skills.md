---
id: unreleased/remove-cursor-skills
domain: tooling
classification: migration
---

# Keep skills only in `.claude/skills/`

## Goal

The project's skills live in `.claude/skills/` and nowhere else. The `.cursor/skills/` folder is gone, and no skill is lost.

## Why

Cursor reads skills from `.claude/skills/`. Its documentation says it loads skills from Claude and Codex folders for compatibility. So `.cursor/skills/` only held a second copy of each skill. The copies drifted apart, for example `boilerstone-upgrade`. The boilerplate now ships only `.claude/skills/`.

## Applies When

- The project has a `.cursor/skills/` folder.

## Do Not Apply When

- A human decided to keep `.cursor/skills/` after review. Record as skipped with that reason.

## Observable Gaps

1. **Copies of shared skills** — signal: `ls .cursor/skills` lists a skill that also exists in `.claude/skills/`.
   Delete that folder from `.cursor/skills/`. If the two copies differ, read both first. Keep any change that only the `.cursor` copy has by moving it into the `.claude/skills/` copy.
   Done when: no folder name appears in both `.claude/skills/` and `.cursor/skills/`.

2. **Skills only in Cursor** — signal: `ls .cursor/skills` lists a skill that has no folder in `.claude/skills/`.
   Move the folder to `.claude/skills/`. Never delete it.
   Done when: `ls .cursor/skills` lists nothing.

3. **Leftover folder and mentions** — signal: `.cursor/skills` exists, or `rg "\.cursor/skills" . --glob '!node_modules' --glob '!CHANGELOG.md'` matches.
   Remove the empty folder. In each match, point to `.claude/skills/` or drop the mention.
   Done when: the same `rg` returns nothing and `.cursor/skills` does not exist.

## Out of Scope

- `.cursor/rules/` and every other Cursor file.
- The content of the skills. Move them; never rewrite them.
- Past release notes and `CHANGELOG.md`.

## Reference Paths

- `.claude/skills/` — **adapt**

## Validation

- `ls .cursor/skills` fails because the folder does not exist.
- Every skill that was in `.cursor/skills/` is now in `.claude/skills/`.
- `pnpm fmt:check` passes.

## Record Result

Run `pnpm boilerplate upgrade record --id vX.Y.Z/remove-cursor-skills --applied` after validation passes, or record it as skipped with a reason.
