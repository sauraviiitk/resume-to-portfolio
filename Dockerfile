# The whole app in one container, for hosts that run a single service.
# docker-compose.yml runs the frontend and backend separately instead.
FROM node:24-alpine AS website
WORKDIR /app
COPY Frontend/package.json Frontend/package-lock.json ./
RUN npm ci
COPY Frontend/index.html Frontend/vite.config.js ./
COPY Frontend/public ./public
COPY Frontend/src ./src
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production WEBSITE_DIR=/app/website
COPY Backend/package.json Backend/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY Backend/src ./src
COPY --from=website /app/dist ./website
USER node
EXPOSE 8000
CMD ["node", "src/server.js"]
