import { describe, expect, it } from 'vitest';
import { isOpenApiEnabled } from '../../server/utils/openapi-policy';

describe('OpenAPI exposure policy', () => {
  it('allows documentation only outside production', () => {
    expect(isOpenApiEnabled('development', 'true')).toBe(true);
  });

  it('disables documentation in production even when requested', () => {
    expect(isOpenApiEnabled('production', 'true')).toBe(false);
  });

  it('requires explicit opt-in', () => {
    expect(isOpenApiEnabled('development', 'false')).toBe(false);
    expect(isOpenApiEnabled('development', undefined)).toBe(false);
  });
});
