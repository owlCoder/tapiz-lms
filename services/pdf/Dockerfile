# Build from the repository root: docker build -f services/pdf/Dockerfile .
FROM node:24-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY services/tsconfig.base.json services/
COPY packages/service-kit packages/service-kit
COPY services/pdf services/pdf
RUN npm ci --workspace=services/pdf --workspace=packages/service-kit --include-workspace-root=false
RUN npm run build --workspace=services/pdf

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY packages/service-kit/package.json packages/service-kit/
# The package is copied built, so it must not try to compile itself here.
RUN cd packages/service-kit && npm pkg delete scripts.prepare
COPY services/pdf/package.json services/pdf/
RUN npm ci --workspace=services/pdf --workspace=packages/service-kit --include-workspace-root=false --omit=dev --ignore-scripts
COPY --from=builder /app/packages/service-kit/dist packages/service-kit/dist
COPY --from=builder /app/services/pdf/dist services/pdf/dist
WORKDIR /app/services/pdf
EXPOSE 3002
CMD ["node", "dist/src/index.js"]
