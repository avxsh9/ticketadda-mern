import { prisma } from '@/lib/prisma';

export interface AuditLogOptions {
  userId?: string | null;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  beforeValue?: any;
  afterValue?: any;
  payload?: any;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function logAudit(options: AuditLogOptions) {
  try {
    const payloadStr = options.payload
      ? typeof options.payload === 'string'
        ? options.payload
        : JSON.stringify(options.payload)
      : JSON.stringify({
          before: options.beforeValue ?? null,
          after: options.afterValue ?? null,
          timestamp: new Date().toISOString(),
        });

    await prisma.auditLog.create({
      data: {
        userId: options.userId || null,
        actorRole: options.actorRole || 'ADMIN',
        action: options.action,
        resourceType: options.resourceType,
        resourceId: options.resourceId || null,
        ipAddress: options.ipAddress || null,
        userAgent: options.userAgent || null,
        payload: payloadStr,
      },
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}
