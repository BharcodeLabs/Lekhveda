import assert from 'node:assert/strict';
import handler from '../api/health.js';

function response() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

process.env.LEKHVEDA_DATA_REPO = 'BharcodeLabs/lekhveda-data';
process.env.LEKHVEDA_DATA_TOKEN = 'test-token';
process.env.LEKHVEDA_SESSION_SECRET = 'x'.repeat(48);
process.env.LEKHVEDA_OWNER_EMAIL = 'owner@example.test';
process.env.LEKHVEDA_OWNER_PASSWORD_HASH = 'test-hash';

const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.github.com/repos/BharcodeLabs/lekhveda-data');
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    return { ok: true, status: 200 };
  };
  const healthy = response();
  await handler({ method: 'GET' }, healthy);
  assert.equal(healthy.statusCode, 200);
  assert.equal(healthy.body.status, 'restricted-pilot');
  assert.equal(healthy.body.productionReady, false);
  assert.equal(healthy.body.accountingDataAllowed, false);
  assert.equal(healthy.body.storageReachable, true);
  assert.equal(healthy.headers['Cache-Control'], 'no-store');

  globalThis.fetch = async () => ({ ok: false, status: 403 });
  const denied = response();
  await handler({ method: 'GET' }, denied);
  assert.equal(denied.statusCode, 503);
  assert.equal(denied.body.cloudStorage, 'unavailable');

  delete process.env.LEKHVEDA_DATA_TOKEN;
  const missing = response();
  await handler({ method: 'GET' }, missing);
  assert.equal(missing.statusCode, 503);
  assert.equal(missing.body.productionReady, false);

  const method = response();
  await handler({ method: 'POST' }, method);
  assert.equal(method.statusCode, 405);
  console.log('Health endpoint checks passed.');
} finally {
  globalThis.fetch = originalFetch;
}
