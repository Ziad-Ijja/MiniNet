# Pinned multi-platform Node image; Debian/glibc matches the native Argon2 package.
FROM node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Prisma's migration engine needs OpenSSL; slim deliberately omits it.
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

FROM base AS dependencies
RUN npm install --global pnpm@12.15.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

FROM dependencies AS source
COPY . .
# Generation/build validate the URL shape, but never connect to this placeholder.
# Actual database configuration is provided only when containers run.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm db:generate

FROM source AS initialize
USER node
# Invoke the installed tools directly: pnpm 12 may otherwise try to reconcile
# dependencies before scripts at runtime, when image files are intentionally read-only.
CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && node node_modules/prisma/build/index.js db seed"]

FROM source AS build
RUN MININET_STANDALONE=1 DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm build

FROM base AS application
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
