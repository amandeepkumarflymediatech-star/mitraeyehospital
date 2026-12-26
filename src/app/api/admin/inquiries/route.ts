import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';
import { listInquiries, updateInquiryStatus } from '@/lib/db';

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get('page') || 1));
  const pageSize = Math.max(1, Math.min(50, Number(req.nextUrl.searchParams.get('pageSize') || 10)));
  const type = req.nextUrl.searchParams.get('type') || 'all';
  const q = req.nextUrl.searchParams.get('q') || '';
  const data = await listInquiries(pageSize, { page, pageSize, type, q });
  return NextResponse.json({ success: true, ...data });
}

export async function PATCH(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      id?: number;
      status?: 'new' | 'contacted' | 'confirmed' | 'closed';
    };
    if (!body.id || !body.status || !['new', 'contacted', 'confirmed', 'closed'].includes(body.status)) {
      return NextResponse.json({ success: false, message: 'Valid id and status required.' }, { status: 400 });
    }
    const updated = await updateInquiryStatus(Number(body.id), body.status);
    return NextResponse.json({ success: updated });
  } catch {
    return NextResponse.json({ success: false, message: 'Failed to update inquiry status.' }, { status: 500 });
  }
}
