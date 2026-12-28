# Build from the repository root: docker build -f services/storage/Dockerfile .
FROM node:24-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY services/tsconfig.base.json services/
COPY services/storage services/storage
RUN npm ci --workspace=services/storage --include-workspace-root=false
RUN npm run build --workspace=services/storage

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY services/storage/package.json services/storage/
RUN npm ci --workspace=services/storage --include-workspace-root=false --omit=dev --ignore-scripts
COPY --from=builder /app/services/storage/dist services/storage/dist
WORKDIR /app/services/storage
EXPOSE 3005
CMD ["node", "dist/src/index.js"]
