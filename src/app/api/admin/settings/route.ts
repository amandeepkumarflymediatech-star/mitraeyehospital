import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';
import {
  getEditableSiteSettings,
  isMysqlConfigured,
  saveEditableSiteSettings,
  type EditableSiteSettings,
} from '@/lib/db';

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }
  const settings = await getEditableSiteSettings();
  return NextResponse.json({
    success: true,
    mysqlConfigured: isMysqlConfigured(),
    settings,
  });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<EditableSiteSettings>;
    const result = await saveEditableSiteSettings(body);
    revalidatePath('/', 'layout');
    return NextResponse.json({
      success: true,
      storage: result.storage,
      settings: result.settings,
      message: `Site settings saved to ${result.storage}.`,
    });
  } catch (err) {
    console.error('[admin/settings] Save error:', err);
    return NextResponse.json({ success: false, message: 'Failed to save site settings.' }, { status: 500 });
  }
}
