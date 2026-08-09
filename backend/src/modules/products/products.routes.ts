import { Router } from 'express';
import { ProductController } from './products.controller';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();

// View permissions (All roles)
router.get('/', requireAuth, requireRole(['Admin', 'Sales', 'Warehouse', 'Accounts']), ProductController.getProducts);
router.get('/:id', requireAuth, requireRole(['Admin', 'Sales', 'Warehouse', 'Accounts']), ProductController.getProductById);
router.get('/:id/logs', requireAuth, requireRole(['Admin', 'Sales', 'Warehouse', 'Accounts']), ProductController.getStockLogs);

// Write permissions (Admin & Warehouse only)
router.post('/', requireAuth, requireRole(['Admin', 'Warehouse']), ProductController.createProduct);
router.put('/:id', requireAuth, requireRole(['Admin', 'Warehouse']), ProductController.updateProductMetadata);
router.post('/:id/stock-adjustment', requireAuth, requireRole(['Admin', 'Warehouse']), ProductController.adjustStock);

export default router;
