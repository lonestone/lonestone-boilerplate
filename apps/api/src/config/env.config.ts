import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import dotenvx from '@dotenvx/dotenvx'
import { z } from 'zod'

// Load environment variables
const nodeEnv = process.env.NODE_ENV || 'development'
if (nodeEnv === 'test') {
  dotenvx.config({ path: join(process.cwd(), '.env.example') })
} else {
  dotenvx.config()
}

function getVersion() {
  const packageJson = readFileSync(join(process.cwd(), 'package.json'), 'utf8')

  if (!packageJson) {
    console.warn('Failed to read package.json')
    return 'Unknown version'
  }

  try {
    const packageJsonData = JSON.parse(packageJson)

    return packageJsonData.version ?? 'Unknown version'
  } catch {
    console.warn('Failed to parse package.json version')
    return 'Unknown version'
  }
}

export const configValidationSchema = z.object({
  // Environment
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  // API
  API_BASE_URL: z.url(),
  API_PORT: z.coerce.number(),

  // Database
  DATABASE_PASSWORD: z.string(),
  DATABASE_USER: z.string(),
  DATABASE_NAME: z.string(),
  DATABASE_HOST: z.string(),
  DATABASE_PORT: z.coerce.number(),

  // BetterAuth
  BETTER_AUTH_SECRET: z.string(),
  TRUSTED_ORIGINS: z.string().transform((val) => val.split(',')),

  // Clients
  CLIENTS_WEB_APP_URL: z.string(),
  CLIENTS_WEB_SSR_URL: z.string(),

  // Email
  EMAIL_HOST: z.string().default('localhost'),
  EMAIL_PORT: z.coerce.number().default(1025),
  EMAIL_SECURE: z.stringbool().default(false),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().email().default('noreply@lonestone.io'),

  // Storage
  STORAGE_ENABLED: z.stringbool().default(false),
  STORAGE_BUCKET: z.string().min(1).optional(), // Required when storage is enabled
  STORAGE_ENDPOINT: z.url().optional(), // Leave empty for AWS S3
  STORAGE_REGION: z.string().min(1).default('us-east-1'),
  STORAGE_ACCESS_KEY_ID: z.string().min(1).optional(), // Required when storage is enabled
  STORAGE_SECRET_ACCESS_KEY: z.string().min(1).optional(), // Required when storage is enabled
  STORAGE_FORCE_PATH_STYLE: z.stringbool().default(false),
  STORAGE_CREATE_BUCKET: z.stringbool().default(false),
  STORAGE_SIGNED_URL_EXPIRES_IN: z.coerce.number().int().min(1).max(604800).default(3600),

  // AI Providers
  OPENAI_API_KEY: z.string().optional(), // OpenAI
  ANTHROPIC_API_KEY: z.string().optional(), // Anthropic
  GOOGLE_API_KEY: z.string().optional(), // Google
  MISTRAL_API_KEY: z.string().optional(), // Mistral

  // Langfuse
  LANGFUSE_SECRET_KEY: z.string().optional(),
  LANGFUSE_PUBLIC_KEY: z.string().optional(), // Optional
  LANGFUSE_BASE_URL: z.string().optional(), // Optional, defaults to cloud

  // Sentry
  SENTRY_DSN: z.string().optional(),
  // The environment Sentry and Langfuse file events under. Unset or empty: NODE_ENV.
  SENTRY_ENVIRONMENT: z.string().optional(),
  TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0),
})

export type ConfigSchema = z.infer<typeof configValidationSchema>

const configParsed = configValidationSchema.safeParse(process.env)

if (!configParsed.success) {
  throw new Error(
    `Invalid environment variables: ${JSON.stringify(z.treeifyError(configParsed.error), null, 4)}`,
  )
}

// Credentials have no default, so a deployment cannot silently point at the local RustFS.
function getStorageConfig(data: ConfigSchema) {
  if (!data.STORAGE_ENABLED) return { enabled: false as const }

  const {
    STORAGE_BUCKET: bucket,
    STORAGE_ACCESS_KEY_ID: accessKeyId,
    STORAGE_SECRET_ACCESS_KEY: secretAccessKey,
  } = data
  if (!bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'STORAGE_BUCKET, STORAGE_ACCESS_KEY_ID and STORAGE_SECRET_ACCESS_KEY are required when STORAGE_ENABLED=true',
    )
  }

  return {
    enabled: true as const,
    bucket,
    endpoint: data.STORAGE_ENDPOINT,
    region: data.STORAGE_REGION,
    accessKeyId,
    secretAccessKey,
    forcePathStyle: data.STORAGE_FORCE_PATH_STYLE,
    createBucket: data.STORAGE_CREATE_BUCKET,
    signedUrlExpiresIn: data.STORAGE_SIGNED_URL_EXPIRES_IN,
  }
}

export const config = {
  env: configParsed.data.NODE_ENV,
  api: {
    baseUrl: configParsed.data.API_BASE_URL,
    port: configParsed.data.API_PORT,
  },
  version: getVersion(),
  // Sent to Sentry and Langfuse, so not under `sentry`.
  deploymentEnvironment: configParsed.data.SENTRY_ENVIRONMENT || configParsed.data.NODE_ENV,
  betterAuth: {
    secret: configParsed.data.BETTER_AUTH_SECRET,
    trustedOrigins: configParsed.data.TRUSTED_ORIGINS,
  },
  database: {
    password: configParsed.data.DATABASE_PASSWORD,
    user: configParsed.data.DATABASE_USER,
    name: configParsed.data.DATABASE_NAME,
    host: configParsed.data.DATABASE_HOST,
    port: configParsed.data.DATABASE_PORT,
    connectionStringUrl: `postgresql://${configParsed.data.DATABASE_USER}:${configParsed.data.DATABASE_PASSWORD}@${configParsed.data.DATABASE_HOST}:${configParsed.data.DATABASE_PORT}/${configParsed.data.DATABASE_NAME}`,
  },
  email: {
    host: configParsed.data.EMAIL_HOST,
    port: configParsed.data.EMAIL_PORT,
    secure: configParsed.data.EMAIL_SECURE,
    user: configParsed.data.EMAIL_USER,
    password: configParsed.data.EMAIL_PASSWORD,
    from: configParsed.data.EMAIL_FROM,
  },
  storage: getStorageConfig(configParsed.data),
  clients: {
    webApp: {
      url: configParsed.data.CLIENTS_WEB_APP_URL,
    },
    webSsr: {
      url: configParsed.data.CLIENTS_WEB_SSR_URL,
    },
  },
  langfuse: {
    secretKey: configParsed.data.LANGFUSE_SECRET_KEY,
    publicKey: configParsed.data.LANGFUSE_PUBLIC_KEY,
    host: configParsed.data.LANGFUSE_BASE_URL,
  },
  ai: {
    providers: {
      openai: {
        apiKey: configParsed.data.OPENAI_API_KEY,
      },
      anthropic: {
        apiKey: configParsed.data.ANTHROPIC_API_KEY,
      },
      google: {
        apiKey: configParsed.data.GOOGLE_API_KEY,
      },
      mistral: {
        apiKey: configParsed.data.MISTRAL_API_KEY,
      },
    },
  },
  sentry: {
    dsn: configParsed.data.SENTRY_DSN,
    tracesSampleRate: configParsed.data.TRACES_SAMPLE_RATE,
  },
} as const
