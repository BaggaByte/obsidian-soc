import { Request, Response } from 'express';
import { prisma } from '../services/prisma';
import { broadcastToWs } from '../websockets/websocketManager';

// Simplistic Alert Type mimicking what the sensor sends
export interface AlertInput {
  id: string;
  timestamp: string;
  severity: string;
  eventType: string;
  sourceIp: string;
  destIp: string;
  description?: string;
  mitreAttackId?: string;
  confidenceScore?: number;
  acknowledged?: boolean;
  signatureId?: string;
  rawLog?: any;
}

export async function processIncomingAlert(newAlert: AlertInput) {
  try {
    // 1. Check Suppression Rules (Placeholder, can fetch from DB)
    // const isSuppressed = ...
    
    // 2. Hash Alerts for deduplication (15m window)
    const keySource = `${newAlert.signatureId || newAlert.eventType}_${newAlert.sourceIp}_${newAlert.destIp}`;
    const hash = Buffer.from(keySource).toString('base64');
    
    const dedupWindow = new Date(Date.now() - 15 * 60 * 1000); // 15 mins ago

    const existingAlert = await prisma.alert.findFirst({
      where: {
        hash: hash,
        lastSeen: { gte: dedupWindow }
      },
      orderBy: { timestamp: 'desc' }
    });

    if (existingAlert) {
      // Deduplicate
      const updated = await prisma.alert.update({
        where: { id: existingAlert.id },
        data: {
          count: { increment: 1 },
          lastSeen: new Date()
        }
      });
      
      const alerts = await prisma.alert.findMany({ orderBy: { timestamp: 'desc' }, take: 50 });
      broadcastToWs({ type: 'ALERTS_UPDATED', alerts });
      return { alert: updated, status: 'DEDUPLICATED' };
    } else {
      // Create new
      const created = await prisma.alert.create({
        data: {
          id: newAlert.id,
          timestamp: new Date(newAlert.timestamp),
          severity: newAlert.severity,
          eventType: newAlert.eventType,
          sourceIp: newAlert.sourceIp,
          destIp: newAlert.destIp,
          description: newAlert.description,
          mitreAttackId: newAlert.mitreAttackId,
          confidenceScore: newAlert.confidenceScore,
          acknowledged: newAlert.acknowledged,
          signatureId: newAlert.signatureId,
          hash: hash,
          lastSeen: new Date(),
          rawLog: newAlert.rawLog ? JSON.parse(JSON.stringify(newAlert.rawLog)) : undefined
        }
      });

      broadcastToWs({ type: 'NEW_ALERT', alert: created });
      return { alert: created, status: 'NEW' };
    }
  } catch (error) {
    console.error('Failed to process incoming alert:', error);
  }
}

export const getAlerts = async (req: Request, res: Response) => {
  try {
    const alerts = await prisma.alert.findMany({
      orderBy: { timestamp: 'desc' },
      take: 200
    });
    res.json(alerts);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
};

export const acknowledgeAlerts = async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ error: 'Invalid payload' });

    await prisma.alert.updateMany({
      where: { id: { in: ids } },
      data: { acknowledged: true }
    });

    const alerts = await prisma.alert.findMany({ orderBy: { timestamp: 'desc' }, take: 50 });
    broadcastToWs({ type: 'ALERTS_UPDATED', alerts });

    res.json({ success: true, acknowledgedCount: ids.length });
  } catch (e) {
    res.status(500).json({ error: 'Failed to acknowledge alerts' });
  }
};
