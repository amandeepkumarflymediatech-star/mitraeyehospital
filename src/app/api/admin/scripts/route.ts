import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';
import { getGlobalScripts, isMysqlConfigured, saveGlobalScripts } from '@/lib/db';

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const scripts = await getGlobalScripts();
  return NextResponse.json({
    success: true,
    mysqlConfigured: isMysqlConfigured(),
    ...scripts,
  });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      headerScripts?: string;
      footerScripts?: string;
    };

    const headerScripts = body.headerScripts ?? '';
    const footerScripts = body.footerScripts ?? '';
    const result = await saveGlobalScripts(headerScripts, footerScripts);

    revalidatePath('/', 'layout');

    return NextResponse.json({
      success: true,
      storage: result.storage,
      updatedAt: result.updatedAt,
      message: `Global header & footer scripts saved to ${result.storage}.`,
    });
  } catch (err) {
    console.error('[admin/scripts] Save error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to save global scripts.' },
      { status: 500 }
    );
  }
}
