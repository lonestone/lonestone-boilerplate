import { defineConfig } from 'vite-plus'

export default defineConfig({
  fmt: {
    semi: false,
    singleQuote: true,
    tabWidth: 2,
    trailingComma: 'all',
    printWidth: 100,
    ignorePatterns: [
      '**/.react-router/**',
      '**/*.gen.ts',
      '**/dist/**',
      '**/temp/**',
      '**/build/**',
      'packages/openapi-generator/client/**',
      '**/.astro/**',
      'node_modules/**',
      '**/.worktrees/**',
      'CHANGELOG.md',
      'CLAUDE.md',
      'AGENTS.md',
      '**/README.md',
      'pnpm-workspace.yaml',
    ],
  },
  lint: {
    plugins: ['typescript', 'react', 'import', 'unicorn', 'node', 'jsx-a11y', 'promise'],
    env: {
      node: true,
      browser: true,
    },
    settings: {
      react: {
        version: '19.2.8',
      },
    },
    ignorePatterns: [
      '**/.react-router/**',
      '**/*.gen.ts',
      '**/dist/**',
      '**/temp/**',
      '**/build/**',
      'packages/openapi-generator/client/**',
      '**/.astro/**',
      'node_modules/**',
      '**/.worktrees/**',
      'CLAUDE.md',
      'AGENTS.md',
      '**/README.md',
      'pnpm-workspace.yaml',
    ],
    rules: {
      'typescript/no-explicit-any': 'error',
      'vite-plus/prefer-vite-plus-imports': 'error',
      // typeAware (needed by typeCheck) turns on type-aware rules that the oxlint config never had.
      // These fire on existing code; enabling them is a separate cleanup.
      'typescript/unbound-method': 'off',
      'typescript/no-floating-promises': 'off',
      'typescript/restrict-template-expressions': 'off',
      'typescript/no-redundant-type-constituents': 'off',
      'typescript/await-thenable': 'off',
    },
    overrides: [
      {
        files: ['apps/api/**/*.ts', 'apps/api/**/*.json'],
        rules: {
          'typescript/consistent-type-imports': 'off',
        },
      },
      {
        files: ['apps/api/src/**/*.ts'],
        rules: {
          'eslint/no-restricted-properties': [
            'warn',
            {
              property: 'fork',
              message:
                'Avoid em.fork() in the API: a request already has its own EntityManager. Use @Transactional() for several writes. If the fork is justified, comment why, then // oxlint-disable-next-line. See references/backend.mdx, Queries.',
            },
            {
              property: 'transactional',
              message:
                'Avoid em.transactional() by hand: decorate the method with @Transactional(). See references/backend.mdx, Queries.',
            },
          ],
        },
      },
      {
        files: [
          'apps/api/src/**/*.spec.ts',
          'apps/api/src/**/*.e2e-spec.ts',
          'apps/api/src/test/**',
        ],
        rules: {
          'eslint/no-restricted-properties': 'off',
        },
      },
      {
        files: ['apps/api/**/*.entity.ts'],
        rules: {
          'eslint/max-classes-per-file': ['error', 1],
        },
      },
    ],
    // vp check type-checks every package against its own tsconfig, so no package runs tsc.
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: 'vite-plus',
        specifier: 'vite-plus/oxlint-plugin',
      },
    ],
  },
})
