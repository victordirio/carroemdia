import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:3001/api/v1',
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'pt' },
      title: 'CarroEmDia — O teu carro. Toda a sua história.',
      meta: [
        {
          name: 'description',
          content:
            'Gestão de oficinas e histórico digital de manutenção automóvel, acessível por QR Code.',
        },
      ],
    },
  },
});
