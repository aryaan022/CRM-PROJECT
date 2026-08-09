import { Router } from 'express';
import { ChallanController } from './challans.controller';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();

// View permissions (All roles)
router.get('/', requireAuth, requireRole(['Admin', 'Sales', 'Warehouse', 'Accounts']), ChallanController.getChallans);
router.get('/:id', requireAuth, requireRole(['Admin', 'Sales', 'Warehouse', 'Accounts']), ChallanController.getChallanById);

// Write permissions (Admin & Sales only)
router.post('/', requireAuth, requireRole(['Admin', 'Sales']), ChallanController.createChallan);
router.post('/:id/confirm', requireAuth, requireRole(['Admin', 'Sales']), ChallanController.confirmChallan);
router.post('/:id/cancel', requireAuth, requireRole(['Admin', 'Sales']), ChallanController.cancelChallan);

export default router;
