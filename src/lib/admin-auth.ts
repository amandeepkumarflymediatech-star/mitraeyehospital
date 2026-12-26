import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';

export const ADMIN_COOKIE_NAME = 'meh_admin_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function getExpectedUsername(): string {
  return process.env.ADMIN_USERNAME?.trim() || '';
}

function getExpectedPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || '';
}

export function isAdminConfigured(): boolean {
  return Boolean(getExpectedUsername() && getExpectedPassword());
}

function getSigningSecret(): string {
  const configured = process.env.ADMIN_AUTH_SECRET?.trim();
  if (configured) return configured;

  // Deterministic server-side secret derived from admin credentials when ADMIN_AUTH_SECRET is omitted,
  // so session cookies survive Next.js dev HMR reloads and server restarts without unexpected 401s.
  const seed = `meh-admin-session:${getExpectedUsername()}:${getExpectedPassword()}`;
  return crypto.createHash('sha256').update(seed).digest('hex');
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUser = getExpectedUsername();
  const expectedPass = getExpectedPassword();
  if (!expectedUser || !expectedPass) return false;
  return username.trim() === expectedUser && password === expectedPass;
}

export function createAdminSessionToken(username: string): string {
  const payload = JSON.stringify({
    u: username,
    exp: Date.now() + SESSION_TTL_MS,
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined | null): boolean {
  if (!token || !token.includes('.')) return false;
  const [encoded, sig] = token.split('.', 2);
  if (!encoded || !sig) return false;
  const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      u?: string;
      exp?: number;
    };
    return Boolean(parsed.u && parsed.exp && parsed.exp > Date.now());
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function isAdminRequestAuthenticated(req: NextRequest): boolean {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
