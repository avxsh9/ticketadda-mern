import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-server';
import { signJwtToken } from '@/lib/jwt';
import { AUTH_COOKIE_NAME } from '@/lib/auth-server';

export async function POST(req: Request) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Please sign in to update your account role.' }, { status: 401 });
    }

    const body = await req.json();
    const { targetRole = 'ORGANIZER', companyName } = body;

    if (!['CUSTOMER', 'ORGANIZER'].includes(targetRole)) {
      return NextResponse.json({ error: 'Invalid target role specified.' }, { status: 400 });
    }

    // Update user record in database
    const updatedUser = await prisma.user.update({
      where: { id: sessionUser.userId },
      data: { role: targetRole },
    });

    // If upgrading to ORGANIZER, ensure an Organizer company record exists
    if (targetRole === 'ORGANIZER') {
      const existingOrg = await prisma.organizer.findFirst({
        where: { userId: updatedUser.id },
      });

      if (!existingOrg) {
        const orgName = companyName?.trim() || `${updatedUser.name}'s Productions`;
        const slug =
          orgName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') +
          '-' +
          Math.floor(100 + Math.random() * 900);

        await prisma.organizer.create({
          data: {
            userId: updatedUser.id,
            companyName: orgName,
            slug,
            contactEmail: updatedUser.email,
            contactPhone: updatedUser.phone || '',
            isVerified: true,
          },
        });
      }
    }

    // Issue refreshed JWT token with updated role
    const newToken = signJwtToken({
      userId: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role as any,
    });

    const response = NextResponse.json({
      success: true,
      message:
        targetRole === 'ORGANIZER'
          ? '🎉 Congratulations! Your account has been upgraded to Event Organiser.'
          : 'Switched back to Event Attendee / Buyer account.',
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
      },
    });

    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: newToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  } catch (error: any) {
    console.error('[Role Switch] Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update role.' }, { status: 500 });
  }
}
