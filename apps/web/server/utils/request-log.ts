const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function sanitizeRequestPath(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);

  return `/${segments
    .map((segment, index) => {
      const previous = segments[index - 1]?.toLowerCase();
      const isSensitivePosition =
        previous === 'v' ||
        previous === 'qr' ||
        previous === 'token' ||
        previous === 'vehicle';
      const isOpaqueSegment =
        UUID_PATTERN.test(segment) ||
        (segment.length >= 20 && /^[a-z0-9_-]+$/i.test(segment));

      return isSensitivePosition || isOpaqueSegment
        ? '[redacted]'
        : segment;
    })
    .join('/')}`;
}
