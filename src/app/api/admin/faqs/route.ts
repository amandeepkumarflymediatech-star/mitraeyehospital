import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';
import {
  createFaqInDb,
  deleteFaqFromDb,
  listFaqs,
  updateFaqInDb,
} from '@/lib/faqs-db';
import { isMysqlConfigured } from '@/lib/db';

function revalidateFaqRoutes() {
  revalidatePath('/');
  revalidatePath('/faqs/');
  revalidatePath('/faqs');
}

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get('q') || '';
  const pageSize = Math.min(50, Math.max(4, Number(req.nextUrl.searchParams.get('pageSize') || 10)));
  const { storage, items } = await listFaqs({ q });

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(totalPages, Math.max(1, Number(req.nextUrl.searchParams.get('page') || 1)));
  const start = (page - 1) * pageSize;

  return NextResponse.json({
    success: true,
    mysqlConfigured: isMysqlConfigured(),
    storage,
    total,
    page,
    pageSize,
    totalPages,
    items: items.slice(start, start + pageSize),
  });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      question?: string;
      answerHtml?: string;
      category?: string;
      showOnHome?: boolean;
      showOnFaqsPage?: boolean;
      isActive?: boolean;
      sortOrder?: number;
    };

    if (!body.question?.trim() || !body.answerHtml?.trim()) {
      return NextResponse.json(
        { success: false, message: 'Question and answer are required.' },
        { status: 400 }
      );
    }

    const result = await createFaqInDb({
      question: body.question,
      answerHtml: body.answerHtml,
      category: body.category || 'General',
      showOnHome: body.showOnHome ?? true,
      showOnFaqsPage: body.showOnFaqsPage ?? true,
      isActive: body.isActive ?? true,
      sortOrder: body.sortOrder ?? 0,
    });

    revalidateFaqRoutes();

    return NextResponse.json({
      success: true,
      storage: result.storage,
      item: result.item,
      message: `FAQ #${result.item.id} created in ${result.storage}.`,
    });
  } catch (err) {
    console.error('[admin/faqs] Create error:', err);
    return NextResponse.json({ success: false, message: 'Failed to create FAQ.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      id?: number;
      question?: string;
      answerHtml?: string;
      category?: string;
      showOnHome?: boolean;
      showOnFaqsPage?: boolean;
      isActive?: boolean;
      sortOrder?: number;
    };

    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ success: false, message: 'FAQ id is required.' }, { status: 400 });
    }

    const result = await updateFaqInDb(id, {
      question: body.question,
      answerHtml: body.answerHtml,
      category: body.category,
      showOnHome: body.showOnHome,
      showOnFaqsPage: body.showOnFaqsPage,
      isActive: body.isActive,
      sortOrder: body.sortOrder,
    });

    if (!result.item) {
      return NextResponse.json({ success: false, message: 'FAQ not found.' }, { status: 404 });
    }

    revalidateFaqRoutes();

    return NextResponse.json({
      success: true,
      storage: result.storage,
      item: result.item,
      message: `FAQ #${id} updated in ${result.storage}.`,
    });
  } catch (err) {
    console.error('[admin/faqs] Update error:', err);
    return NextResponse.json({ success: false, message: 'Failed to update FAQ.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!id) {
    return NextResponse.json({ success: false, message: 'FAQ id is required.' }, { status: 400 });
  }

  const result = await deleteFaqFromDb(id);
  revalidateFaqRoutes();

  return NextResponse.json({
    success: result.deleted,
    storage: result.storage,
    message: result.deleted ? `FAQ #${id} deleted.` : 'FAQ not found.',
  });
}
