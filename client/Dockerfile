# Client dev server for local development and demos (docker compose, see compose.yaml).

FROM node:22-slim

WORKDIR /app/client

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 5173
# --host makes the dev server reachable from outside the container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]
