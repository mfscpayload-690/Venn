# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Local database

Check that DATABASE_URL in .env points to the intended local SQLite file
(default `file:./dev.db` under prisma). For a fresh database run
`pnpm exec prisma db push`, then `pnpm db:seed` and `pnpm workers:run`.

If the dashboard reports a missing `Alert.eligible` column after updating,
stop the app and workers and back up the existing SQLite database. Follow
the [Phase 3 upgrade steps](docs/roadmap/phases/PHASE_03.md) before restarting.
Do not reseed existing data. Recalculation can trigger configured notifications.

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
