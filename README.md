<p align="center">
  <img src="./assets/logo-preview.webp" alt="Lonestone Logo" width="200">
</p>

# Boilerplate project

This repository represents the typical project structure at Lonestone, consisting of an API and one to several frontends.

Start new projects with the versioned installer described below. Each CLI version creates the boilerplate release with the same version, so projects never start from unreleased changes on `main`.

For more details, see the [documentation](https://lonestone.github.io/lonestone-boilerplate/) or check out the local documentation in the `apps/documentation` folder.

[![CI ✨](https://github.com/lonestone/lonestone-boilerplate/actions/workflows/ci.yml/badge.svg)](https://github.com/lonestone/lonestone-boilerplate/actions/workflows/ci.yml)
[![Deploy documentation to GitHub Pages](https://github.com/lonestone/lonestone-boilerplate/actions/workflows/deploy-docs.yml/badge.svg)](https://github.com/lonestone/lonestone-boilerplate/actions/workflows/deploy-docs.yml)

## 📋 Table of Contents

- [Overview](#-overview)
- [Tech Stack](#️-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Docker Services](#-docker-services)
- [Useful Commands](#️-useful-commands)
- [Development](#-development)
- [Continuous Integration (CI)](#-continuous-integration-ci)
- [Contributing](#-contributing)
- [Documentation](#-documentation)
- [Deployment](#-deployment)

## 🔍 Overview

This project uses a "monorepo" architecture. The advantages are numerous, but primarily:

- Ability to develop full-stack features without context switching, making a single PR for a complete feature;
- Easier deployment: no need to synchronize multiple separate deployments;
- Strong end-to-end typing, easier refactoring;
- Simplified and unified tooling (linter, build, etc.)

## 🛠️ Tech Stack

See the [Architecture](apps/documentation/src/content/docs/explanations/1_architecture.mdx) page for more details.

## 📁 Project Structure

See the [Project Structure](apps/documentation/src/content/docs/explanations/1_architecture.mdx) page for more details.

## 📋 Prerequisites

- [Node.js](https://nodejs.org/) (version 24.22.2)
- [PNPM](https://pnpm.io/) (version 10.28.2)
- [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/)

## 🚀 Installation

### Create a new project

Create the project from the directory that should contain it:

```bash
pnpm dlx @lonestone/boilerstone-cli init my-project
```

The CLI creates the project from the release that has its own version (`@lonestone/boilerstone-cli@X.Y.Z` creates `vX.Y.Z`), renames the workspace to `@my-project/*` (the directory name, so use lowercase letters, digits and dashes), installs dependencies, and runs the interactive `pnpm rock` setup. Without a version, `pnpm dlx` takes the latest CLI, so the latest release. It may reuse a cached copy for a while after a release: the CLI prints its version when it starts. Pin a specific release by pinning the CLI:

```bash
pnpm dlx @lonestone/boilerstone-cli@1.2.0 init my-project
```

A new project has the API, the documentation and both web apps (`web-spa` and `web-ssr`). Leave web apps out with `--apps`. It takes `web-spa`, `web-ssr`, both separated by a comma, or `none` for an API-only project:

```bash
pnpm dlx @lonestone/boilerstone-cli init my-project --apps web-ssr
pnpm dlx @lonestone/boilerstone-cli init my-project --apps web-spa,web-ssr
pnpm dlx @lonestone/boilerstone-cli init my-project --apps none
```

Without `--apps`, the CLI asks one yes/no question per web app. If it cannot ask (no terminal), it keeps both. The API and the documentation are always included. A shared package under `packages/` (`ui`, `i18n`, `openapi-generator`) is removed when no remaining app uses it, so `--apps none` removes all three. The choice is saved in `.boilerstone/boilerplate.json`.

The boilerplate publishes its documentation on GitHub Pages with the `deploy-docs.yml` workflow. `init` asks whether your project will publish its documentation publicly. Answer no, or pass `--public-docs no`, and the workflow is removed, so it does not fail on a repository without Pages. The documentation app stays. Without the flag, `init` asks, and answers yes when it cannot ask.

```bash
pnpm dlx @lonestone/boilerstone-cli init my-project --public-docs no
```

A CLI only generates its own release: each release's layout is what that CLI knows. Releases published before the CLI existed (v1.0.0, v1.1.0) cannot be used to create a new project.

### Onboard an existing project

Run this once at the root of a project originally generated from the boilerplate but not yet tracked by Boilerstone:

```bash
pnpm dlx @lonestone/boilerstone-cli onboard
```

Then inspect and prepare the latest applicable upgrade:

```bash
pnpm boilerplate upgrade status
pnpm boilerplate upgrade
```

The upgrade command stages release intentions and references on a dedicated branch; it does not overwrite application code automatically. See [Boilerplate upgrades](apps/documentation/src/content/docs/explanations/7_boilerplate-upgrades.mdx) in the documentation app, or the [`.boilerstone/` overview](.boilerstone/README.md) and [upgrade runbook](.boilerstone/docs/upgrade-runbook.md).

### Add an extension

Extensions add a whole feature to a project in one reviewable commit. At the root of the project:

```bash
pnpm boilerplate extension list
pnpm boilerplate extension add capacitor   # native Android and iOS apps from web-spa or web-ssr
```

See [Extensions](apps/documentation/src/content/docs/references/2_boilerstone-cli.mdx) in the CLI reference.

### Prerequisites and manual setup

Ensure you have the correct Node.js and pnpm versions (see the root `package.json` file's `engines` property).

You can use [fnm](https://github.com/Schniz/fnm) for managing your node version

```bash
fnm use 24.22.2
npm i -g pnpm@10.28.2
```

When joining an existing project (a fresh clone of a project created with `init`), install dependencies and set up your local environment:

```bash
pnpm install
pnpm rock
```

`pnpm rock` sets up the local development environment. It will:
- Create the missing `.env` files from every `.env.example` (root, `apps/*`, `packages/*`)
- Prompt only for missing variables: database, application ports, SMTP (MailDev)
- Set up proper API URLs and trusted origins across all applications
- Optionally start Docker services (database, MailDev) and run database migrations

It never renames packages or deletes files, so it is safe to re-run. Renaming the workspace to `@your-project/*` happens once, in `init`.

Start applications in development mode:

```bash
pnpm dev
```

### Manual Setup (Alternative)

If you prefer to configure everything manually:

1. Copy environment files:

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web-spa/.env.example apps/web-spa/.env
cp apps/web-ssr/.env.example apps/web-ssr/.env
```

⚠️ In most of those `.env` files, the API url and port are used. Remember to update all the files to match your API url and port.

2. Start Docker services:

```bash
pnpm docker:up
```

3. Run migrations or set up your schema by following the instructions in the [API README](apps/api/README.md).

## 🐳 Docker Services

The project uses Docker Compose to provide the following services:

- PostgreSQL - Database server
- MailDev - SMTP server for development (not to be used in production!)
- RustFS - S3-compatible object storage for local development

## ⌨️ Useful Commands

### Docker

- **Start Docker services**: `pnpm docker:up`
- **Stop Docker services**: `pnpm docker:down`
- **View Docker logs**: `pnpm docker:logs`

### Development

- **Start development**: `pnpm dev`
- **Build applications**: `pnpm build`
- **Lint applications**: `pnpm lint`
- **Format code**: `pnpm fmt`
- **Generate OpenAPI clients**: `pnpm generate`

### Database (API)

- **Create migration**: `pnpm --filter=api db:migrate:create`
- **Run migrations**: `pnpm --filter=api db:migrate:up`
- **Rollback last migration**: `pnpm --filter=api db:migrate:down`
- **Initialize data**: `pnpm --filter=api db:fresh:seed`

### Tests

- **Run tests**: `pnpm test:changed`. See "When to run what" in the API testing guide.

## 💻 Development

### Applications

- The API is built with NestJS and provides a REST API. See the [API README](apps/api/README.md) for more information.
- The web-spa is built with React and provides a single-page application. See the [Web SPA README](apps/web-spa/README.md) for more information.
- The web-ssr is built with React and provides a server-side rendered application. See the [Web SSR README](apps/web-ssr/README.md) for more information.

You can start each application in development mode with the following commands:

```bash
# Start API in development mode from root folder
pnpm --filter=api dev
```

```bash
# Start API from its own folder
cd apps/api && pnpm dev
```

### Shared Packages

- UI -> Reusable UI components built with shadcn/ui.
- i18n -> Shared frontend internationalization.
- OpenAPI Generator -> contains the generator plus the generated types, validators and sdk for frontend-backend communication. Imported by the frontend apps.

## 🔄 Continuous Integration (CI)

The project uses GitHub Actions for continuous integration. Workflows are defined in the `.github/workflows/` folder.

### CI Workflow

The CI workflow (`ci.yml`) runs on every push to the `main` and `master` branches, as well as on pull requests to these branches.

It includes the following jobs:

- **Lint & Format**: Checks code with oxlint and oxfmt
- **Type Check**: Checks TypeScript types for all packages and applications
- **Build**: Builds all packages and applications

For more information, see the [GitHub Actions documentation](.github/ACTIONS.md).

### CD Workflow

The CD workflow (`push-to-ghcr.yml`) builds an image per runnable app (API, web-spa, web-ssr) and pushes them to GHCR.

- A push to `main` produces a SHA-tagged image for each app.
- A release produces versioned images (`1.2.3`, `1.2`, and `latest`) for each app. The Release Please workflow calls this build itself, because a tag pushed with `GITHUB_TOKEN` starts no workflow.

Whether a project versions, and what each environment runs, is documented in [Release and versioning](apps/documentation/src/content/docs/references/1_release_and_versionning.mdx). That page also covers the **Promote** workflow, which deploys one released version to one Dokploy environment — the same version for every mapped app.

### AI Agents good practice
When working with an AI Agent (such as Copilot, Cursor or Claude), please follow these guidelines:

- Do not add personal rules to the repo. Keep your own in your user settings, so they benefit several projects. The project's rules live in one place, `apps/documentation/src/content/docs/references/`, and [`AGENTS.md`](./AGENTS.md) points to them.
- Exception: the committed product shims are `boilerstone-*`, `finalize-pr`, and `project-release` under `.claude/skills/`, which Cursor also loads. They must stay thin and point to their canon (`CONTRIBUTING.md` or `.boilerstone/docs/`).
- If the agent needs markdown documents (like specifications or TODO tasks), write them in the documentation app (`apps/documentation`), not in a side `docs/` folder.

## 🤝 Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for how we write commits and pull requests.

## 📚 Documentation

The stack technical documentation is available in the `apps/documentation/` folder. It contains information about architecture, coding conventions, and development guides. A index listing all the avaible documentation can be found at `apps/documentation/INDEX.md`.

After cloning this repo, we advise putting your project specific documentation in app `README`s, or in `apps/documentation` as the center of all docs. This contains information about the "business" side of the project.

The agents read the guidelines below through [`AGENTS.md`](./AGENTS.md).

- [General Guidelines](apps/documentation/src/content/docs/references/general.mdx)
- [Frontend Guidelines](apps/documentation/src/content/docs/references/frontend.mdx)
- [Backend Guidelines](apps/documentation/src/content/docs/references/backend.mdx)
- [API Readme](apps/api/README.md)
- [Frontend Readme](apps/web-spa/README.md)
- [Boilerplate upgrades](apps/documentation/src/content/docs/explanations/7_boilerplate-upgrades.mdx) — keep a project in sync with this template ([`.boilerstone/` overview](.boilerstone/README.md) for maintainers)
- [Boilerstone CLI](apps/documentation/src/content/docs/references/2_boilerstone-cli.mdx) — every command of the CLI, with a map of what it reads and writes

## 🔍 Tracing Architecture

The project uses a unified OpenTelemetry tracing architecture that integrates both Sentry and Langfuse:

- **Shared TracerProvider**: A single OpenTelemetry TracerProvider manages traces for both Sentry (application monitoring) and Langfuse (AI/LLM tracing)
- **Distributed Tracing**: Traces are automatically propagated across services, allowing you to see the full request flow
- **AI Tracing**: All AI/LLM calls are automatically traced in Langfuse with full prompt visibility, token usage, and latency metrics
- **Application Tracing**: All application spans (controllers, services, database queries) are traced in Sentry for performance monitoring and error tracking

The tracing system is initialized in `apps/api/src/instrument.ts` and automatically started when the API server boots. See the [AI module documentation](apps/api/src/modules/ai/README.md) and [tracing documentation](apps/documentation/src/content/docs/core-features/2_monitoring.mdx) for more details.

## 🚀 Deployment

It's your choice to decide how you want to deploy the applications, your main options being:

- Use a PaaS cloud service like Render or Dokploy which will build and host your services
- Build the applications, via Docker, and publish their image on a registry to be used by Render or other PaaS
- Use docker-compose (not recommended).

### Building with Docker

#### Prerequisites

- Docker installed on your machine
- Node.js and pnpm for local development

See the dedicated README files for more details on how to build and run Docker images.

### Deployment with Docker Compose

An example Docker Compose configuration is available in the `docker-compose.yml` file at the project root.
