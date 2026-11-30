// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  output: 'server',
  trailingSlash: 'ignore',
  adapter: node({
    mode: 'standalone',
  }),
  server: {
    host: true,
    port: 4321,
  },
  security: {
    // Reverse proxy Dokploy mengubah host/proto internal, sehingga Origin browser
    // tidak sama dengan request.url. Cookie sesi sudah SameSite=Lax + HttpOnly.
    checkOrigin: false
  },
});
