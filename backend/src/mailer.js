import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

let transporter;

function getResponseBody(text) {
  if (!text) return {};
  try {
    const body = JSON.parse(text);
    return body && typeof body === 'object' ? body : { message: text };
  } catch {
    return { message: text };
  }
}

function createApiError(provider, response, body, codePrefix) {
  const message = body.error_description
    || body.error?.message
    || body.message
    || response.statusText;
  const error = new Error(`${provider} request failed (${response.status}): ${message}`);
  error.code = `${codePrefix}_${response.status}`;
  return error;
}

function encodeMimePart(value) {
  const encoded = Buffer.from(value, 'utf8').toString('base64');
  return encoded.match(/.{1,76}/g)?.join('\r\n') || '';
}

function createGmailRawMessage({ from, to, text, html }) {
  if (/[\r\n]/.test(from) || /[\r\n]/.test(to)) {
    throw new Error('Email addresses cannot contain line breaks');
  }

  const boundary = `ggsestc-${crypto.randomBytes(16).toString('hex')}`;
  const mimeMessage = [
    `From: "GGSESTC Academy" <${from}>`,
    `To: ${to}`,
    'Subject: GGSESTC verification code',
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encodeMimePart(text),
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encodeMimePart(html),
    `--${boundary}--`,
    '',
  ].join('\r\n');

  return Buffer.from(mimeMessage)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function sendWithGmailApi({ from, to, text, html }) {
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  const tokenText = await tokenResponse.text();
  const tokenBody = getResponseBody(tokenText);
  if (!tokenResponse.ok) {
    throw createApiError('Google OAuth', tokenResponse, tokenBody, 'GOOGLE_OAUTH');
  }
  if (!tokenBody.access_token) {
    throw new Error('Google OAuth did not return an access token');
  }

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokenBody.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: createGmailRawMessage({ from, to, text, html }) }),
  });
  const responseText = await response.text();
  const responseBody = getResponseBody(responseText);
  if (!response.ok) {
    throw createApiError('Gmail API', response, responseBody, 'GMAIL_API');
  }
  if (!responseBody.id) {
    throw new Error('Gmail API did not return a message ID');
  }
}

export async function sendVerificationOtp({ to, otp, expiresInMinutes }) {
  const from = process.env.MAIL_FROM;
  const apiKey = process.env.RESEND_API_KEY;
  const googleOAuthVariables = [
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REFRESH_TOKEN,
  ];
  const text = `Your verification code is ${otp}. It expires in ${expiresInMinutes} minutes.`;
  const html = `<p>Your GGSESTC Academy verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>This code expires in ${expiresInMinutes} minutes.</p>`;
  const sender = from && `"Guru govind singh educational society's technical campus kandra" <${from}>`;

  if (!from) {
    throw new Error('MAIL_FROM must be configured to send verification emails');
  }

  if (googleOAuthVariables.some(Boolean)) {
    if (googleOAuthVariables.some((value) => !value)) {
      throw new Error('Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN to use Gmail API');
    }
    await sendWithGmailApi({ from, to, text, html });
    return;
  }

  if (apiKey) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: sender, to, subject: 'GGSESTC verification code', text, html }),
    });
    const responseText = await response.text();
    const responseBody = getResponseBody(responseText);

    if (!response.ok) {
      throw createApiError('Resend API', response, responseBody, 'RESEND');
    }
    if (!responseBody.id) {
      throw new Error('Resend API did not return an email ID');
    }
    return;
  }

  const password = process.env.MAIL_PASS;
  if (!password) {
    throw new Error('Configure Gmail API OAuth, RESEND_API_KEY, or MAIL_PASS for Gmail SMTP');
  }

  transporter ||= nodemailer.createTransport({
    service: 'gmail',
    auth: { user: from, pass: password },
  });

  const result = await transporter.sendMail({
    from: sender,
    to,
    subject: 'GGSESTC verification code',
    text,
    html,
  });

  if (result.accepted.length === 0) {
    throw new Error('SMTP server did not accept the verification email recipient');
  }
}
