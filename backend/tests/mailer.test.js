import assert from 'node:assert/strict';
import test from 'node:test';
import { sendVerificationOtp } from '../src/mailer.js';

function setResendEnvironment(t, fetchImplementation) {
  const previous = {
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.MAIL_FROM,
    fetch: globalThis.fetch,
  };
  process.env.RESEND_API_KEY = 'test-resend-key';
  process.env.MAIL_FROM = 'noreply@example.com';
  globalThis.fetch = fetchImplementation;
  t.after(() => {
    if (previous.apiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previous.apiKey;
    if (previous.from === undefined) delete process.env.MAIL_FROM;
    else process.env.MAIL_FROM = previous.from;
    globalThis.fetch = previous.fetch;
  });
}

test('sends verification email with Resend API', async (t) => {
  let request;
  setResendEnvironment(t, async (url, options) => {
    request = { url, options };
    return new Response(JSON.stringify({ id: 'email_test_123' }), { status: 200 });
  });

  await sendVerificationOtp({ to: 'student@example.com', otp: '123456', expiresInMinutes: 10 });

  assert.equal(request.url, 'https://api.resend.com/emails');
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers.Authorization, 'Bearer test-resend-key');
  assert.deepEqual(JSON.parse(request.options.body), {
    from: `"Guru govind singh educational society's technical campus kandra" <noreply@example.com>`,
    to: 'student@example.com',
    subject: 'GGSESTC verification code',
    text: 'Your verification code is 123456. It expires in 10 minutes.',
    html: '<p>Your GGSESTC Academy verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">123456</p><p>This code expires in 10 minutes.</p>',
  });
});

test('reports Resend API errors', async (t) => {
  setResendEnvironment(t, async () => new Response(
    JSON.stringify({ message: 'The sender address is not verified' }),
    { status: 403 }
  ));

  await assert.rejects(
    sendVerificationOtp({ to: 'student@example.com', otp: '123456', expiresInMinutes: 10 }),
    (error) => {
      assert.equal(error.code, 'RESEND_403');
      assert.match(error.message, /sender address is not verified/);
      return true;
    }
  );
});
