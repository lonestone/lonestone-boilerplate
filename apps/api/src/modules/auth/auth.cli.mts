import type { MikroORM as MikroORMClass } from '@mikro-orm/core'
import type { createImporter as CreateImporter } from '@oxc-node/core/importer'
import type { createMikroOrmOptions as CreateMikroOrmOptions } from '../db/db.config.js'
import type { createBetterAuth as CreateBetterAuth } from './auth.config.js'

import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
require('reflect-metadata')

const { MikroORM } = require('@mikro-orm/core') as { MikroORM: typeof MikroORMClass }
const { createImporter } = require('@oxc-node/core/importer') as {
  createImporter: typeof CreateImporter
}
const importer = createImporter(import.meta.url)

const { createBetterAuth } = await importer.import<{
  createBetterAuth: typeof CreateBetterAuth
}>('./auth.config.ts')
const { createMikroOrmOptions } = await importer.import<{
  createMikroOrmOptions: typeof CreateMikroOrmOptions
}>('../db/db.config.ts')
const { config } = await importer.import<{
  config: typeof import('../../config/env.config.js').config
}>('../../config/env.config.ts')

const orm = await MikroORM.init(
  createMikroOrmOptions({
    debug: false,
    dynamicImportProvider: (id) => importer.import(id),
  }),
)

export const auth = createBetterAuth({
  orm,
  baseUrl: config.api.baseUrl,
  secret: config.betterAuth.secret,
  trustedOrigins: config.betterAuth.trustedOrigins,
})
