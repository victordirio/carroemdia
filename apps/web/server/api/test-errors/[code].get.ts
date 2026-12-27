import { createError } from 'h3';

const supportedCodes = new Set([
  '400','401','403','404','409','422','429','500','503',
]);

export default defineEventHandler((event) => {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.NUXT_ENABLE_TEST_ERRORS !== 'true'
  ) {
    throw createError({ statusCode: 404, statusMessage: 'NOT_FOUND' });
  }

  const code = getRouterParam(event, 'code');
  if (!code || !supportedCodes.has(code)) {
    throw createError({ statusCode: 404, statusMessage: 'NOT_FOUND' });
  }

  const statusCode = Number(code);
  const internalCode: Record<number, string> = {
    400: 'BAD_REQUEST', 401: 'UNAUTHORIZED', 403: 'FORBIDDEN',
    404: 'NOT_FOUND', 409: 'CONFLICT', 422: 'VALIDATION_ERROR',
    429: 'TOO_MANY_REQUESTS', 500: 'INTERNAL_SERVER_ERROR',
    503: 'SERVICE_UNAVAILABLE',
  };

  throw createError({
    statusCode,
    statusMessage: internalCode[statusCode],
    message: statusCode === 422
      ? 'Os dados enviados são inválidos.'
      : `Erro HTTP controlado ${statusCode}.`,
    data: statusCode === 422
      ? { code: 'VALIDATION_ERROR', details: { fieldErrors: { test: ['valor inválido'] } } }
      : statusCode === 500
        ? { code: 'INTERNAL_SERVER_ERROR', secret: 'should-not-leak', internalPath: '/server/private' }
        : { code: internalCode[statusCode] },
  });
});
