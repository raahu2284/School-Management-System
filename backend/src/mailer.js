import nodemailer from 'nodemailer';

let transporter;

export async function sendVerificationOtp({ to, otp, expiresInMinutes }) {
  const from = process.env.MAIL_FROM;
  const apiKey = process.env.RESEND_API_KEY;
  const text = `Your verification code is ${otp}. It expires in ${expiresInMinutes} minutes.`;
  const html = `<p>Your GGSESTC Academy verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>This code expires in ${expiresInMinutes} minutes.</p>`;
  const sender = from && `"Guru govind singh educational society's technical campus kandra" <${from}>`;

  if (!from) {
    throw new Error('MAIL_FROM must be configured to send verification emails');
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
    let responseBody;
    try {
      responseBody = responseText ? JSON.parse(responseText) : {};
    } catch {
      responseBody = {};
    }

    if (!response.ok) {
      const error = new Error(
        `Resend API request failed (${response.status}): ${responseBody.message || responseText || response.statusText}`
      );
      error.code = `RESEND_${response.status}`;
      throw error;
    }
    if (!responseBody.id) {
      throw new Error('Resend API did not return an email ID');
    }
    return;
  }

  const password = process.env.MAIL_PASS;
  if (!password) {
    throw new Error('Set RESEND_API_KEY or configure MAIL_PASS for Gmail SMTP');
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
