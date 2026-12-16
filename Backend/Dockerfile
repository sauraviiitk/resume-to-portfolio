FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production

# Copied first, so dependencies are only reinstalled when they change.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY src ./src
USER node
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1:8000/api/health || exit 1
CMD ["node", "src/server.js"]
