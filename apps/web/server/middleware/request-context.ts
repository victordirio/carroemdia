import { randomUUID } from 'node:crypto';
import { getMethod, getRequestURL, setHeader } from 'h3';
import { sanitizeRequestPath } from '../utils/request-log';

export default defineEventHandler((event) => {
  const requestId = randomUUID();

  event.context.requestId = requestId;
  setHeader(event, 'x-request-id', requestId);
  console.info('request_started', {
    requestId,
    method: getMethod(event),
    path: sanitizeRequestPath(getRequestURL(event).pathname),
  });
});
