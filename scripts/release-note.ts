import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { parseArgs } from 'node:util'
import { SCOPES } from '../commitlint.config.ts'

const HELP = `Put a release note on the open Release PR that release-please maintains.

  pnpm release:note <note-file> [--pr <number>]

You write the text of the note in <note-file>, anywhere outside the repo. The script
does the rest:

  1. Finds the open Release PR (label "autorelease: pending") with the gh CLI.
  2. Reads the version from .release-please-manifest.json on that branch.
  3. Makes a temporary worktree of the branch and runs "pnpm install --frozen-lockfile"
     in it, so the git hooks (lefthook, commitlint) exist and run.
  4. Copies the file to apps/documentation/src/content/docs/releases/vX.Y.Z.mdx.
     The name comes from the manifest, so you never pick a version by hand.
  5. Commits it with a message commitlint accepts, and pushes to the Release PR branch.
     The hooks run on commit and push. The script never skips them and never forces
     the push.
  6. Removes the temporary worktree, even when a step failed.

Run it last, just before the human merges the Release PR. release-please force-pushes
the branch whenever main moves, which drops this commit. Run the script again then.
It also renames the note when the version moved.

Needs: git, pnpm, and gh logged in (gh auth login) with write access to the repo.
Only the Release PR branch is touched. Nothing is merged and nothing is tagged.

Options:
  --pr <number>  Pick the Release PR when more than one is open.
`

class UserError extends Error {}

interface ReleasePr {
  number: number
  url: string
  headRefName: string
}

const NOTES_DIR = 'apps/documentation/src/content/docs/releases'
const MANIFEST = '.release-please-manifest.json'
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u

function run(command: string, args: string[], cwd: string): string {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new UserError(`"${command}" is not installed or not on the PATH.`, { cause: error })
    }
    const stderr = String((error as { stderr?: Buffer | string }).stderr ?? '').trim()
    throw new UserError(`"${command} ${args.join(' ')}" failed.\n${stderr}`, { cause: error })
  }
}

/** Runs a command with its output shown, so a refusal of a hook is read as it is. */
function runVisible(command: string, args: string[], cwd: string, failure: string): void {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' })
  if (result.error !== undefined || result.status !== 0) {
    throw new UserError(failure)
  }
}

function getMainRoot(): string {
  return dirname(run('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], '.'))
}

function findReleasePr(root: string, only: number | undefined): ReleasePr {
  try {
    execFileSync('gh', ['auth', 'status'], { cwd: root, stdio: 'ignore' })
  } catch (error) {
    throw new UserError(
      'The gh CLI is missing or not logged in. Install it, then run "gh auth login".',
      { cause: error },
    )
  }
  const json = run(
    'gh',
    [
      'pr',
      'list',
      '--state',
      'open',
      '--label',
      'autorelease: pending',
      '--json',
      'number,url,headRefName',
    ],
    root,
  )
  const prs = JSON.parse(json) as ReleasePr[]
  if (prs.length === 0) {
    throw new UserError(
      'No open Release PR (label "autorelease: pending"). release-please opens it after a releasable commit lands on main. Merge the pull requests of the batch first.',
    )
  }
  if (only !== undefined) {
    const found = prs.find((pr) => pr.number === only)
    if (found === undefined) {
      throw new UserError(`Pull request #${only} is not an open Release PR.`)
    }
    return found
  }
  if (prs.length > 1) {
    const list = prs.map((pr) => `  #${pr.number} ${pr.url}`).join('\n')
    throw new UserError(`More than one open Release PR. Pick one with --pr <number>:\n${list}`)
  }
  return prs[0] as ReleasePr
}

function readVersion(manifestText: string, branch: string): string {
  const manifest = JSON.parse(manifestText) as Record<string, string>
  const versions = Object.values(manifest)
  const version = manifest['.'] ?? (versions.length === 1 ? versions[0] : undefined)
  if (version === undefined || !SEMVER.test(version)) {
    throw new UserError(
      `Could not read one version from ${MANIFEST} on ${branch}. This script supports a single package at the root.`,
    )
  }
  return version
}

function main(): void {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: { help: { type: 'boolean', short: 'h' }, pr: { type: 'string' } },
  })
  if (values.help === true) {
    console.log(HELP)
    return
  }
  const [noteArg] = positionals
  if (noteArg === undefined || positionals.length > 1) {
    throw new UserError(`Give the path of the note file. Run "pnpm release:note --help".`)
  }
  // pnpm runs scripts from the repo root; INIT_CWD is the folder the person typed it in.
  const noteFile = resolve(process.env.INIT_CWD ?? process.cwd(), noteArg)
  if (!existsSync(noteFile) || !statSync(noteFile).isFile()) {
    throw new UserError(`${noteFile} is not a file.`)
  }
  if (readFileSync(noteFile, 'utf8').trim() === '') {
    throw new UserError(`${noteFile} is empty. Write the note first.`)
  }
  const only = values.pr === undefined ? undefined : Number(values.pr)
  if (only !== undefined && !Number.isInteger(only)) {
    throw new UserError(`--pr takes a number, got "${values.pr}".`)
  }

  const root = getMainRoot()
  const pr = findReleasePr(root, only)
  console.log(`Release PR #${pr.number}: ${pr.url}`)

  run('git', ['fetch', '--quiet', 'origin', `refs/heads/${pr.headRefName}`], root)
  const head = run('git', ['rev-parse', 'FETCH_HEAD'], root)
  const version = readVersion(run('git', ['show', `${head}:${MANIFEST}`], root), pr.headRefName)
  const notePath = `${NOTES_DIR}/v${version}.mdx`
  console.log(`Version on the Release PR: ${version}. The note goes to ${notePath}.`)

  const workdir = join(root, '.worktrees', `release-note-${Date.now()}`)
  run('git', ['worktree', 'add', '--detach', workdir, head], root)
  try {
    console.log(
      'Installing dependencies in the temporary worktree (this installs the git hooks)...',
    )
    runVisible(
      'pnpm',
      ['install', '--frozen-lockfile'],
      workdir,
      'pnpm install failed. The hooks cannot run without it, so nothing was committed.',
    )

    const target = join(workdir, notePath)
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(noteFile, target)
    run('git', ['add', '--', notePath], workdir)
    if (run('git', ['status', '--porcelain', '--', notePath], workdir) === '') {
      console.log(`${notePath} is already on the Release PR with this text. Nothing to do.`)
      return
    }

    const scope = SCOPES.includes('ci' as never) ? 'ci' : SCOPES[0]
    runVisible(
      'git',
      ['commit', '-m', `docs(${scope}): add the release note for v${version}`],
      workdir,
      'The commit was refused. Read the hook message above and fix what it says. Never skip the hooks.',
    )
    runVisible(
      'git',
      ['push', 'origin', `HEAD:refs/heads/${pr.headRefName}`],
      workdir,
      `The push was refused: a hook failed, or release-please moved the branch. Read the message above. If the branch moved, run this script again. Never skip the hooks and never force the push.`,
    )
    console.log(`\nPushed ${notePath} to ${pr.headRefName}. Check the PR: ${pr.url}`)
  } finally {
    try {
      run('git', ['worktree', 'remove', '--force', workdir], root)
    } catch {
      console.error(
        `Could not remove the temporary worktree ${workdir}. Remove it with: git worktree remove --force ${workdir}`,
      )
    }
  }
}

try {
  main()
} catch (error) {
  if (error instanceof UserError) {
    console.error(error.message)
    process.exit(1)
  }
  throw error
}
