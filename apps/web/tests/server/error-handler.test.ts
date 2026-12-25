import { describe, expect, it } from 'vitest';
import { createApiErrorPayload } from '../../server/utils/error-payload';

const requestId = '550e8400-e29b-41d4-a716-446655440000';

describe('centralized API error payload', () => {
  it.each([
    [400, 'BAD_REQUEST'],
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [422, 'VALIDATION_ERROR'],
    [429, 'TOO_MANY_REQUESTS'],
    [500, 'INTERNAL_SERVER_ERROR'],
    [503, 'SERVICE_UNAVAILABLE'],
  ])('preserves status %i and maps code %s', (statusCode, code) => {
    const { statusCode: actualStatus, body } = createApiErrorPayload(
      { statusCode, statusMessage: code, message: 'internal detail' },
      requestId,
    );

    expect(actualStatus).toBe(statusCode);
    expect(body.error).toMatchObject({
      code,
      requestId,
    });
  });

  it('does not expose internal error details for 500', () => {
    const { body } = createApiErrorPayload(
      {
        statusCode: 500,
        message: 'SQL password=secret /internal/path',
        data: { internal: 'sensitive' },
      },
      requestId,
    );

    expect(body.error).not.toHaveProperty('stack');
    expect(JSON.stringify(body)).not.toContain('SQL');
    expect(JSON.stringify(body)).not.toContain('/internal/path');
  });

  it('includes details only for validation errors', () => {
    const { body } = createApiErrorPayload(
      {
        statusCode: 422,
        data: { code: 'VALIDATION_ERROR', details: { fieldErrors: { name: ['required'] } } },
      },
      requestId,
    );

    expect(body.error).toHaveProperty('details');
  });
});
