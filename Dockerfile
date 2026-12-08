# Build stage for frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /app/client
COPY client/package.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Build stage for backend
FROM node:22-alpine AS backend-builder
WORKDIR /app/server
COPY server/package.json ./
RUN npm ci
COPY server/src ./src

# Production stage
FROM node:22-alpine
WORKDIR /app

# Copy production dependencies
COPY --from=backend-builder /app/server/node_modules ./server/node_modules
COPY --from=backend-builder /app/server/src ./server/src
COPY --from=frontend-builder /app/client/dist ./client/dist

ENV NODE_ENV=production
ENV PORT=5051

EXPOSE 5051

CMD ["node", "server/src/index.js"]