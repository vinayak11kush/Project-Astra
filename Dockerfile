FROM node:22-alpine
WORKDIR /app
COPY server/index.mjs ./server/index.mjs
ENV NODE_ENV=production PORT=3001
EXPOSE 3001
USER node
CMD ["node", "server/index.mjs"]
