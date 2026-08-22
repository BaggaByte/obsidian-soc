import { Router } from 'express';
import authRoutes from './authRoutes';
import alertRoutes from './alertRoutes';
import metricsRoutes from './metricsRoutes';
import firewallRoutes from './firewallRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/alerts', alertRoutes);
router.use('/metrics', metricsRoutes);
router.use('/firewall', firewallRoutes);

// More routes to be added here (scan, intel)

export default router;
