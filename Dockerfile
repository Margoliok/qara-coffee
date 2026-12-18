FROM node:24-alpine
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3100
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
WORKDIR /app
COPY js js
COPY css css
COPY assets assets
COPY miniapp miniapp
COPY barista barista
COPY server/src server/src
COPY server/migrations server/migrations
WORKDIR /app/server
USER node
EXPOSE 3100
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3100/health || exit 1
CMD ["node", "src/index.ts"]
