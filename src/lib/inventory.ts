import { prisma } from './prisma';
import { Prisma } from '@prisma/client';

const HOLD_DURATION_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Releases any unconfirmed reservations whose TTL has expired
 */
export async function cleanupExpiredReservations(): Promise<number> {
  const now = new Date();
  const expired = await prisma.ticketReservation.findMany({
    where: {
      expiresAt: { lt: now },
      releasedAt: null,
    },
  });

  if (expired.length === 0) return 0;

  for (const res of expired) {
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // Release reserved counter
      await tx.ticketInventory.updateMany({
        where: { ticketTypeId: res.ticketTypeId },
        data: {
          reservedCount: { decrement: res.quantity },
        },
      });

      // Mark reservation as released
      await tx.ticketReservation.update({
        where: { id: res.id },
        data: { releasedAt: now },
      });

      // Mark associated order as EXPIRED if it was still PENDING/RESERVED
      await tx.order.updateMany({
        where: {
          id: res.orderId,
          status: { in: ['PENDING', 'RESERVED'] },
        },
        data: { status: 'EXPIRED' },
      });
    });
  }

  return expired.length;
}

/**
 * Atomically attempts to hold tickets for an order with a 10-minute lock
 */
export async function reserveTicketQuantities(
  orderId: string,
  items: { ticketTypeId: string; quantity: number }[]
): Promise<{ success: boolean; error?: string }> {
  // First release any lingering expired reservations
  await cleanupExpiredReservations();

  const expiresAt = new Date(Date.now() + HOLD_DURATION_MS);

  try {
    return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      for (const item of items) {
        if (item.quantity <= 0) continue;

        const inventory = await tx.ticketInventory.findUnique({
          where: { ticketTypeId: item.ticketTypeId },
          include: { ticketType: true },
        });

        if (!inventory) {
          throw new Error(`Inventory not found for ticket tier ID: ${item.ticketTypeId}`);
        }

        const available = inventory.totalCapacity - inventory.soldCount - inventory.reservedCount;
        if (available < item.quantity) {
          throw new Error(
            `Sorry, only ${available} tickets left for "${inventory.ticketType.name}". Please adjust quantity.`
          );
        }

        // Increment reserved counter
        await tx.ticketInventory.update({
          where: { id: inventory.id },
          data: {
            reservedCount: { increment: item.quantity },
            version: { increment: 1 },
          },
        });

        // Record reservation record
        await tx.ticketReservation.create({
          data: {
            orderId,
            ticketTypeId: item.ticketTypeId,
            quantity: item.quantity,
            expiresAt,
          },
        });
      }

      return { success: true };
    });
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to hold ticket inventory' };
  }
}

/**
 * Commits reserved tickets to permanently sold upon verified payment
 */
export async function commitSoldTickets(orderId: string): Promise<void> {
  const reservations = await prisma.ticketReservation.findMany({
    where: { orderId, releasedAt: null },
  });

  const now = new Date();
  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    for (const res of reservations) {
      const inv = await tx.ticketInventory.findUnique({
        where: { ticketTypeId: res.ticketTypeId },
        select: { id: true, reservedCount: true },
      });
      if (inv) {
        await tx.ticketInventory.update({
          where: { id: inv.id },
          data: {
            reservedCount: Math.max(0, inv.reservedCount - res.quantity),
            soldCount: { increment: res.quantity },
            version: { increment: 1 },
          },
        });
      }

      await tx.ticketReservation.update({
        where: { id: res.id },
        data: { releasedAt: now },
      });
    }
  });
}

/**
 * Releases reservation back to available pool on cancellation or payment failure
 */
export async function releaseOrderReservation(orderId: string): Promise<void> {
  const reservations = await prisma.ticketReservation.findMany({
    where: { orderId, releasedAt: null },
  });

  const now = new Date();
  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    for (const res of reservations) {
      const inv = await tx.ticketInventory.findUnique({
        where: { ticketTypeId: res.ticketTypeId },
        select: { id: true, reservedCount: true },
      });
      if (inv) {
        await tx.ticketInventory.update({
          where: { id: inv.id },
          data: {
            reservedCount: Math.max(0, inv.reservedCount - res.quantity),
          },
        });
      }

      await tx.ticketReservation.update({
        where: { id: res.id },
        data: { releasedAt: now },
      });
    }

    await tx.order.update({
      where: { id: orderId },
      data: { status: 'EXPIRED' },
    });
  });
}
