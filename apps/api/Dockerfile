# Build from the root of the repository: podman build -f apps/api/Dockerfile .
# One image for three services: the API, the worker and the setup of the database. compose.yaml gives the command.
# One image means one installation: several at the same time need too much memory.
FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /repo
# Dependencies first: they change less often than the code, so rebuilds are faster.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter api
COPY tsconfig.base.json ./
COPY apps/api apps/api
WORKDIR /repo/apps/api
RUN node_modules/.bin/prisma generate
USER node
EXPOSE 3001
CMD ["node", "src/commands/server.ts"]
