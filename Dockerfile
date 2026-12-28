# ─── Stage 1: Build ──────────────────────────────────────────────────────────
FROM node:24-alpine AS builder

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY . .
RUN DATABASE_URL="postgresql://dummy" npx prisma generate
RUN npm run build

# ─── Stage 2: Production runtime ─────────────────────────────────────────────
FROM node:24-alpine AS runner

WORKDIR /app

# Create non-root user for security
RUN addgroup -S obsidian && adduser -S obsidian -G obsidian

# Copy only production dependencies
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy built artifacts
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/src ./src

# Set ownership
RUN chown -R obsidian:obsidian /app

USER obsidian

EXPOSE 3000

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

CMD ["node", "dist/server.cjs"]
