import { Op } from 'sequelize';
import { sequelize } from '../../config/db';
import { Challan, ChallanItem, Customer, Product, StockLog, User } from '../../models';
import { AppError } from '../../utils/AppError';

export class ChallanService {
  public static async createChallan(data: {
    customerId: number;
    items: { productId: number; quantity: number }[];
  }, userId: number) {
    const { customerId, items } = data;

    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      throw new AppError(400, 'BAD_REQUEST', 'Customer ID and at least one item are required.');
    }

    // Verify Customer exists
    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }

    return await sequelize.transaction(async (t) => {
      // 1. Generate Challan Number: CHLN-YYYY-NNNN
      const currentYear = new Date().getFullYear();
      const count = await Challan.count({
        where: {
          challanNumber: {
            [Op.like]: `CHLN-${currentYear}-%`,
          },
        },
        transaction: t,
      });
      const nextNumber = String(count + 1).padStart(4, '0');
      const challanNumber = `CHLN-${currentYear}-${nextNumber}`;

      // 2. Create Challan Header (temp totals, updated below)
      const challan = await Challan.create({
        challanNumber,
        customerId,
        totalQuantity: 0,
        totalAmount: 0.00,
        status: 'Draft',
        createdBy: userId,
      }, { transaction: t });

      let totalQty = 0;
      let totalAmt = 0;

      // 3. Create items with snapshotted product data
      for (const item of items) {
        const qty = parseInt(item.quantity as any, 10);
        if (!qty || qty <= 0) {
          throw new AppError(400, 'BAD_REQUEST', 'Item quantity must be a positive integer.');
        }

        const product = await Product.findByPk(item.productId, { transaction: t });
        if (!product) {
          throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product ID ${item.productId} not found.`);
        }

        const subtotal = product.unitPrice * qty;
        totalQty += qty;
        totalAmt += subtotal;

        await ChallanItem.create({
          challanId: challan.id,
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          unitPrice: product.unitPrice,
          quantity: qty,
          subtotal,
        }, { transaction: t });
      }

      // 4. Update Challan totals
      await challan.update({
        totalQuantity: totalQty,
        totalAmount: totalAmt,
      }, { transaction: t });

      return challan;
    });
  }

  public static async getChallans(options: {
    status?: 'Draft' | 'Confirmed' | 'Cancelled';
    customerId?: number;
    page?: number;
    limit?: number;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;

    const whereClause: any = {};

    if (options.status) {
      whereClause.status = options.status;
    }
    if (options.customerId) {
      whereClause.customerId = options.customerId;
    }

    const { rows, count } = await Challan.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Customer,
          as: 'customer',
          attributes: ['id', 'name', 'businessName'],
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username'],
        },
      ],
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    return {
      challans: rows,
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    };
  }

  public static async getChallanById(id: number) {
    const challan = await Challan.findByPk(id, {
      include: [
        {
          model: Customer,
          as: 'customer',
        },
        {
          model: ChallanItem,
          as: 'items',
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username', 'role'],
        },
        {
          model: User,
          as: 'confirmer',
          attributes: ['id', 'username', 'role'],
        },
      ],
    });

    if (!challan) {
      throw new AppError(404, 'CHALLAN_NOT_FOUND', 'Challan not found.');
    }

    return challan;
  }

  public static async confirmChallan(id: number, userId: number) {
    return await sequelize.transaction(async (t) => {
      // 1. Fetch challan
      const challan = await Challan.findByPk(id, { transaction: t });
      if (!challan) {
        throw new AppError(404, 'CHALLAN_NOT_FOUND', 'Challan not found.');
      }

      // 2. Enforce state machine rules (Draft -> Confirmed only)
      if (challan.status !== 'Draft') {
        throw new AppError(
          400,
          'INVALID_STATE_TRANSITION',
          `Cannot confirm challan. Current status is '${challan.status}'. Only 'Draft' challans can be confirmed.`
        );
      }

      // 3. Fetch all items
      const items = await ChallanItem.findAll({
        where: { challanId: id },
        transaction: t,
      });

      // 4. Validate stock availability and lock product rows
      for (const item of items) {
        // Lock product row to prevent race conditions during concurrent orders
        const product = await Product.findByPk(item.productId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (!product) {
          throw new AppError(
            404,
            'PRODUCT_NOT_FOUND',
            `Product '${item.productName}' (SKU: ${item.sku}) no longer exists.`
          );
        }

        if (product.currentStock < item.quantity) {
          throw new AppError(
            400,
            'INSUFFICIENT_STOCK',
            `Insufficient stock for Product '${product.name}' (SKU: ${product.sku}). Available: ${product.currentStock}, Requested: ${item.quantity}.`,
            {
              productId: product.id,
              productName: product.name,
              sku: product.sku,
              available: product.currentStock,
              requested: item.quantity,
            }
          );
        }

        // Reduce stock
        const newStock = product.currentStock - item.quantity;
        await product.update({ currentStock: newStock }, { transaction: t });

        // Log stock movement
        await StockLog.create({
          productId: product.id,
          quantityChanged: -item.quantity,
          movementType: 'OUT',
          reason: 'Sales Challan Delivery Confirmation',
          referenceType: 'CHALLAN',
          referenceId: challan.challanNumber,
          createdBy: userId,
        }, { transaction: t });
      }

      // 5. Update Challan Header status
      await challan.update({
        status: 'Confirmed',
        confirmedBy: userId,
        confirmedAt: new Date(),
      }, { transaction: t });

      return challan;
    });
  }

  public static async cancelChallan(id: number) {
    const challan = await Challan.findByPk(id);
    if (!challan) {
      throw new AppError(404, 'CHALLAN_NOT_FOUND', 'Challan not found.');
    }

    // State machine check
    if (challan.status !== 'Draft') {
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Cannot cancel challan. Current status is '${challan.status}'. Only 'Draft' challans can be cancelled.`
      );
    }

    await challan.update({
      status: 'Cancelled',
    });

    return challan;
  }
}
