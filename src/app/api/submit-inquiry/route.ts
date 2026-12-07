import { NextRequest, NextResponse } from 'next/server';
import { sendInquiryEmail } from '@/lib/mailer';
import { saveInquiry, updateInquiryMailStatus } from '@/lib/db';

async function parsePayload(req: NextRequest): Promise<Record<string, string>> {
  const contentType = req.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const json = (await req.json()) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(json)) {
      if (v !== undefined && v !== null) out[k] = String(v);
    }
    return out;
  }

  if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded')) {
    const formData = await req.formData();
    const out: Record<string, string> = {};
    formData.forEach((value, key) => {
      if (typeof value === 'string') out[key] = value;
    });
    return out;
  }

  const text = await req.text();
  const params = new URLSearchParams(text);
  const out: Record<string, string> = {};
  params.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

export async function POST(req: NextRequest) {
  try {
    const data = await parsePayload(req);

    // Honeypot anti-spam check
    if (data.user_website_hp || data.patient_fax_hp) {
      return NextResponse.json({
        success: true,
        message: 'Thank you! Your request has been received.',
        redirect_url: '/thank-you/',
      });
    }

    const name = (data.name || data.fullname || data.full_name || '').trim();
    if (name.length < 2) {
      return NextResponse.json(
        { success: false, message: 'Please provide a valid full name (minimum 2 characters).' },
        { status: 400 }
      );
    }

    let phone = (data.phone || data.mobile || data.tel || '').replace(/\D/g, '');
    if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);
    else if (phone.length === 11 && phone.startsWith('0')) phone = phone.slice(1);

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return NextResponse.json(
        { success: false, message: 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.' },
        { status: 400 }
      );
    }

    // Optional Cloudflare Turnstile verification when TURNSTILE_SECRET_KEY is configured
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
    if (turnstileSecret) {
      const token = (data['cf-turnstile-response'] || '').trim();
      if (!token) {
        return NextResponse.json(
          { success: false, message: 'Please complete the security verification check.' },
          { status: 400 }
        );
      }

      const remoteIp =
        req.headers.get('cf-connecting-ip') ||
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        '';
      const verifyParams = new URLSearchParams({
        secret: turnstileSecret,
        response: token,
      });
      if (remoteIp) verifyParams.set('remoteip', remoteIp);

      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: verifyParams,
      });
      const verifyJson = (await verifyRes.json()) as { success?: boolean; 'error-codes'?: string[] };
      if (!verifyJson.success) {
        return NextResponse.json(
          { success: false, message: 'Security verification failed. Please complete the CAPTCHA again.' },
          { status: 400 }
        );
      }
    }

    const preferredDate = (data.booking_date || data.preferred_date || data.date || data.appointment_date || '').trim();
    const preferredTime = (data.timing || data.preferred_time || '').trim();
    const doctor = (data.doctor || '').trim();
    const sourcePage = (data.source_page || '').trim();
    const isBooking = Boolean(preferredDate || preferredTime || doctor || /appointment|book/i.test(sourcePage));

    const payload = {
      submittedAt: new Date().toISOString(),
      name,
      phone,
      email: (data.email || '').trim(),
      doctor,
      service: (data.service || '').trim(),
      preferredDate,
      preferredTime,
      message: (data.message || '').trim(),
      sourcePage,
    };

    // 1. Persist to MySQL first so lead is never lost
    const dbResult = await saveInquiry({
      requestType: isBooking ? 'booking' : 'contact',
      name: payload.name,
      phone: payload.phone,
      email: payload.email,
      doctor: payload.doctor,
      service: payload.service,
      preferredDate: payload.preferredDate,
      preferredTime: payload.preferredTime,
      message: payload.message,
      sourcePage: payload.sourcePage,
      mailSent: false,
    });

    // 2. Send email via Nodemailer and update MySQL record status
    let mailSent = false;
    try {
      const mailResult = await sendInquiryEmail(payload);
      mailSent = mailResult.sent;
      if (dbResult.saved && dbResult.id && mailResult.sent) {
        await updateInquiryMailStatus(dbResult.id, true, mailResult.messageId);
      }
    } catch (mailErr) {
      console.error('[submit-inquiry] Email delivery failed:', mailErr);
      if (!dbResult.saved) {
        throw mailErr;
      }
    }

    // 3. Optional webhook forwarding (e.g. CRM / automation) via INQUIRY_WEBHOOK_URL
    const webhookUrl = process.env.INQUIRY_WEBHOOK_URL;
    if (webhookUrl) {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, inquiryId: dbResult.id ?? null }),
      });
    }

    return NextResponse.json({
      success: true,
      inquiryId: dbResult.id ?? null,
      dbSaved: dbResult.saved,
      mailSent,
      message: 'Thank you! Your appointment request has been confirmed. Redirecting...',
      redirect_url: '/thank-you/',
    });
  } catch (err) {
    console.error('[submit-inquiry] Failed to process inquiry:', err);
    return NextResponse.json(
      { success: false, message: 'Unable to process your request right now. Please call 95011-16997.' },
      { status: 500 }
    );
  }
}
