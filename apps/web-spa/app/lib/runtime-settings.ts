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
 * file the container writes when it starts and that is never cached. A value written into a hashed
 * asset instead would never reach a visitor who already has that file: those are cached for a year,
 * by browsers and by CDNs. The dev server has no such file: it reads `VITE_<name>` from the app's
 * `.env`. Empty or missing counts as unset.
 */
export function readRuntimeSetting(name: RuntimeSettingName): string | undefined {
  const raw: unknown = import.meta.env.DEV
    ? import.meta.env[`VITE_${name}`]
    : typeof window === 'undefined'
      ? undefined
      : window.ENV?.[name]
  if (typeof raw !== 'string') return undefined
  const text = raw.trim()

  return text || undefined
}
