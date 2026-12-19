// Warns when the branch is behind origin/main, before a migration is generated.
// It never blocks: it prints a warning and exits with 0.
// Offline, outside git, or without an origin/main, it stays silent.
//
// Why: MikroORM compares the entities with `.snapshot.json`. If main moved on
// and the branch did not, the new migration also contains changes from other
// branches, or misses theirs.
import { execFileSync } from 'node:child_process'

function git(...args: string[]): string {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 15_000,
  }).trim()
}

try {
  git('fetch', '--quiet', 'origin', 'main')
  const behind = Number(git('rev-list', '--count', 'HEAD..origin/main'))
  if (behind > 0) {
    console.warn(
      [
        '',
        `Warning: your branch is ${behind} commit${behind === 1 ? '' : 's'} behind origin/main.`,
        'The migration may contain changes that do not come from your task.',
        'Merge origin/main first, then generate the migration again.',
        'If you keep this one, read it and remove what does not come from your task.',
        '',
      ].join('\n'),
    )
  }
} catch {
  // Offline, not a git repository, or no origin/main: nothing to say.
}
