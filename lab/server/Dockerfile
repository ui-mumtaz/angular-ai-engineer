# Build from the folder "lab", because the help pages are in there:  docker build -f server/Dockerfile -t support-desk .
# Run:  docker run --stop-timeout 10 -p 127.0.0.1:3100:3100 --env-file <a file outside of the image> support-desk
FROM node:22.24.0-bookworm-slim AS build
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/tsconfig.json server/tsconfig.build.json ./
COPY server/src ./src
RUN npm run build && npm prune --omit=dev

# The second box starts empty: no compiler, no tests, no source code. Only what the server needs.
FROM node:22.24.0-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app/server
COPY --from=build /app/server/node_modules ./node_modules
COPY --from=build /app/server/dist ./dist
COPY server/package.json ./
COPY server/db ./db
COPY knowledge /app/knowledge
# Not root: a mistake in our code then has smaller consequences.
USER node
EXPOSE 3100
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT || 3100}/livez`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# node itself, not "npm start": npm would stand between Docker and our server, and the signal to stop could get lost.
CMD ["node", "dist/main.js"]
