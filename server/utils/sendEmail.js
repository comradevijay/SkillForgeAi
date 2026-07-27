// Sends transactional email via Brevo's REST API (https://api.brevo.com)
// instead of raw SMTP. This matters specifically because Render (and many
// other free-tier hosts) block outbound SMTP ports 25/465/587 entirely —
// no SMTP library can get through, regardless of host/port/IPv4 settings.
// Brevo's API runs over plain HTTPS (port 443), which is never blocked.
//
// Setup: create a free Brevo account (https://www.brevo.com, 300 emails/day
// free), verify a sender email under Senders & IP, then create an API key
// under Settings > API Keys. Put that key in BREVO_API_KEY, and the verified
// sender address in EMAIL_FROM.
const sendEmail = async ({ to, subject, html, text }) => {
  if (!process.env.BREVO_API_KEY || !process.env.EMAIL_FROM) {
    throw new Error('Email service is not configured on the server');
  }

  // EMAIL_FROM may be "Name <email@example.com>" or just "email@example.com"
  const match = process.env.EMAIL_FROM.match(/^(.*)<(.+)>$/);
  const senderName = match ? match[1].trim() || 'SkillForge' : 'SkillForge';
  const senderEmail = match ? match[2].trim() : process.env.EMAIL_FROM.trim();

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'api-key': process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Brevo API error (${res.status}): ${body || res.statusText}`);
  }
};

export default sendEmail;