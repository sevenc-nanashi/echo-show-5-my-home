FROM node:24-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm@12.15.0 && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && pnpm prune --prod
FROM node:24-slim
WORKDIR /app
ENV TZ=Asia/Tokyo
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY server ./server
COPY src/types.ts ./src/types.ts
EXPOSE 3000
CMD ["node", "server/main.ts"]
