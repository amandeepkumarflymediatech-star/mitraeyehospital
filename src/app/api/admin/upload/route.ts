import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, message: 'No file uploaded.' }, { status: 400 });
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ success: false, message: 'File exceeds 5 MB limit.' }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json(
        { success: false, message: 'Allowed image formats: jpg, jpeg, png, webp, gif.' },
        { status: 400 }
      );
    }

    const safeBase = path
      .basename(file.name, ext)
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'blog-image';

    const filename = `${Date.now()}_${safeBase}${ext}`;
    const targetDir = path.join(process.cwd(), 'public', 'assets', 'images', 'uploads', 'blogs');
    fs.mkdirSync(targetDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(targetDir, filename), buffer);

    return NextResponse.json({
      success: true,
      url: `/api/uploads/${filename}`,
      publicPath: `/assets/images/uploads/blogs/${filename}`,
    });
  } catch (err) {
    console.error('[admin/upload] Error:', err);
    return NextResponse.json({ success: false, message: 'Upload failed.' }, { status: 500 });
  }
}
