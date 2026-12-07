import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';
import { getSeoFilesConfig, isMysqlConfigured, saveSeoFilesConfig } from '@/lib/db';
import { buildDynamicLlmsTxt, buildDynamicRobotsTxt } from '@/lib/seo-files';

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const [config, previewRobots, previewLlms] = await Promise.all([
    getSeoFilesConfig(),
    buildDynamicRobotsTxt(),
    buildDynamicLlmsTxt(),
  ]);

  const llmsLines = previewLlms.split('\n');
  const llmsPageSize = Math.max(10, Math.min(100, Number(req.nextUrl.searchParams.get('llmsPageSize') || 18)));
  const llmsTotalPages = Math.max(1, Math.ceil(llmsLines.length / llmsPageSize));
  const llmsPage = Math.min(llmsTotalPages, Math.max(1, Number(req.nextUrl.searchParams.get('llmsPage') || 1)));
  const start = (llmsPage - 1) * llmsPageSize;

  return NextResponse.json({
    success: true,
    mysqlConfigured: isMysqlConfigured(),
    config,
    previewRobots,
    previewLlmsPage: llmsLines.slice(start, start + llmsPageSize).join('\n'),
    llmsPage,
    llmsPageSize,
    llmsTotalLines: llmsLines.length,
    llmsTotalPages,
  });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      robotsTxtOverride?: string;
      llmsExtraSection?: string;
      sitemapExcludedRoutes?: string[];
    };

    const result = await saveSeoFilesConfig(body);
    return NextResponse.json({
      success: true,
      storage: result.storage,
      config: result.config,
      message: `SEO files configuration saved to ${result.storage}.`,
    });
  } catch (err) {
    console.error('[admin/seo-files] Save error:', err);
    return NextResponse.json({ success: false, message: 'Failed to save SEO files configuration.' }, { status: 500 });
  }
}
