import { Router } from 'express';
import { getAlerts, acknowledgeAlerts } from '../controllers/alertController';

const router = Router();

router.get('/', getAlerts);
router.post('/acknowledge', acknowledgeAlerts);

export default router;
