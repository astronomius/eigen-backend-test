# --- Base Stage ---
FROM oven/bun:alpine AS base
WORKDIR /usr/src/app

# --- Dependencies Stage ---
FROM base AS install
RUN mkdir -p /temp/dev
COPY package.json bun.lock /temp/dev/
RUN cd /temp/dev && bun install --frozen-lockfile

RUN mkdir -p /temp/prod
COPY package.json bun.lock /temp/prod/
RUN cd /temp/prod && bun install --frozen-lockfile --production

# --- Build Stage ---
FROM base AS build
COPY --from=install /temp/dev/node_modules node_modules
COPY . .
ENV NODE_ENV=production
RUN bun run build

# --- Runner Stage ---
FROM base AS release
COPY --from=install /temp/prod/node_modules node_modules
COPY --from=build /usr/src/app/dist dist
COPY --from=build /usr/src/app/package.json .
COPY --from=build /usr/src/app/drizzle drizzle
COPY --from=build /usr/src/app/drizzle.config.ts .
COPY --from=build /usr/src/app/src src
COPY --from=build /usr/src/app/tsconfig.json tsconfig.json


# Use non-root user for security
USER bun

# Expose app port
EXPOSE 3000

ENV NODE_ENV=production
ENV PORT=3000

# Execute DB migration/seeding on start, then run the app
CMD ["sh", "-c", "bun run db:migrate && bun run db:seed && bun dist/src/main.js"]
