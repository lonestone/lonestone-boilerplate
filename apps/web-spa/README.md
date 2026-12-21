# SPA (Single Page Application)

This application is a SPA (Single Page Application) built with React and Vite.
[Frontend Guidelines](../documentation/src/content/docs/references/frontend.mdx)

## Overview

This is the web frontend application of our project, built with modern React and a robust set of tools for an optimal development experience.

## Tech Stack

- [React 19](https://react.dev/) - A JavaScript library for building user interfaces
- [TypeScript](https://www.typescriptlang.org/) - JavaScript with syntax for types
- [Tailwind CSS](https://tailwindcss.com/) - A utility-first CSS framework
- [Shadcn UI](https://ui.shadcn.com/) - Re-usable components built with Base UI and Tailwind CSS
- [React Router v8](https://reactrouter.com/) - Declarative routing for React
- [TanStack Query](https://tanstack.com/query/latest) - Powerful asynchronous state management
- [TanStack Table](https://tanstack.com/table/latest) - Headless UI for building powerful tables
- [TanStack Form](https://tanstack.com/form/latest) - Powerful and type-safe form builder
- [Better Auth](https://github.com/better-auth-io/better-auth) - Authentication and authorization solution

## Prerequisites

Before you begin, ensure you have installed:
- [Node.js](https://nodejs.org/) (version 24.22.2)
- [pnpm](https://pnpm.io/) (version 10.28.2)

## Getting Started

1. Install dependencies:
```bash
pnpm install
```

2. Set up environment variables
```bash
cp .env.example .env
```

3. Start the development server:
```bash
pnpm dev
```

The application will be available at `http://localhost:5173`

## Available Scripts

- `pnpm dev` - Start the development server
- `pnpm build` - Build the application for production

## Project Structure

```
app/
├── features/      # Feature-specific components and logic
├── hooks/         # Custom React hooks
├── lib/           # Utility functions and configurations
├── root.tsx       # Application root
└── routes.ts      # Route table
```

## Environment Variables

The settings that change per environment are read when the page loads, not built into the JavaScript. The container writes them into `/runtime-settings.js` when it starts, and the code reads them with `readRuntimeSetting` (`app/lib/runtime-settings.ts`). Under `pnpm dev` they come from `.env` (see `.env.example`). Never read one with `import.meta.env` in the code: a built image would not see it.

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `VITE_API_URL` | Backend API URL | Yes | - |

To add a setting, add its name to `RUNTIME_SETTING_NAMES` in `app/lib/runtime-settings.ts` and to the list in `docker-entrypoint.sh`. The file is public: never list a secret.

## Building with Docker

```bash
# At the project root
docker build -t lonestone/web-spa -f apps/web-spa/Dockerfile .
docker run -p 80:80 -e VITE_API_URL=https://api-staging.example.com lonestone/web-spa
```

One image serves every environment. nginx serves `/runtime-settings.js` with `Cache-Control: no-store` and `index.html` with `no-cache`, so a changed setting reaches the next page load, even behind a CDN. Why, and the Dokploy setup: the release reference in the documentation app.
