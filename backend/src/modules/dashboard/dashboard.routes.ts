import { Router, Response, NextFunction } from 'express';
import { Op } from 'sequelize';
import { sequelize } from '../../config/db';
import { Customer, Product, Challan } from '../../models';
import { requireAuth } from '../../middleware/auth';
import { AuthenticatedRequest } from '../../types';

const router = Router();

router.get('/', requireAuth, async (_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];

    // Parallel counts execution for high performance
    const [
      totalCustomers,
      totalProducts,
      lowStockProducts,
      criticallyLowProducts,
      draftChallans,
      followUpsDueToday,
      recentChallans
    ] = await Promise.all([
      Customer.count(),
      Product.count(),
      Product.count({
        where: {
          currentStock: {
            [Op.lte]: sequelize.col('minStockAlert'),
            [Op.gt]: 0,
          },
        },
      }),
      Product.count({
        where: {
          currentStock: 0,
        },
      }),
      Challan.count({
        where: {
          status: 'Draft',
        },
      }),
      Customer.count({
        where: {
          followUpDate: todayStr,
        },
      }),
      Challan.findAll({
        limit: 5,
        order: [['createdAt', 'DESC']],
        include: [
          {
            model: Customer,
            as: 'customer',
            attributes: ['id', 'name', 'businessName'],
          },
        ],
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalCustomers,
        totalProducts,
        actionRequired: {
          lowStock: lowStockProducts,
          criticallyLow: criticallyLowProducts,
          draftChallans,
          followUpsToday: followUpsDueToday,
        },
        recentChallans,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
