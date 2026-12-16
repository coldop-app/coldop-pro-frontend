# Coldop Pro

Cold storage operator app for daybook, incoming gate passes, and related operations.

## Setup

```bash
pnpm install
cp .env.example .env
```

Set `VITE_API_URL` in `.env` to the backend base URL. Sign-in posts to `{VITE_API_URL}/api/auth/sign-in/phone-number`.

`VITE_ENABLE_DEVTOOLS=true` renders TanStack Router and React Query devtools in local development only.

## Scripts

- `pnpm dev` — start the Vite dev server
- `pnpm build` — typecheck and build for production
- `pnpm preview` — preview the production build
- `pnpm lint` — run Oxlint
