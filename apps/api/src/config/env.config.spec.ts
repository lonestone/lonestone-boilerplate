import { afterEach, describe, expect, it, vi } from 'vitest'

// The config is parsed when the module loads: each case loads it again.
async function loadConfig() {
  vi.resetModules()
  const { config } = await import('./env.config.js')
  return config
}

describe('config.deploymentEnvironment', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('falls back to NODE_ENV when SENTRY_ENVIRONMENT is empty', async () => {
    vi.stubEnv('SENTRY_ENVIRONMENT', '')

    const actualConfig = await loadConfig()

    expect(actualConfig.deploymentEnvironment).toBe('test')
  })

  it('uses SENTRY_ENVIRONMENT when it is set', async () => {
    vi.stubEnv('SENTRY_ENVIRONMENT', 'staging')

    const actualConfig = await loadConfig()

    expect(actualConfig.deploymentEnvironment).toBe('staging')
  })
})
