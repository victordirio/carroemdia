import { describe, expect, it } from 'vitest';
import { fetch, setup } from '@nuxt/test-utils/e2e';

await setup({
  server: true,
});

describe('Nitro API', () => {
  it('returns health JSON', async () => {
    const response = await fetch('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('x-request-id')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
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
    expect(response.headers.get('x-request-id')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(data).toMatchObject({
      error: { code: 'NOT_FOUND', requestId: expect.any(String) },
    });
  });
});
