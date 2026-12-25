export function isOpenApiEnabled(
  nodeEnv: string | undefined,
  flag: string | undefined,
): boolean {
  return nodeEnv !== 'production' && flag === 'true';
}
