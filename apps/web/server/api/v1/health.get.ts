import { healthResponseSchema } from '~~/shared/schemas/http';

defineRouteMeta({
  openAPI: {
    tags: ['Health'],
    description: 'Verifica se o processo da API Nitro consegue responder.',
    responses: {
      200: {
        description: 'Aplicação operacional.',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['service', 'status', 'timestamp'],
              properties: {
                service: { type: 'string', example: 'carroemdia-api' },
                status: { type: 'string', enum: ['ok'] },
                timestamp: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
});

export default defineEventHandler(() => {
  return healthResponseSchema.parse({
    service: 'carroemdia-api',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});
