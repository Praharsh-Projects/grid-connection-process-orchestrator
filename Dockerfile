FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

ENV PORT=8082
ENV DATA_STORE=inmemory

CMD ["node", "dist/server.js"]

