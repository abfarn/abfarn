FROM node:22-bookworm-slim

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --omit=dev

COPY src ./src
COPY tsconfig.json ./

ENV NODE_ENV=production
CMD ["npx", "tsx", "src/index.ts"]
