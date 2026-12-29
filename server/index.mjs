import { createServer } from 'node:http';
import { runInference } from './adapter.mjs';

const host = process.env.ADAPTER_HOST || '127.0.0.1';
const port = Number(process.env.ADAPTER_PORT || 8787);
const maxBodyBytes = 12 * 1024 * 1024;

function sendJson(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/api/health') {
    sendJson(response, 200, { ok: true, service: 'calibr-inference-adapter' });
    return;
  }
  if (request.method !== 'POST' || request.url !== '/api/infer') {
    sendJson(response, 404, { error: 'Not found.' });
    return;
  }
  if (!request.headers['content-type']?.includes('application/json')) {
    sendJson(response, 415, { error: 'Content-Type must be application/json.' });
    return;
  }

  try {
    let body = '';
    for await (const chunk of request) {
      body += chunk;
      if (Buffer.byteLength(body) > maxBodyBytes) {
        sendJson(response, 413, { error: 'Request is too large. Limit is 12 MB.' });
        request.destroy();
        return;
      }
    }
    const input = JSON.parse(body);
    const result = await runInference(input);
    sendJson(response, 200, result);
  } catch (error) {
    sendJson(response, 400, { error: error instanceof Error ? error.message : 'Inference request failed.' });
  }
});

server.listen(port, host, () => {
  console.log(`Calibr inference adapter listening at http://${host}:${port}`);
});
