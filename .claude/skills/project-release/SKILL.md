---
name: project-release
description: Prepare a consumer project release by drafting the release note and verifying the Release PR. Use when the user asks to "prepare the release" on a consumer project.
---

# Project release

This skill is a thin adapter. The canon lives at `apps/documentation/src/content/docs/references/1_release_and_versionning.mdx` — read it first. Also read `CONTRIBUTING.md`. Do not invent a different release process.

## Preflight

<!-- boilerstone:producer-only:begin -->

In the boilerplate repository (see "Producer or consumer" in `.boilerstone/README.md`) stop and point the user to `boilerstone-release`.

<!-- boilerstone:producer-only:end -->

1. This skill is for consumer projects that version with release-please.
2. **Never tag. Never merge the Release PR.** Those are human steps. Green checks are not consent to ship.

## Job

1. Ship in batches. Merge the pull requests of the batch first, then make one release. Follow "Ship in batches" in the canon. Do not open a release for each pull request.
2. Find the open Release PR (label `autorelease: pending`). Wait until the batch is merged, because its version changes with every merge.
3. Read the next version from `.release-please-manifest.json` on the Release PR.
4. Write `apps/documentation/src/content/docs/releases/vX.Y.Z.mdx` last, on the Release PR branch, just before the human merges it. Use `CHANGELOG.md` and `git show` on the listed commits. The note is the human story of why this release exists. It is not a second changelog. If the version moved, rename the file. Do not rewrite the story. Follow "Put the note on the Release PR" below.
5. If the Release PR is open, verify its checks. The release-note check only blocks when the repository variable `REQUIRE_RELEASE_NOTE` is `true`; write the note anyway — it is the point of this skill. If a check fails, the error is the fix.

## Put the note on the Release PR

release-please owns the Release PR branch. Run each command on its own, so that a refusal by a hook or an error stays readable.

1. Find the branch: `gh pr list --label "autorelease: pending" --json number,headRefName`. Zero results means there is no Release PR yet: stop. More than one means ask the user which one.
2. `git fetch origin`
3. `git status --short`. Empty means the tree is clean: use "Clean tree". Anything else means work is in progress: use "Work in progress". Never move uncommitted work out of the way.

### Clean tree

A worktree is heavy on disk. Use the clone itself.

1. Note the branch you are on: `git branch --show-current`.
2. `git switch <headRefName>`. Git makes a local branch that follows the remote one. The git hooks are already installed. If a hook fails for a missing tool, run `pnpm install`.
3. Read the version from `.release-please-manifest.json`. Write the note to `apps/documentation/src/content/docs/releases/vX.Y.Z.mdx`.
4. `git add apps/documentation/src/content/docs/releases/vX.Y.Z.mdx`, then `git commit -m "docs(ci): add the release note for vX.Y.Z"`. The hooks run. If one refuses, fix what it says and commit again.
5. `git push`. The hooks run again. Never force the push. If it is rejected because release-please moved the branch, do step 6, then start again from `git fetch origin`.
6. `git switch <the branch from step 1>`, then `git branch -d <headRefName>`. After a rejected push the note commit is not on the remote: use `git branch -D <headRefName>` instead. It throws away only your local note commit. Deleting the local branch means the next run starts from the rebuilt remote branch.

### Work in progress

Use a temporary worktree, so that the work in the clone stays as it is. Do not commit on your own checkout.

1. `pnpm worktree:create release-note --base origin/<headRefName>`. It runs `pnpm install` in the worktree, which installs the git hooks.
2. Read the version from `.worktrees/release-note/.release-please-manifest.json`. Write the note to `.worktrees/release-note/apps/documentation/src/content/docs/releases/vX.Y.Z.mdx`.
3. `cd .worktrees/release-note` in its own call. Then `git add apps/documentation/src/content/docs/releases/vX.Y.Z.mdx`, then `git commit -m "docs(ci): add the release note for vX.Y.Z"`. The hooks run. If one refuses, fix what it says and commit again.
4. `git push -u origin HEAD:<headRefName>`. The hooks run again. Never force the push. If it is rejected because release-please moved the branch, the note commit was never pushed, so `worktree:remove` would refuse. `cd` back to the repository root, run `git worktree remove --force .worktrees/release-note`, then `git branch -D release-note`, then start again from `git fetch origin`.
5. `cd` back to the repository root. `pnpm worktree:remove release-note`, then `git branch -d release-note`. `worktree:remove` keeps the branch, and the next run needs the name free.

### Both paths

Never use `--no-verify`, `--force` or `--force-with-lease` here. release-please rebuilds the branch when `main` moves or the version changes, and that drops the note commit. Start again from `git fetch origin` with the same text, and name the file after the new version. If a step fails and you cannot fix it, stop and tell the user which step and its message.

## After the human merges

Merging the Release PR publishes the tag and images. It does not update production — unless the repository variable `PROMOTE_ON_RELEASE` is set, in which case Promote is dispatched automatically once the images are built (and may wait on an environment approval). Otherwise, point the user at Actions → **Promote** (or the link on the GitHub Release). Do not run Promote unless they ask.

If the Release Please run on `main` fails with `Release vX.Y.Z is held`, the Release PR was merged without its note and `REQUIRE_RELEASE_NOTE` is `true`. Nothing was published. Write the note on a regular pull request into `main`. Its merge publishes the release. Do not tag by hand.

## Guardrails

- Do not write intentions. Consumer projects have no intention machinery.
- Do not edit `CHANGELOG.md` by hand. It is generated.
- Do not invent process beyond the canon pages and the release-note file.
- Do not add auto-merge for the Release PR.
- Do not hook staging and production to the same `latest` image tag.
