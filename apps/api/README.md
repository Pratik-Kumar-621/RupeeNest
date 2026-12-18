# RupeeNest API

Apollo Server and TypeScript backend for RupeeNest. All GraphQL operations require a Firebase ID token in `Authorization: Bearer <token>`.

## Run it

Copy `.env.example` to `.env` in `apps/api`, provide the Firebase Admin credentials and PostgreSQL URL, then run:

```sh
pnpm --filter api dev
```

Useful commands:

```sh
pnpm --filter api build
pnpm --filter api check-types
pnpm --filter api test
pnpm --filter @repo/db test
```

The API listens on port `4000` by default. GraphQL is served at `/graphql`; `/health` is an unauthenticated health check. The API loads the workspace Prisma 8 source through `tsx` at runtime, so `tsx` is a runtime dependency.

## Environment

Required:

- `DATABASE_URL`: PostgreSQL connection string for the existing RupeeNest database.
- `FIREBASE_PROJECT_ID` (or the existing `NEXT_PUBLIC_FIREBASE_PROJECT_ID`): Firebase project ID.
- Firebase Admin credentials by one of these methods: `FIREBASE_SERVICE_ACCOUNT_JSON`, `FIREBASE_CLIENT_EMAIL` plus `FIREBASE_PRIVATE_KEY`, or Application Default Credentials.

Optional settings include `PORT`, `CORS_ORIGINS` (comma-separated exact origins), `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, and `MAX_REQUEST_BYTES`. The example allowlist includes Apollo Sandbox origins for local development. Never commit service account credentials.

Apollo Sandbox must send `Authorization: Bearer <Firebase ID token>` in its **Headers** panel. The API requires authentication for introspection as well as normal GraphQL operations.

## Structure

- `config/`: validated environment settings.
- `lib/`: shared Prisma 8 contract client and Firebase Admin initialization.
- `middleware/`: Firebase authentication and safe GraphQL error formatting.
- `graphql/`: authenticated context, SDL, resolvers, and schema registration.
- `modules/`: user, preference, account, category, transaction, budget, recurrence, attachment, and tag services.
- `utils/`: Zod schemas, pagination, application errors, and GraphQL query limits.

Each authenticated request verifies the Firebase token, synchronizes its user by Firebase UID, and creates a default preference when that user is new. Resolvers pass the server-derived user ID to services; services enforce ownership before using the existing generated Prisma 8 contract.

The backend does not generate recurring transactions in the background and does not upload attachment files. Those features are deferred; recurring transaction rules and Firebase Storage paths are stored for future integration.
