import nodemailer from 'nodemailer';

let transporter;

export async function sendVerificationOtp({ to, otp, expiresInMinutes }) {
  const from = process.env.MAIL_FROM;
  const password = process.env.MAIL_PASS;
  if (!from || !password) {
    throw new Error('MAIL_FROM and MAIL_PASS must be configured to send verification emails');
  }

  transporter ||= nodemailer.createTransport({
    service: 'gmail',
    auth: { user: from, pass: password },
  });

  await transporter.sendMail({
    from: `"Guru govind singh educational society's technical campus kandra" <${from}>`,
    to,
    subject: 'GGSESTC verification code',
    text: `Your verification code is ${otp}. It expires in ${expiresInMinutes} minutes.`,
    html: `<p>Your GGSESTC Academy verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>This code expires in ${expiresInMinutes} minutes.</p>`,
  });
}
