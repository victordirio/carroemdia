import { createError } from 'h3';

export interface ApiErrorDetails {
  code: string;
  message: string;
  requestId: string;
  details?: unknown;
}

export function createApiError(
  statusCode: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return createError({
    statusCode,
    statusMessage: code,
    message,
    data: details ? { code, details } : { code },
  });
}
