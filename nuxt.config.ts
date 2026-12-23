// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-08-06',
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
