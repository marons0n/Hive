FROM node:22-slim AS mobile-builder

WORKDIR /app/mobile

COPY mobile/package*.json ./
RUN npm ci

COPY mobile/ ./

# Expo web static export
RUN npx expo export --platform web --output-dir dist


FROM node:22-alpine AS backend-builder

WORKDIR /app/backend

# Install deps first (better caching)
COPY backend/package*.json ./
RUN npm ci

# Copy backend source
COPY backend/ ./

# Build TypeScript -> dist
RUN npm run prisma:generate && npm run build


FROM node:22-alpine

WORKDIR /app/backend

COPY --from=backend-builder /app/backend ./
COPY --from=mobile-builder /app/mobile/dist ./web

# Dokku provides $PORT; app must listen on process.env.PORT
CMD ["npm", "start"]
