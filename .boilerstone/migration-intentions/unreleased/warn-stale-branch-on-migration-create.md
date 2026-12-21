---
id: unreleased/warn-stale-branch-on-migration-create
domain: tooling
classification: migration
---

# Warn when the branch is behind main before creating a migration

## Goal

`pnpm --filter=api db:migrate:create` prints a warning when the branch is behind `origin/main`, then generates the migration as before.

## Why

MikroORM builds a migration from the difference between the entities and `.snapshot.json`. When main moved on and the branch did not, the new migration can carry changes that belong to other branches. Nothing showed it, and the extra changes went into a pull request. The warning tells the developer to merge main first and to read the migration. It never blocks.

## Applies When

- `apps/api/package.json` has `"db:migrate:create": "npx mikro-orm migration:create"`.
- `apps/api/scripts/warn-stale-branch.mts` does not exist.

## Do Not Apply When

- The project does not use MikroORM migrations.
- The project's main branch is not called `main` and the team does not want to adapt the script.

## Observable Gaps

1. **Warning script** — signal: no `apps/api/scripts/warn-stale-branch.mts`. Copy it from the reference. If the main branch has another name, change `main` in the two git calls. Done when: `node apps/api/scripts/warn-stale-branch.mts` exits with 0 and prints nothing on an up-to-date branch.
2. **Package script** — signal: `db:migrate:create` does not start with `node scripts/warn-stale-branch.mts &&`. Add it in front, and keep the rest of the command and any other prefix the project has. Done when: `pnpm --filter=api db:migrate:create` still creates a migration.

## Out of Scope

- The other `db:*` scripts.
- The project's entities, migrations and snapshot.

## Reference Paths

- `apps/api/scripts/warn-stale-branch.mts` — **copy**
- `apps/api/package.json` — **adapt**
- `apps/documentation/src/content/docs/guides/database-management.mdx` — **adapt**

## Validation

- On a branch behind `origin/main`, `node apps/api/scripts/warn-stale-branch.mts` prints the warning and exits with 0.
- Offline, or outside a git repository, it prints nothing and exits with 0.
- `pnpm lint` passes.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/warn-stale-branch-on-migration-create --applied`.
