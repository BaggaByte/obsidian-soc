import { Router } from 'express';
import { blockIp, unblockIp, getStatus } from '../controllers/firewallController';

const router = Router();

router.post('/block', blockIp);
router.post('/unblock', unblockIp);
router.get('/daemon-status', getStatus);

export default router;
