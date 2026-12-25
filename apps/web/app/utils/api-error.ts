export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly data?: unknown,
  ) {
    super(message || 'Ocorreu um erro ao comunicar com a API.');
    this.name = 'ApiError';
  }
}
