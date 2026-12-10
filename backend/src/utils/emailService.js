import nodemailer from 'nodemailer';

export function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

function createTransporter() {
  if (!isSmtpConfigured()) return null;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

export async function sendTransactionalEmail({ to, subject, html, text }) {
  const transporter = createTransporter();

  if (!transporter) {
    return {
      sent: false,
      providerConfigured: false,
      reason:
        'SMTP email provider is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in backend/.env to enable real email delivery.'
    };
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || '"Shohor Toly" <noreply@shohortoly.local>',
    to,
    subject,
    text,
    html
  });

  return {
    sent: true,
    providerConfigured: true
  };
}