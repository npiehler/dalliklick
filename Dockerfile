# Stage 1: React-Client bauen
FROM node:20-alpine AS builder
WORKDIR /app
COPY client/package*.json ./client/
RUN cd client && npm ci
COPY client/ ./client/
RUN cd client && npm run build

# Stage 2: Produktions-Image
FROM node:20-alpine
WORKDIR /app

# Nur Server-Produktionsabhängigkeiten installieren
COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev

# Server-Code und gebauten Client kopieren
COPY server/ ./server/
COPY --from=builder /app/client/dist ./client/dist

# Uploads-Verzeichnis anlegen
RUN mkdir -p server/uploads

EXPOSE 3001
WORKDIR /app/server
CMD ["node", "index.js"]
