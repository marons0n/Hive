FROM node:22-alpine

WORKDIR /app/backend

# Install deps first (better caching)
COPY backend/package*.json ./
RUN npm ci

# Copy backend source
COPY backend/ ./

# Build TypeScript -> dist
RUN npm run prisma:generate && npm run build

# Dokku provides $PORT; app must listen on process.env.PORT
CMD ["npm", "start"]
