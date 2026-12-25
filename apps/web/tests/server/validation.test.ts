import { describe, expect, it } from 'vitest';
import { z } from 'zod';

describe('Zod HTTP validation schemas', () => {
  it('normalizes and infers valid input', () => {
    const schema = z.object({
      name: z.string().trim().min(1),
      enabled: z.string().transform((value) => value === 'true'),
    });

    const result = schema.parse({ name: '  CarroEmDia  ', enabled: 'true' });

    expect(result).toEqual({ name: 'CarroEmDia', enabled: true });
  });

  it('rejects external input without guessing', () => {
    const schema = z.object({ limit: z.coerce.number().int().positive() });

    expect(schema.safeParse({ limit: 'abc' }).success).toBe(false);
  });
});
