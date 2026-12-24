import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-08-06',
  nitro:
    process.env.NITRO_PRESET === 'cloudflare_module'
      ? {
          experimental: { wasm: true },
          cloudflare: { nodeCompat: true },
          rollupConfig: {
            plugins: [
              {
                name: 'venn-d1',
                resolveId(id: string, importer?: string) {
                  if (
                    importer &&
                    resolve(dirname(importer), id) ===
                      fileURLToPath(new URL('./server/lib/prisma', import.meta.url))
                  )
                    return fileURLToPath(new URL('./database/prisma-d1.mjs', import.meta.url));
                  if (id === 'cloudflare:workers') return { id, external: true };
                },
              },
            ],
          },
        }
      : {},
  devtools: { enabled: false },
  modules: ['@nuxtjs/tailwindcss', '@nuxt/eslint'],
  app: {
    head: {
      title: 'Venn - Contextual Vulnerability Intelligence Platform',
      meta: [
        {
          name: 'description',
          content:
            'Context-aware vulnerability intelligence and threat watchlist matching for developers and DevOps teams.',
        },
      ],
      link: [
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap',
        },
      ],
    },
  },
});
