import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

/**
 * HTTPS en développement : la caméra (Kawaii Cam) et le micro (chat vocal) exigent un contexte
 * sécurisé, et les téléphones ouvrent la page par l'adresse réseau de l'ordinateur
 * (https://192.168.x.x:5173). Certificat auto-signé : chaque téléphone doit accepter
 * l'avertissement une fois. MMG_HTTP=1 repasse en HTTP simple (sans caméra ni micro sur téléphone).
 *
 * Le WebSocket des salons passe par la même origine (wss://<hôte>:5173/ws), relayé ici vers le
 * serveur de salons (npm run server, port 2567 ou MMG_PORT) : pas de contenu mixte ni de second
 * certificat à accepter.
 */
const http = process.env.MMG_HTTP === '1';
const wsTarget = `ws://localhost:${process.env.MMG_PORT ?? 2567}`;
const proxy = { '/ws': { target: wsTarget, ws: true } };

export default defineConfig({
  base: './',
  plugins: http ? [] : [basicSsl({ name: 'moshi-moshi-gun' })],
  server: { proxy },
  // Pré-optimisé dès le démarrage (sinon Vite recharge la page au premier import dynamique de la Kawaii Cam)
  optimizeDeps: { include: ['@mediapipe/tasks-vision'] },
  preview: { proxy },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
});
