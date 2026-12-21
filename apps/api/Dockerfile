# Build from the root of the repository: podman build -f apps/api/Dockerfile .
FROM node:24-slim AS base
RUN corepack enable
WORKDIR /repo
# Dependencies first: they change less often than the code, so rebuilds are faster.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/

# Runs once before the others: applies the migrations, creates the queue and loads the data.
FROM base AS migrate
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN pnpm install --frozen-lockfile --filter api
COPY tsconfig.base.json ./
COPY apps/api apps/api
WORKDIR /repo/apps/api
RUN node_modules/.bin/prisma generate
USER node
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node src/commands/setup-queue.ts && node src/commands/load-data.ts"]

# The API and the worker. compose.yaml gives the worker its own command.
FROM base
# The store of pnpm stays out of the image: it would be a second copy of each package.
RUN --mount=type=cache,target=/pnpm-store pnpm install --store-dir /pnpm-store --frozen-lockfile --prod --filter api
COPY apps/api/src apps/api/src
# Some tests need the real database, so they run in this container.
COPY apps/api/tests apps/api/tests
COPY --from=migrate /repo/apps/api/src/generated apps/api/src/generated
WORKDIR /repo/apps/api
USER node
EXPOSE 3001
CMD ["node", "src/commands/server.ts"]
