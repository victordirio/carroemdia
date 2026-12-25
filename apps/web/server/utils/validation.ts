import { z } from 'zod';
import { createError, getQuery, readBody } from 'h3';
import type { H3Event } from 'h3';

export type ValidationTarget = 'body' | 'query' | 'params';

export async function validateBody<T extends z.ZodType>(
  event: H3Event,
  schema: T,
): Promise<z.infer<T>> {
  return validate(event, schema, await readBody(event));
}

export function validateQuery<T extends z.ZodType>(
  event: H3Event,
  schema: T,
): z.infer<T> {
  return validate(event, schema, getQuery(event));
}

export function validateParams<T extends z.ZodType>(
  event: H3Event,
  schema: T,
  params: Record<string, string | undefined>,
): z.infer<T> {
  return validate(event, schema, params);
}

function validate<T extends z.ZodType>(
  event: H3Event,
  schema: T,
  input: unknown,
): z.infer<T> {
  const result = schema.safeParse(input);

  if (result.success) {
    return result.data;
  }

  throw createError({
    statusCode: 422,
    statusMessage: 'VALIDATION_ERROR',
    message: 'Os dados enviados são inválidos.',
    data: {
      code: 'VALIDATION_ERROR',
      details: z.flattenError(result.error),
    },
  });
}
