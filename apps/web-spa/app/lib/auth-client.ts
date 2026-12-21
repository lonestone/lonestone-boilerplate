// oxlint-disable-next-line typescript/ban-ts-comment -- ignore
// @ts-ignore
import type { BetterAuthType } from '../../../api/src/modules/auth/auth.client-types'
import { customSessionClient, inferAdditionalFields } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react' // make sure to import from better-auth/react
import { readRuntimeSetting } from './runtime-settings'

const authClient = createAuthClient({
  baseURL: readRuntimeSetting('API_URL'),
  plugins: [
    // We need to pass the options to the customSession plugin to infer the session type correctly
    customSessionClient<BetterAuthType>(),
    // If additional fields have been added to BetterAuth, we infer them
    inferAdditionalFields<BetterAuthType>(),
  ],
})

export { authClient }
