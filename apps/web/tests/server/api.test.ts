import { describe, expect, it } from 'vitest';
import { fetch, setup } from '@nuxt/test-utils/e2e';

process.env.NUXT_ENABLE_TEST_ERRORS = 'true';

await setup({
  server: true,
  dev: true,
  env: { NUXT_ENABLE_TEST_ERRORS: 'true' },
});

const requestIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const errorCases = [
  [400, 'BAD_REQUEST'],
  [401, 'UNAUTHORIZED'],
  [403, 'FORBIDDEN'],
  [404, 'NOT_FOUND'],
  [409, 'CONFLICT'],
  [422, 'VALIDATION_ERROR'],
  [429, 'TOO_MANY_REQUESTS'],
  [500, 'INTERNAL_SERVER_ERROR'],
  [503, 'SERVICE_UNAVAILABLE'],
] as const;

describe('Nitro API', () => {
  it('returns health JSON', async () => {
    const response = await fetch('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('x-request-id')).toMatch(requestIdPattern);
    const data = await response.json();
    expect(data).toMatchObject({
      service: 'carroemdia-api',
      status: 'ok',
    });
    expect(Number.isNaN(Date.parse(data.timestamp))).toBe(false);
  });

  it('returns a structured 404', async () => {
    const response = await fetch('/api/v1/not-found');
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(response.headers.get('x-request-id')).toMatch(requestIdPattern);
    expect(data).toMatchObject({
      error: { code: 'NOT_FOUND', requestId: expect.any(String) },
    });
  });

  it.each(errorCases)(
    'returns the real Nitro/H3 contract for %i',
    async (status, code) => {
      const response = await fetch(`/api/test-errors/${status}`);
      const data = await response.json();
      const requestId = response.headers.get('x-request-id');

      expect(response.status).toBe(status);
      expect(response.headers.get('content-type')).toContain(
        'application/json',
      );
      expect(requestId).toMatch(requestIdPattern);
      expect(data.error.code).toBe(code);
      expect(data.error.requestId).toBe(requestId);
      expect(typeof data.error.message).toBe('string');

      if (status === 422) {
        expect(data.error.details).toEqual({
          fieldErrors: { test: ['valor inválido'] },
        });
      }

      const serialized = JSON.stringify(data);
      expect(serialized).not.toContain('stack');
      expect(serialized).not.toContain('secret');
      expect(serialized).not.toContain('/server/private');
    },
  );
});
