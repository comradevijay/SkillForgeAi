import nodemailer from 'nodemailer';

// Reuse a single transporter across the app instead of creating a new
// connection on every email send.
let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    // true for port 465, false for other ports (STARTTLS)
    secure: Number(process.env.EMAIL_PORT) === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    // Force IPv4. Some hosts (e.g. Render) have no outbound IPv6 route, and
    // Node's default DNS resolution can still hand back an IPv6 address for
    // smtp.gmail.com, which then fails with ENETUNREACH.
    family: 4,
  });

  return transporter;
};

// Sends an email using the configured SMTP transporter.
// Throws if the required env vars are missing or the send fails, so callers
// (asyncHandler-wrapped controllers) can turn that into a proper HTTP error.
const sendEmail = async ({ to, subject, html, text }) => {
  if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('Email service is not configured on the server');
  }

  const mailer = getTransporter();

  await mailer.sendMail({
    from: process.env.EMAIL_FROM || `SkillForge <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });
};

export default sendEmail;