FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npx prisma generate

EXPOSE 3000

FROM base AS webapp
ENV NODE_ENV=production
CMD ["npm", "run", "dev"]

FROM base AS worker
ENV NODE_ENV=production
CMD ["npm", "run", "worker"]
