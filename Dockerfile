# Stage 1: Build React (Vite) static frontend bundle
FROM node:22-alpine AS frontend-builder

WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci || npm install
COPY client/ ./
RUN npm run build

# Stage 2: Production Express API + static frontend image
FROM node:22-alpine AS production

WORKDIR /app/server
ENV NODE_ENV=production

COPY server/package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev

COPY server/ ./
COPY --from=frontend-builder /app/client/dist /app/client/dist

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

USER node
CMD ["node", "index.js"]
