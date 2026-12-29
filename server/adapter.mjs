import { isIP } from 'node:net';

const MAX_ROWS = 5000;
const REQUEST_TIMEOUT_MS = 30_000;

function isPrivateAddress(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host === '::1' || host === '::') return true;
  if (host.endsWith('.local') || host.endsWith('.internal')) return true;
  if (isIP(host) === 4) {
    const parts = host.split('.').map(Number);
    return parts[0] === 10 || parts[0] === 127 || parts[0] === 0 ||
      (parts[0] === 169 && parts[1] === 254) ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 192 && parts[1] === 168);
  }
  return false;
}

function getPredictionRows(payload, expectedCount) {
  const candidate = Array.isArray(payload) ? payload :
    payload?.predictions ?? payload?.results ?? payload?.data;
  if (!Array.isArray(candidate)) {
    throw new Error('Endpoint response must be an array or contain a predictions, results, or data array.');
  }
  if (candidate.length !== expectedCount) {
    throw new Error(`Endpoint returned ${candidate.length} predictions for ${expectedCount} input rows.`);
  }
  return candidate.map((item, index) => {
    const value = item && typeof item === 'object'
      ? item.prediction ?? item.label ?? item.output ?? item.score ?? item.probability
      : item;
    if (value === undefined || value === null || (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean')) {
      throw new Error(`Prediction at row ${index + 1} has no supported scalar value.`);
    }
    return value;
  });
}

export async function runInference({ url, name, apiKey, rows }) {
  if (typeof url !== 'string' || typeof name !== 'string' || !Array.isArray(rows) || rows.length === 0) {
    throw new Error('Provide an endpoint URL, deployment name, and at least one input row.');
  }
  if (rows.length > MAX_ROWS) throw new Error(`A maximum of ${MAX_ROWS} rows can be sent per request.`);
  if (rows.some(row => !row || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('Every input row must be a JSON object.');
  }

  let endpoint;
  try { endpoint = new URL(url); } catch { throw new Error('Enter a valid absolute endpoint URL.'); }
  if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error('Only HTTP and HTTPS endpoints are supported.');
  if (process.env.ALLOW_PRIVATE_ENDPOINTS !== 'true' && isPrivateAddress(endpoint.hostname)) {
    throw new Error('Private and local network endpoints are blocked by default. Set ALLOW_PRIVATE_ENDPOINTS=true only for a trusted local deployment.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const headers = { 'content-type': 'application/json', accept: 'application/json' };
    if (apiKey) headers.authorization = `Bearer ${apiKey}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: name, inputs: rows }),
      signal: controller.signal,
      redirect: 'error',
    });
    if (!response.ok) throw new Error(`Model endpoint returned HTTP ${response.status}.`);
    const payload = await response.json();
    const predictions = getPredictionRows(payload, rows.length);
    return { predictions, count: predictions.length };
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Model endpoint timed out after 30 seconds.');
    if (error instanceof SyntaxError) throw new Error('Model endpoint did not return valid JSON.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
