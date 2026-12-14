# Moshi Moshi Gun : image de production.
# Un seul processus Node sert le jeu (dist/) ET le WebSocket des salons (wss://<domaine>/ws).
# Port : variable PORT (3000 par défaut ici). Mettre le domaine en HTTPS (caméra/micro l'exigent).

# ---------- Build ----------
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# prebuild : polices JP, copie de l'art (assets/ → public/assets/), fichiers MediaPipe ; puis tsc + vite build
RUN npm run build

# ---------- Exécution ----------
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 MMG_HOST=0.0.0.0
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server ./server
COPY src/net/protocol.ts ./src/net/protocol.ts
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.ts"]
