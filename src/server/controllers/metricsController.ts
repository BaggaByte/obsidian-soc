import { Request, Response } from 'express';
import { getRealSystemMetrics } from '../websockets/websocketManager';

export const getMetrics = async (req: Request, res: Response) => {
  try {
    const metrics = await getRealSystemMetrics();
    res.json(metrics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
};
