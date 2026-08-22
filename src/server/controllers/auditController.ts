import { Request, Response } from 'express';
import { prisma } from '../services/prisma';
import crypto from 'crypto';

type AuditAction =
  | 'BLOCK_IP'
  | 'UNBLOCK_IP'
  | 'ACK_ALERT'
  | 'RUN_SCAN'
  | 'SUPPRESS_RULE'
  | 'ARCHIVE_ALERTS'
  | 'ANONYMIZE_GDPR'
  | 'UPDATE_SETTINGS'
  | 'LOGIN';

interface AuditLogInput {
  userId?: string;
  action: AuditAction;
  targetIp?: string;
  alertId?: string;
  reason: string;
  analystIp?: string;
}

/**
 * Persist an audit log entry to PostgreSQL.
 * Returns a promise — callers should await or fire-and-forget with .catch().
 */
export async function recordAuditLog(log: AuditLogInput) {
  return prisma.auditLog.create({
    data: {
      userId: log.userId || 'system',
      action: log.action,
      targetIp: log.targetIp,
      alertId: log.alertId,
      reason: log.reason,
      analystIp: log.analystIp || '127.0.0.1',
    },
  });
}

/** GET /api/audit-logs */
export const getAuditLogs = async (req: Request, res: Response) => {
  try {
    const { q, action } = req.query;

    const where: any = {};
    if (action && action !== 'ALL') {
      where.action = String(action).toUpperCase();
    }
    if (q) {
      const term = String(q);
      where.OR = [
        { reason: { contains: term, mode: 'insensitive' } },
        { userId: { contains: term, mode: 'insensitive' } },
        { targetIp: { contains: term, mode: 'insensitive' } },
        { alertId: { contains: term, mode: 'insensitive' } },
      ];
    }

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: 200,
    });

    res.json(logs);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
};

/** POST /api/alerts/anonymize-gdpr */
export const anonymizeGdpr = async (req: Request, res: Response) => {
  try {
    const toAnonymize = await prisma.archivedAlert.findMany({
      where: { anonymized: false },
    });

    let count = 0;
    for (const alert of toAnonymize) {
      const hashIp = (ip: string) => {
        if (ip.includes('...') || ip.length > 20) return ip;
        return crypto.createHash('sha256').update(ip + 'OBSIDIAN_GDPR_SALT').digest('hex').substring(0, 16) + '...';
      };

      await prisma.archivedAlert.update({
        where: { id: alert.id },
        data: {
          sourceIp: hashIp(alert.sourceIp),
          destIp: hashIp(alert.destIp),
          anonymized: true,
        },
      });
      count++;
    }

    await recordAuditLog({
      action: 'ANONYMIZE_GDPR',
      reason: `Anonymized IP addresses (PII) for ${count} archived alert records via SHA-256`,
    });

    res.json({ success: true, anonymizedCount: count });
  } catch (e) {
    res.status(500).json({ error: 'Failed to anonymize records' });
  }
};

/** POST /api/alerts/archive-now */
export const archiveAlerts = async (req: Request, res: Response) => {
  try {
    const cutoff = new Date(Date.now() - 90 * 86400 * 1000);
    const old = await prisma.alert.findMany({ where: { timestamp: { lt: cutoff } } });

    if (old.length > 0) {
      await prisma.archivedAlert.createMany({
        data: old.map((a) => ({
          id: a.id,
          timestamp: a.timestamp ?? new Date(),
          severity: a.severity,
          eventType: a.eventType,
          sourceIp: a.sourceIp,
          destIp: a.destIp,
          description: a.description,
          mitreAttackId: a.mitreAttackId,
          confidenceScore: a.confidenceScore,
          archivedAt: new Date(),
          anonymized: false,
        })),
        skipDuplicates: true,
      });

      await prisma.alert.deleteMany({ where: { id: { in: old.map((a) => a.id) } } });

      await recordAuditLog({
        action: 'ARCHIVE_ALERTS',
        reason: `Moved ${old.length} alerts older than 90 days to compressed archive store`,
      });
    }

    res.json({ success: true, archivedCount: old.length });
  } catch (e) {
    res.status(500).json({ error: 'Failed to run archive job' });
  }
};
