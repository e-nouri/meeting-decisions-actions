# Build from the root of the repository: podman build -f apps/api/Dockerfile .
FROM node:24-slim
RUN corepack enable
WORKDIR /repo
# Dependencies first: they change less often than the code, so rebuilds are faster.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --prod --filter api
COPY apps/api/src apps/api/src
WORKDIR /repo/apps/api
USER node
EXPOSE 3001
CMD ["node", "src/server.ts"]
