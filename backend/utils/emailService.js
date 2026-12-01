const nodemailer = require('nodemailer');

const parseBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === '') return defaultValue;
  return String(value).trim().toLowerCase() === 'true';
};

const getTransportConfig = () => {
  const host = process.env.SMTP_HOST || process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || process.env.EMAIL_PORT || 587);
  const secure = parseBoolean(process.env.SMTP_SECURE, port === 465);

  const user = (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim();
  const pass = (process.env.SMTP_PASS || process.env.EMAIL_PASS || '').trim();

  const appName = (
    process.env.APP_NAME ||
    process.env.MAIL_APP_NAME ||
    'بادل كتابك'
  ).trim();

  const fromAddress = (
    process.env.SMTP_FROM ||
    process.env.EMAIL_FROM ||
    user ||
    'no-reply@example.com'
  ).trim();

  const formattedFrom = fromAddress.includes('<')
    ? fromAddress
    : `"${appName}" <${fromAddress}>`;

  return {
    host,
    port,
    secure,
    user,
    pass,
    appName,
    from: formattedFrom,
  };
};

let cachedTransporter = null;
let cachedSignature = '';

const createTransporter = (cfg) => {
  const signature = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}:${cfg.pass}`;
  if (cachedTransporter && cachedSignature === signature) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: cfg.user && cfg.pass ? { user: cfg.user, pass: cfg.pass } : undefined,
  });
  cachedSignature = signature;
  return cachedTransporter;
};

const sendEmail = async ({ to, subject, text, html, appName, from }) => {
  const cfg = getTransportConfig();
  const activeAppName = (appName || cfg.appName).trim();
  const activeFrom = from
    ? from.includes('<')
      ? from
      : `"${activeAppName}" <${from}>`
    : appName
      ? `"${activeAppName}" <${cfg.user || 'no-reply@example.com'}>`
      : cfg.from;

  if (!cfg.user || !cfg.pass) {
    console.log('====================================================');
    console.log(`[Email Service - Dev Mode | ${activeAppName}]`);
    console.log('To:', to);
    console.log('From:', activeFrom);
    console.log('Subject:', subject);
    console.log('Text:', text);
    console.log('====================================================');
    return { mode: 'console', delivered: false };
  }

  const transporter = createTransporter(cfg);
  const info = await transporter.sendMail({
    from: activeFrom,
    to,
    subject,
    text,
    html,
  });

  return { mode: 'smtp', messageId: info.messageId, delivered: true };
};

module.exports = { sendEmail, getTransportConfig };
