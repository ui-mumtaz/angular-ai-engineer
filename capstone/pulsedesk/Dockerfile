# One image: the server, and the Angular app that it serves.
# Build in the folder pulsedesk:  docker build -t pulsedesk .
FROM node:22.24.0-bookworm-slim AS client
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client ./
# production: the normal app. production,public: with the bar of the public demo
ARG CLIENT_BUILD=production
RUN npx ng build --configuration "$CLIENT_BUILD"

FROM node:22.24.0-bookworm-slim AS server
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/tsconfig.json server/tsconfig.build.json ./
COPY server/src ./src
RUN npm run build && npm run bundle && npm prune --omit=dev

# The last box starts empty: no compiler, no tests, no source code, no demo accounts.
FROM node:22.24.0-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app/server
COPY --from=server /app/server/node_modules ./node_modules
COPY --from=server /app/server/dist ./dist
COPY --from=client /app/client/dist/client/browser /app/client/dist/client/browser
COPY server/package.json ./
COPY server/db/migrations ./db/migrations
COPY knowledge /app/knowledge
# For a very small computer: one packed file instead of hundreds, already compiled. Start it with: node dist/bundle/main.js
# This run has no settings, so it loads everything, says what is missing, and stops.
ENV NODE_COMPILE_CACHE=/app/cache
RUN node dist/bundle/main.js 2>&1 | grep -q "Invalid configuration" && chown -R node /app/cache
# Not root: a mistake in our code then has smaller consequences.
USER node
EXPOSE 3200
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT || 3200}/livez`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# node itself, not "npm start": npm would stand between Docker and our server, and the signal to stop could get lost.
CMD ["node", "dist/main.js"]
