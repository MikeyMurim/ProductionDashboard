# Build stage: install everything and build the SvelteKit app.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# Run stage: only the built app and production dependencies.
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY package.json ./
USER node
# Cloud Run sets PORT (8080); adapter-node reads it.
EXPOSE 8080
CMD ["node", "build"]
