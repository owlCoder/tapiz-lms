FROM node:24.19.0-alpine3.23 AS dependencies

# python3/make/g++: bcrypt has no prebuilt binary for musl libc (Alpine), so npm falls back to
# compiling its native addon from source on install. Never shipped in the final `runtime` stage
# below — that stage starts from a fresh base image and only copies the already-built node_modules.
RUN apk add --no-cache python3 make g++

WORKDIR /workspace

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/sdk/typescript/package.json packages/sdk/typescript/package.json
COPY packages/sdk/generator/package.json packages/sdk/generator/package.json

RUN npm ci --workspace=apps/api --include-workspace-root=false

FROM dependencies AS build

COPY apps/api apps/api
RUN npm run build --workspace=apps/api

FROM node:24.19.0-alpine3.23 AS production-dependencies

# See the `dependencies` stage above: bcrypt's native addon needs a from-source build on Alpine.
RUN apk add --no-cache python3 make g++

WORKDIR /workspace

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/sdk/typescript/package.json packages/sdk/typescript/package.json
COPY packages/sdk/generator/package.json packages/sdk/generator/package.json

RUN npm ci --omit=dev --workspace=apps/api --include-workspace-root=false

FROM node:24.19.0-alpine3.23 AS runtime

ENV NODE_ENV=production \
    PORT=3001

WORKDIR /workspace/apps/api

COPY --from=production-dependencies /workspace/node_modules /workspace/node_modules
COPY --from=build /workspace/apps/api/package.json ./package.json
COPY --from=build /workspace/apps/api/dist ./dist

USER node

EXPOSE 3001

CMD ["node", "dist/src/index.js"]
