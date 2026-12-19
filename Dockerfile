# The app and its tracker API in one image. Used by docker-compose.yml with Postgres.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=5180
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY server ./server
COPY scripts/seed-demo.ts ./scripts/seed-demo.ts
COPY src/features/tracker/model ./src/features/tracker/model
USER node
EXPOSE 5180
CMD ["node", "--experimental-strip-types", "--no-warnings", "server/main.ts"]
