# Simple Dockerfile for the backend
FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --production

COPY prisma ./prisma
COPY dist ./dist
COPY .env .env

EXPOSE 4000
CMD ["node", "dist/server.js"]
