FROM node:20-alpine

WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY prisma prisma

RUN corepack enable

COPY . .

RUN pnpm install --no-frozen-lockfile
RUN pnpm prisma:generate
RUN pnpm --filter api build

EXPOSE 3333

CMD ["pnpm", "--filter", "api", "start"]
