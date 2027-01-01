# Bulls and Cows: self-hosted image (Node.js server + migration scripts).
# Built by docker-compose.yml; see docs/DEPLOY.md.

# ---- build: client and server bundles ----
FROM oven/bun:1.4.5 AS build
WORKDIR /app
# Vite and Nitro run on Node.js; the bun image has none, so take the binary from the runtime image.
COPY --from=node:22-bookworm-slim /usr/local/bin/node /usr/local/bin/node

# One switch from .env: APP_MODE. The client only learns it through VITE_APP_SELFHOSTED.
ARG APP_MODE=selfhosted
ENV VITE_APP_SELFHOSTED=$APP_MODE
# Placeholders so the build does not depend on Lovable Cloud; the Supabase client is never called when self-hosted.
ARG VITE_SUPABASE_URL=http://localhost
ARG VITE_SUPABASE_PUBLISHABLE_KEY=placeholder
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY

COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile
COPY . .
RUN NITRO_PRESET=node-server bun run build

# ---- deps: production packages only (postgres for scripts/migrate.mjs) ----
FROM oven/bun:1.4.5 AS deps
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile --production

# ---- runtime ----
FROM node:22-bookworm-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.output ./.output
COPY --chown=node:node package.json ./
COPY --chown=node:node db ./db
COPY --chown=node:node scripts/migrate.mjs scripts/set-webhook.mjs ./scripts/
USER node
EXPOSE 3000
# --import loads the server bundle before the listener starts, so a missing required setting
# (see assertSelfHostedConfig in src/lib/app-mode.server.ts) stops the container at once.
CMD ["node", "--import", "./.output/server/_ssr/ssr.mjs", ".output/server/index.mjs"]
