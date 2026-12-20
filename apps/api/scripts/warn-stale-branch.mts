// Warns when the branch is behind origin/main, before a migration is generated.
// It never blocks: it prints a warning and exits with 0.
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
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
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
  // Offline, not a git repository, or no origin/main: stay silent.
  // A failed fetch lands here too, so an old origin/main is never compared.
}
