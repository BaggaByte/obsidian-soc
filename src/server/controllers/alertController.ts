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

// In-Memory Deduplication Cache
const dedupCache = new Map<string, { id: string, lastSeen: number, count: number }>();
const CACHE_TTL = 15 * 60 * 1000; // 15 mins

// Batching Buffer
const alertBuffer: any[] = [];
let bufferTimeout: NodeJS.Timeout | null = null;
const BUFFER_SIZE = 50;

async function flushAlertBuffer() {
  if (alertBuffer.length === 0) return;
  const batch = [...alertBuffer];
  alertBuffer.length = 0; // clear buffer

  try {
    await prisma.alert.createMany({
      data: batch,
      skipDuplicates: true
    });
    
    // Broadcast the latest state after batch insert
    const alerts = await prisma.alert.findMany({ orderBy: { timestamp: 'desc' }, take: 50 });
    broadcastToWs({ type: 'ALERTS_UPDATED', alerts });
  } catch (error) {
    console.error('Failed to flush alert buffer:', error);
  }
}

export async function processIncomingAlert(newAlert: AlertInput) {
  try {
    const keySource = `${newAlert.signatureId || newAlert.eventType}_${newAlert.sourceIp}_${newAlert.destIp}`;
    const hash = Buffer.from(keySource).toString('base64');
    const now = Date.now();

    // Clean up old cache entries periodically (could be done on a separate interval to save per-request overhead)
    if (Math.random() < 0.05) { 
      for (const [key, value] of dedupCache.entries()) {
        if (now - value.lastSeen > CACHE_TTL) {
          dedupCache.delete(key);
        }
      }
    }

    const existing = dedupCache.get(hash);

    if (existing && (now - existing.lastSeen) <= CACHE_TTL) {
      // In-memory deduplication - don't hit the DB for reads!
      existing.count += 1;
      existing.lastSeen = now;
      
      // We still update the DB, but this can also be batched in the future.
      // For now, doing an update is much faster than findFirst + update.
      prisma.alert.update({
        where: { id: existing.id },
        data: {
          count: existing.count,
          lastSeen: new Date(now)
        }
      }).catch(console.error); // Fire and forget
      
      return { alert: { ...newAlert, id: existing.id }, status: 'DEDUPLICATED' };
    } else {
      // New Alert
      dedupCache.set(hash, { id: newAlert.id, lastSeen: now, count: 1 });
      
      const createdData = {
        id: newAlert.id,
        timestamp: new Date(newAlert.timestamp),
        severity: newAlert.severity,
        eventType: newAlert.eventType,
        sourceIp: newAlert.sourceIp,
        destIp: newAlert.destIp,
        description: newAlert.description,
        mitreAttackId: newAlert.mitreAttackId,
        confidenceScore: newAlert.confidenceScore,
        acknowledged: newAlert.acknowledged || false,
        signatureId: newAlert.signatureId,
        hash: hash,
        lastSeen: new Date(now),
        rawLog: newAlert.rawLog ? JSON.parse(JSON.stringify(newAlert.rawLog)) : undefined
      };

      alertBuffer.push(createdData);
      broadcastToWs({ type: 'NEW_ALERT', alert: createdData });

      if (alertBuffer.length >= BUFFER_SIZE) {
        if (bufferTimeout) clearTimeout(bufferTimeout);
        flushAlertBuffer();
      } else if (!bufferTimeout) {
        bufferTimeout = setTimeout(() => {
          bufferTimeout = null;
          flushAlertBuffer();
        }, 1000); // flush every 1s regardless of size
      }

      return { alert: createdData, status: 'NEW' };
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
