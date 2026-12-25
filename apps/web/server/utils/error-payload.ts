export function createApiErrorPayload(error: {
  statusCode?: number;
  statusMessage?: string;
  message?: string;
  data?: unknown;
}, requestId: string) {
  const statusCode =
    typeof error.statusCode === 'number' && error.statusCode >= 400
      ? error.statusCode
      : 500;
  const data =
    error.data && typeof error.data === 'object'
      ? (error.data as { code?: string; details?: unknown })
      : undefined;
  const statusCodes: Record<number, string> = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    422: 'VALIDATION_ERROR',
    429: 'TOO_MANY_REQUESTS',
    500: 'INTERNAL_SERVER_ERROR',
    503: 'SERVICE_UNAVAILABLE',
  };
  const code = data?.code || statusCodes[statusCode] || 'HTTP_ERROR';
  const messages: Record<number, string> = {
    400: 'O pedido enviado é inválido.',
    401: 'Autenticação necessária.',
    403: 'Não tem autorização para realizar esta operação.',
    404: 'O recurso solicitado não foi encontrado.',
    409: 'O pedido conflita com o estado atual do recurso.',
    422: 'Os dados enviados não podem ser processados.',
    429: 'Demasiados pedidos. Tente novamente mais tarde.',
    500: 'Ocorreu um erro interno.',
    503: 'O serviço está temporariamente indisponível.',
  };
  const message =
    statusCode >= 500
      ? messages[statusCode] ?? 'Ocorreu um erro interno.'
      : messages[statusCode] ?? error.message;
  const body: Record<string, unknown> = {
    error: {
      code,
      message,
      requestId,
    },
  };

  if (code === 'VALIDATION_ERROR' && data?.details !== undefined) {
    (body.error as Record<string, unknown>).details = data.details;
  }

  return { statusCode, body };
}
