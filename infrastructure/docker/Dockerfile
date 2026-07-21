FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/database/package.json ./packages/database/
COPY services/${SERVICE}/package.json ./services/${SERVICE}/
RUN npm install --workspace=@greenops/* --workspace=services/${SERVICE}

# Copy source
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/database ./packages/database
COPY services/${SERVICE} ./services/${SERVICE}

# Build
RUN npm run build -w packages/shared
RUN npm run generate -w packages/database
RUN npm run build -w services/${SERVICE}

# Production stage
FROM node:20-alpine AS production
WORKDIR /app

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/packages/shared/dist ./packages/shared/dist
COPY --from=base /app/packages/shared/package.json ./packages/shared/
COPY --from=base /app/packages/database/dist ./packages/database/dist
COPY --from=base /app/packages/database/prisma ./packages/database/prisma
COPY --from=base /app/packages/database/package.json ./packages/database/
COPY --from=base /app/services/${SERVICE}/dist ./services/${SERVICE}/dist
COPY --from=base /app/services/${SERVICE}/package.json ./services/${SERVICE}/

ENV NODE_ENV=production
CMD ["node", "services/${SERVICE}/dist/index.js"]
