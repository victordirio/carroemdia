import { describe, expect, it } from 'vitest';
import { sanitizeRequestPath } from '../../server/utils/request-log';

describe('request log sanitization', () => {
  it('redacts vehicle, QR and opaque route segments', () => {
    expect(sanitizeRequestPath('/v/demo-token')).toBe('/v/[redacted]');
    expect(
      sanitizeRequestPath(
        '/qr/550e8400-e29b-41d4-a716-446655440000',
      ),
    ).toBe('/qr/[redacted]');
  });

  it('preserves static operational routes', () => {
    expect(sanitizeRequestPath('/api/v1/health')).toBe('/api/v1/health');
  });
});
