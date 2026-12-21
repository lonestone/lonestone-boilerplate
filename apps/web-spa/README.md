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

The settings that change per environment are read when the page loads, not built into the JavaScript. The container writes them into `/runtime-settings.js` when it starts. Under `pnpm dev` they come from `.env` (see `.env.example`).

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `VITE_API_URL` | Backend API URL | Yes | - |

Read a setting with `readRuntimeSetting`, never with `import.meta.env`: a built image would not see it. To add one, follow the comments in `app/lib/runtime-settings.ts` and `docker-entrypoint.sh`.

## Building with Docker

```bash
# At the project root
docker build -t lonestone/web-spa -f apps/web-spa/Dockerfile .
docker run -p 80:80 -e VITE_API_URL=https://api-staging.example.com lonestone/web-spa
```

One image serves every environment. Why, and the Dokploy setup: the release reference in the documentation app.
