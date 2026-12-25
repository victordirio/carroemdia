import { ApiError } from '~/utils/api-error';

type ApiClient = typeof $fetch;

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig();
  const api = $fetch.create({
    baseURL: config.public.apiBase,
    timeout: 10_000,
    onRequestError({ error }) {
      throw new ApiError(0, error.message);
    },
    onResponseError({ response }) {
      throw new ApiError(response.status, response.statusText, response._data);
    },
  });

  return {
    provide: {
      api,
    },
  };
});

declare module '#app' {
  interface NuxtApp {
    $api: ApiClient;
  }
}

declare module 'vue' {
  interface ComponentCustomProperties {
    $api: ApiClient;
  }
}

export {};
