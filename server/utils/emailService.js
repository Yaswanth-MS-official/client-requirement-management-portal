const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

if (env.smtp.host && env.smtp.user && env.smtp.pass) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
}

const sendEmail = async ({ to, subject, html, text }) => {
  if (!to) return;
  if (!transporter) {
    console.log(`[Email Service - Dev Fallback] To: ${to} | Subject: ${subject}`);
    return { mocked: true };
  }
  try {
    return await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text: text || subject,
      html: html || `<p>${text || subject}</p>`,
    });
  } catch (err) {
    console.error('Email send error:', err.message);
    return { error: err.message };
  }
};

module.exports = { sendEmail };
