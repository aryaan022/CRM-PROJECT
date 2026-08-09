import { Router } from 'express';
import { CustomerController } from './customers.controller';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();

// View permissions (Admin, Sales, Warehouse, Accounts)
router.get('/', requireAuth, requireRole(['Admin', 'Sales', 'Warehouse', 'Accounts']), CustomerController.getCustomers);
router.get('/:id', requireAuth, requireRole(['Admin', 'Sales', 'Warehouse', 'Accounts']), CustomerController.getCustomerById);

// Write permissions (Admin, Sales only)
router.post('/', requireAuth, requireRole(['Admin', 'Sales']), CustomerController.createCustomer);
router.put('/:id', requireAuth, requireRole(['Admin', 'Sales']), CustomerController.updateCustomer);
router.post('/:id/notes', requireAuth, requireRole(['Admin', 'Sales']), CustomerController.addFollowUpNote);

export default router;
