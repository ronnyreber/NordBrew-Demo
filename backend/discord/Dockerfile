# Pinned on 2026-12-10; refresh deliberately with a dependency/image audit.
FROM node@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src

USER node
CMD ["node", "src/index.js"]
