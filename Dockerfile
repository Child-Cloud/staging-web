# Build stage
FROM node:20-alpine AS build
WORKDIR /app

# Faster, reproducible installs
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY . .
RUN npm run build

# Runtime stage
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=5000

# Copy only what we need to run
COPY --from=build /app/dist ./dist
COPY package*.json ./

# No dev deps needed at runtime
RUN npm ci --omit=dev

EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/api/health || exit 1

CMD ["node","dist/index.js"]
