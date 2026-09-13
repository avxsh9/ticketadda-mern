import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth-server';

// GET settings & site content
export async function GET() {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const settings = await prisma.systemSetting.findMany({
      orderBy: { category: 'asc' },
    });

    const content = await prisma.siteContent.findMany();

    return NextResponse.json({ settings, content });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST update settings or site content
export async function POST(req: Request) {
  try {
    // Enforce server-side role check
    const user = await requireAuth(['ADMIN', 'SUPER_ADMIN']);

    const body = await req.json();
    const { action, key, value, section, contentPayload, isActive } = body;

    if (action === 'UPDATE_SETTING') {
      const updated = await prisma.systemSetting.upsert({
        where: { key },
        update: { value },
        create: {
          key,
          value,
          category: 'GENERAL',
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.userId,
          actorRole: user.role,
          action: 'SETTING_UPDATED',
          resourceType: 'SYSTEM_SETTING',
          resourceId: key,
          payload: JSON.stringify({ key, value }),
        },
      });

      return NextResponse.json({ success: true, setting: updated });
    }

    if (action === 'UPDATE_CONTENT') {
      const updated = await prisma.siteContent.upsert({
        where: { section },
        update: {
          content: typeof contentPayload === 'string' ? contentPayload : JSON.stringify(contentPayload),
          isActive: isActive !== undefined ? isActive : true,
        },
        create: {
          section,
          content: typeof contentPayload === 'string' ? contentPayload : JSON.stringify(contentPayload),
          isActive: isActive !== undefined ? isActive : true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.userId,
          actorRole: user.role,
          action: 'SITE_CONTENT_UPDATED',
          resourceType: 'SITE_CONTENT',
          resourceId: section,
          payload: JSON.stringify({ section, contentPayload }),
        },
      });

      return NextResponse.json({ success: true, content: updated });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Unauthorized' }, { status: 403 });
  }
}
