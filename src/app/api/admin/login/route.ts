import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isAdminConfigured,
  verifyAdminCredentials,
} from '@/lib/admin-auth';

export async function POST(req: NextRequest) {
  try {
    if (!isAdminConfigured()) {
      return NextResponse.json(
        { success: false, message: 'Admin credentials are not configured in .env.local.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as { username?: string; password?: string };
    const username = body.username || '';
    const password = body.password || '';

    if (!verifyAdminCredentials(username, password)) {
      return NextResponse.json(
        { success: false, message: 'Invalid admin username or password.' },
        { status: 401 }
      );
    }

    const forwardedProto = req.headers.get('x-forwarded-proto');
    const isHttps = forwardedProto === 'https' || req.nextUrl.protocol === 'https:';
    const token = createAdminSessionToken(username);
    const res = NextResponse.json({ success: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
      secure: isHttps,
    });
    return res;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid login payload.' }, { status: 400 });
  }
}
