---
id: unreleased/release-note-skill
domain: tooling
classification: migration
---

# Teach the project-release skill how to put the release note on the Release PR

## Goal

The `project-release` skill lists the exact steps and commands to put the release note on the Release PR branch, with the git hooks running.

## Why

The skill said what to write in the release note, but not how to put the file on the branch that release-please owns. Each time, the agent had to work out a worktree of the bot branch, the hook install, the commit and the push. That cost many tokens, and the agent sometimes tried to push without the hooks.

A short written protocol in the skill is enough. It needs no script. The hooks always run, and the push is never forced.

## Applies When

- The project versions with release-please (`release-please-config.json` exists).
- `.claude/skills/project-release/SKILL.md` exists.
- The root `package.json` has the `worktree:create` and `worktree:remove` commands (the skill uses them when work is in progress in the clone).

## Do Not Apply When

- The project does not use versions, so it has no Release PR.

## Observable Gaps

1. **The protocol** — signal: `.claude/skills/project-release/SKILL.md` has no section "Put the note on the Release PR".
   Add the section from the staged skill, after the "Job" section. In step 4 of "Job", keep the project's own text and add the pointer to that section.
   Done when: `rg "Put the note on the Release PR" .claude/skills/project-release/SKILL.md` finds the section and the step.

## Out of Scope

- release-please's configuration and the CI workflows.
- The release note's content, and the version choice.
- The `.cursor` copy of the skill.

## Reference Paths

- `.claude/skills/project-release/SKILL.md` — **adapt**

## Validation

- `pnpm fmt:check` passes.
- `rg "Put the note on the Release PR" .claude/skills/project-release/SKILL.md` finds the section and the pointer in step 4.

## Record Result

Run `pnpm boilerplate upgrade record --id vX.Y.Z/release-note-skill --applied` after validation passes, or record it as skipped with a reason.
