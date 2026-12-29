import tailwindcss from '@tailwindcss/vite';
import { isOpenApiEnabled } from './server/utils/openapi-policy';

const openApiEnabled = isOpenApiEnabled(
  process.env.NODE_ENV,
  process.env.NUXT_OPENAPI_ENABLED,
);
const isProduction = process.env.NODE_ENV === 'production';

export default defineNuxtConfig({
  modules: ['@nuxt/eslint'],
  compatibilityDate: '2025-07-15',
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  runtimeConfig: {
    databaseUrl: '',
    public: {
      apiBase: '/api/v1',
    },
  },
  nitro: {
    errorHandler: '~~/server/utils/error-handler.ts',
    ignore:
      isProduction ? ['api/test-errors/**'] : [],
    experimental: {
      openAPI: openApiEnabled,
    },
    openAPI:
      openApiEnabled
        ? {
            route: '/api/v1/openapi.json',
            production: false,
            meta: {
              title: 'CarroEmDia API',
              version: '1.0.0',
            },
            ui: {
              scalar: {
                route: '/api/v1/docs',
              },
              swagger: false,
            },
          }
        : undefined,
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
