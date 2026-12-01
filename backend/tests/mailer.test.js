import assert from 'node:assert/strict';
import test from 'node:test';
import { sendVerificationOtp } from '../src/mailer.js';

const MAIL_ENVIRONMENT_VARIABLES = [
  'MAIL_FROM',
  'MAIL_PASS',
  'RESEND_API_KEY',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_REFRESH_TOKEN',
];

function setMailEnvironment(t, values, fetchImplementation) {
  const previous = Object.fromEntries(
    MAIL_ENVIRONMENT_VARIABLES.map((name) => [name, process.env[name]])
  );
  const previousFetch = globalThis.fetch;
  for (const name of MAIL_ENVIRONMENT_VARIABLES) delete process.env[name];
  Object.assign(process.env, values);
  globalThis.fetch = fetchImplementation;
  t.after(() => {
    for (const name of MAIL_ENVIRONMENT_VARIABLES) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
    globalThis.fetch = previousFetch;
  });
}

function setResendEnvironment(t, fetchImplementation) {
  setMailEnvironment(t, {
    RESEND_API_KEY: 'test-resend-key',
    MAIL_FROM: 'noreply@example.com',
  }, fetchImplementation);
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

test('sends verification email with Gmail API', async (t) => {
  const requests = [];
  setMailEnvironment(t, {
    MAIL_FROM: 'sender@gmail.com',
    GOOGLE_CLIENT_ID: 'test-client-id',
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    GOOGLE_REFRESH_TOKEN: 'test-refresh-token',
  }, async (url, options) => {
    requests.push({ url, options });
    if (url === 'https://oauth2.googleapis.com/token') {
      return new Response(JSON.stringify({ access_token: 'test-access-token' }), { status: 200 });
    }
    return new Response(JSON.stringify({ id: 'gmail_message_123' }), { status: 200 });
  });

  await sendVerificationOtp({ to: 'student@example.com', otp: '123456', expiresInMinutes: 10 });

  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, 'https://oauth2.googleapis.com/token');
  assert.equal(requests[0].options.method, 'POST');
  assert.equal(
    new URLSearchParams(requests[0].options.body).get('refresh_token'),
    'test-refresh-token'
  );
  assert.equal(
    requests[1].url,
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'
  );
  assert.equal(requests[1].options.headers.Authorization, 'Bearer test-access-token');

  const { raw } = JSON.parse(requests[1].options.body);
  const mimeMessage = Buffer.from(raw, 'base64url').toString('utf8');
  assert.match(mimeMessage, /To: student@example\.com/);
  assert.match(mimeMessage, /Subject: GGSESTC verification code/);
  const boundary = mimeMessage.match(/boundary="([^"]+)"/)[1];
  const plainTextPart = mimeMessage
    .split('Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n')[1]
    .split(`\r\n--${boundary}`)[0]
    .replace(/\r\n/g, '');
  assert.equal(
    Buffer.from(plainTextPart, 'base64').toString('utf8'),
    'Your verification code is 123456. It expires in 10 minutes.'
  );
});

test('reports Gmail API authorization errors', async (t) => {
  setMailEnvironment(t, {
    MAIL_FROM: 'sender@gmail.com',
    GOOGLE_CLIENT_ID: 'test-client-id',
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    GOOGLE_REFRESH_TOKEN: 'test-refresh-token',
  }, async () => new Response(
    JSON.stringify({ error: 'invalid_grant', error_description: 'Refresh token is invalid' }),
    { status: 400 }
  ));

  await assert.rejects(
    sendVerificationOtp({ to: 'student@example.com', otp: '123456', expiresInMinutes: 10 }),
    (error) => {
      assert.equal(error.code, 'GOOGLE_OAUTH_400');
      assert.match(error.message, /Refresh token is invalid/);
      return true;
    }
  );
});

test('rejects incomplete Gmail API OAuth configuration instead of falling back to SMTP', async (t) => {
  setMailEnvironment(t, {
    MAIL_FROM: 'sender@gmail.com',
    MAIL_PASS: 'smtp-password',
    GOOGLE_CLIENT_ID: 'test-client-id',
  }, async () => {
    throw new Error('Fetch should not be called for incomplete configuration');
  });

  await assert.rejects(
    sendVerificationOtp({ to: 'student@example.com', otp: '123456', expiresInMinutes: 10 }),
    /Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN/
  );
});
