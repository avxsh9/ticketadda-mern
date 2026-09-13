import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

// GET all categories & subcategories
export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      include: {
        subcategories: {
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });

    return NextResponse.json({ categories });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create category or subcategory
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { action } = body;

    // Subcategory creation
    if (action === 'CREATE_SUBCATEGORY') {
      const { categoryId, name, slug, description } = body;
      if (!categoryId || !name) {
        return NextResponse.json({ error: 'Category ID and subcategory name required' }, { status: 400 });
      }

      const cleanSlug = (slug || name).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
      const subcategory = await prisma.subcategory.create({
        data: {
          categoryId,
          name,
          slug: cleanSlug,
          description: description || null,
          isActive: true,
        },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'SUBCATEGORY_CREATED',
        resourceType: 'SUBCATEGORY',
        resourceId: subcategory.id,
        afterValue: { name, slug: cleanSlug, categoryId },
      });

      return NextResponse.json({ success: true, subcategory });
    }

    // Category creation
    const { name, slug, description, icon, sortOrder = 0, isActive = true } = body;
    if (!name) return NextResponse.json({ error: 'Category name is required' }, { status: 400 });

    const cleanSlug = (slug || name).toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    const existing = await prisma.category.findUnique({ where: { slug: cleanSlug } });
    if (existing) {
      return NextResponse.json({ error: `Category slug "${cleanSlug}" already exists.` }, { status: 400 });
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug: cleanSlug,
        description: description || null,
        icon: icon || 'Tag',
        sortOrder: parseInt(String(sortOrder), 10) || 0,
        isActive: Boolean(isActive),
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'CATEGORY_CREATED',
      resourceType: 'CATEGORY',
      resourceId: category.id,
      afterValue: { name, slug: cleanSlug },
    });

    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH update category or subcategory
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { type, id, ...updates } = body;

    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

    if (type === 'SUBCATEGORY') {
      const updated = await prisma.subcategory.update({
        where: { id },
        data: {
          name: updates.name !== undefined ? updates.name : undefined,
          isActive: updates.isActive !== undefined ? Boolean(updates.isActive) : undefined,
          description: updates.description !== undefined ? updates.description : undefined,
        },
      });
      return NextResponse.json({ success: true, subcategory: updated });
    }

    const updated = await prisma.category.update({
      where: { id },
      data: {
        name: updates.name !== undefined ? updates.name : undefined,
        isActive: updates.isActive !== undefined ? Boolean(updates.isActive) : undefined,
        description: updates.description !== undefined ? updates.description : undefined,
        icon: updates.icon !== undefined ? updates.icon : undefined,
        sortOrder: updates.sortOrder !== undefined ? parseInt(String(updates.sortOrder), 10) : undefined,
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'CATEGORY_UPDATED',
      resourceType: 'CATEGORY',
      resourceId: id,
      afterValue: updates,
    });

    return NextResponse.json({ success: true, category: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE category or subcategory
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const type = searchParams.get('type');

    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

    if (type === 'SUBCATEGORY') {
      await prisma.subcategory.delete({ where: { id } });
      return NextResponse.json({ success: true, message: 'Subcategory deleted.' });
    }

    const cat = await prisma.category.findUnique({ where: { id } });
    if (!cat) return NextResponse.json({ error: 'Category not found' }, { status: 404 });

    // Check if events exist under this category slug
    const eventCount = await prisma.event.count({ where: { category: cat.slug } });
    if (eventCount > 0) {
      // Deactivate instead
      const deactivated = await prisma.category.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        success: true,
        action: 'DEACTIVATED',
        message: `Category has ${eventCount} events associated with it. It was deactivated instead of deleted.`,
        category: deactivated,
      });
    }

    await prisma.category.delete({ where: { id } });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'CATEGORY_DELETED',
      resourceType: 'CATEGORY',
      resourceId: id,
      beforeValue: { name: cat.name },
    });

    return NextResponse.json({ success: true, action: 'DELETED', message: 'Category removed permanently.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
