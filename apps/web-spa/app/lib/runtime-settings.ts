/**
 * The public settings that change per environment. `docker-entrypoint.sh` writes the same names:
 * keep the two lists equal (a test checks it).
 */
export const RUNTIME_SETTING_NAMES = ['API_URL'] as const

export type RuntimeSettingName = (typeof RUNTIME_SETTING_NAMES)[number]

/** What `/runtime-settings.js` puts in `window.ENV`. No secret goes in: anyone can read them. */
export type RuntimeSettings = Partial<Record<RuntimeSettingName, string>>

declare global {
  interface Window {
    ENV?: RuntimeSettings
  }
}

/**
 * Reads one public setting. A built app reads `window.ENV`, filled by `/runtime-settings.js`, a
 * file nginx never caches. The dev server reads `VITE_<name>` from `.env`. Empty counts as unset.
 */
export function readRuntimeSetting(name: RuntimeSettingName): string | undefined {
  const raw: unknown = import.meta.env.DEV
    ? import.meta.env[`VITE_${name}`]
    : readWindowSetting(name)
  if (typeof raw !== 'string') return undefined
  const text = raw.trim()

  return text || undefined
}

function readWindowSetting(name: RuntimeSettingName): string | undefined {
  if (typeof window === 'undefined') return undefined

  return window.ENV?.[name]
}
