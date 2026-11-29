import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';

test('School Management API health check', async (t) => {
  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());

  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/health`);
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.status, 'ok');
  assert.equal(data.service, 'oakridge-sms-api');
});
