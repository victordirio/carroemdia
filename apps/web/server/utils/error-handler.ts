import { send, setResponseHeader, setResponseStatus } from 'h3';
import { defineNitroErrorHandler } from 'nitropack/runtime';
import { createApiErrorPayload } from './error-payload';

export default defineNitroErrorHandler((error, event) => {
  const requestId =
    typeof event.context.requestId === 'string'
      ? event.context.requestId
      : 'unknown';
  const { statusCode, body } = createApiErrorPayload(error, requestId);

  setResponseStatus(event, statusCode);
  setResponseHeader(event, 'content-type', 'application/json');
  setResponseHeader(event, 'x-request-id', requestId);
  return send(event, JSON.stringify(body));
});
