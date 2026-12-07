import nodemailer, { type Transporter } from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';

export interface InquiryEmailPayload {
  name: string;
  phone: string;
  email: string;
  doctor: string;
  service: string;
  preferredDate: string;
  preferredTime: string;
  message: string;
  sourcePage: string;
  submittedAt: string;
}

export interface MailResult {
  sent: boolean;
  messageId?: string;
  reason?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isAppointmentRequest(payload: InquiryEmailPayload): boolean {
  if (payload.preferredDate || payload.preferredTime || payload.doctor) return true;
  return /appointment|book/i.test(payload.sourcePage);
}

function getTransporter(): Transporter<SMTPTransport.SentMessageInfo> | null {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const host = process.env.SMTP_HOST?.trim();
  const service = process.env.SMTP_SERVICE?.trim();

  if (!user || !pass || (!host && !service)) {
    return null;
  }

  if (service) {
    return nodemailer.createTransport({
      service,
      auth: { user, pass },
    });
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

export async function sendInquiryEmail(payload: InquiryEmailPayload): Promise<MailResult> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(
      '[mailer] SMTP credentials not configured (SMTP_HOST/SMTP_SERVICE, SMTP_USER, SMTP_PASS). Skipping email delivery.'
    );
    return { sent: false, reason: 'smtp_not_configured' };
  }

  const isBooking = isAppointmentRequest(payload);
  const requestType = isBooking ? 'New Appointment Booking' : 'New Contact Inquiry';
  const subject = `[Mitra Eye Hospital] ${requestType} - ${payload.name} (${payload.phone})`;

  const fromAddress = process.env.MAIL_FROM?.trim() || process.env.SMTP_USER!.trim();
  const toAddress = process.env.MAIL_TO?.trim() || 'mitraeyehospital@gmail.com';

  const rows: Array<[string, string]> = [
    ['Request Type', requestType],
    ['Patient Name', payload.name],
    ['Mobile / WhatsApp', payload.phone],
    ['Email', payload.email || 'Not provided'],
    ['Service / Department', payload.service || 'Not specified'],
    ['Preferred Doctor', payload.doctor || 'Any Specialist'],
    ['Preferred Date', payload.preferredDate || 'Not specified'],
    ['Preferred Time', payload.preferredTime || 'Not specified'],
    ['Source Page', payload.sourcePage || 'Website Form'],
    ['Message / Symptoms', payload.message || 'None'],
    ['Submitted At', payload.submittedAt],
  ];

  const textBody = rows.map(([label, val]) => `${label}: ${val}`).join('\n');
  const htmlRows = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:10px 14px;border:1px solid #e2e8f0;background:#f8fafd;font-weight:700;color:#003b73;width:34%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border:1px solid #e2e8f0;color:#1e293b;white-space:pre-line;">${escapeHtml(val)}</td>
        </tr>`
    )
    .join('');

  const htmlBody = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;color:#1e293b;">
      <div style="background:linear-gradient(135deg,#003B73 0%,#00A3C4 100%);padding:20px 24px;border-radius:10px 10px 0 0;color:#ffffff;">
        <h2 style="margin:0;font-size:20px;">Mitra Eye Hospital &amp; LASIK Laser Centre</h2>
        <p style="margin:6px 0 0;font-size:14px;opacity:0.92;">${escapeHtml(requestType)}</p>
      </div>
      <div style="padding:20px 24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 10px 10px;background:#ffffff;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${htmlRows}
        </table>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: `"Mitra Eye Hospital Website" <${fromAddress}>`,
    to: toAddress,
    replyTo: isValidEmail(payload.email) ? payload.email : undefined,
    subject,
    text: textBody,
    html: htmlBody,
  });

  if (process.env.SEND_PATIENT_CONFIRMATION === 'true' && isValidEmail(payload.email)) {
    await transporter.sendMail({
      from: `"Mitra Eye Hospital & LASIK Laser Centre" <${fromAddress}>`,
      to: payload.email,
      subject: 'We received your request - Mitra Eye Hospital & LASIK Laser Centre',
      text: `Dear ${payload.name},\n\nThank you for contacting Mitra Eye Hospital & LASIK Laser Centre. Our patient care team has received your ${isBooking ? 'appointment booking request' : 'inquiry'} and will call you on ${payload.phone} shortly.\n\nFor urgent queries, call 95011-16997.\n\nRegards,\nMitra Eye Hospital & LASIK Laser Centre\nPatel Nagar, Hargobind Nagar, Phagwara, Punjab`,
    });
  }

  return { sent: true, messageId: info.messageId };
}
