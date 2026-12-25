import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { runInNewContext } from 'node:vm'
import { afterEach, describe, expect, it } from 'vite-plus/test'
import { RUNTIME_SETTING_NAMES, type RuntimeSettings } from './runtime-settings'

const SCRIPT_PATH = path.join(import.meta.dirname, '../../docker-entrypoint.sh')

describe('docker-entrypoint.sh', () => {
  let workDir: string | undefined

  afterEach(() => {
    if (workDir) rmSync(workDir, { recursive: true, force: true })
    workDir = undefined
  })

  /** Runs the script with only the given variables, and evaluates the file it writes. */
  function runScript(variables: Record<string, string>): RuntimeSettings | undefined {
    workDir = mkdtempSync(path.join(tmpdir(), 'runtime-settings-'))
    const outputFile = path.join(workDir, 'runtime-settings.js')
    execFileSync('sh', [SCRIPT_PATH], {
      env: { PATH: process.env.PATH, RUNTIME_SETTINGS_FILE: outputFile, ...variables },
    })
    const fakeWindow: { ENV?: RuntimeSettings } = {}
    runInNewContext(readFileSync(outputFile, 'utf8'), { window: fakeWindow })

    return fakeWindow.ENV
  }

  it('writes every setting the app reads', () => {
    const inputVariables = Object.fromEntries(
      RUNTIME_SETTING_NAMES.map((name) => [`VITE_${name}`, `value-of-${name}`]),
    )

    const actualSettings = runScript(inputVariables)

    const expectedSettings = Object.fromEntries(
      RUNTIME_SETTING_NAMES.map((name) => [name, `value-of-${name}`]),
    )
    expect(actualSettings).toEqual(expectedSettings)
  })

  it('keeps quotes and backslashes, and drops line breaks', () => {
    const inputUrl = `https://a'b"c\\d.example/\n`

    const actualSettings = runScript({ VITE_API_URL: inputUrl })

    expect(actualSettings?.API_URL).toBe(`https://a'b"c\\d.example/`)
  })

  it('writes an unset variable empty, which the app reads as unset', () => {
    const actualSettings = runScript({})

    expect(actualSettings?.API_URL).toBe('')
  })

  it('never writes a variable that is not listed', () => {
    const actualSettings = runScript({ VITE_API_URL: 'https://api.example', VITE_OTHER: 'secret' })

    expect(actualSettings).toEqual({ API_URL: 'https://api.example' })
  })
})
