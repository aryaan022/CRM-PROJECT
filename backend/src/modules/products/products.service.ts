import { Op } from 'sequelize';
import { sequelize } from '../../config/db';
import { Product, StockLog, User } from '../../models';
import { AppError } from '../../utils/AppError';

export class ProductService {
  public static async getProducts(options: {
    search?: string;
    lowStock?: boolean;
    page?: number;
    limit?: number;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;

    const whereClause: any = {};

    if (options.lowStock) {
      // Sequelize.col or standard sequelize operator comparing columns
      whereClause.currentStock = {
        [Op.lte]: sequelize.col('minStockAlert'),
      };
    }

    if (options.search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${options.search}%` } },
        { sku: { [Op.like]: `%${options.search}%` } },
      ];
    }

    const { rows, count } = await Product.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    return {
      products: rows,
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    };
  }

  public static async getProductById(id: number) {
    const product = await Product.findByPk(id);
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }
    return product;
  }

  public static async createProduct(data: any, userId: number) {
    const { name, sku, category, unitPrice, minStockAlert, warehouseLocation, initialStock } = data;
    
    if (!name || !sku || !category || unitPrice === undefined || !warehouseLocation) {
      throw new AppError(400, 'BAD_REQUEST', 'Required fields are missing.');
    }

    // Run inside transaction to handle initial stock logging cleanly
    const result = await sequelize.transaction(async (t) => {
      const product = await Product.create({
        name,
        sku,
        category,
        unitPrice,
        minStockAlert: minStockAlert !== undefined ? minStockAlert : 5,
        warehouseLocation,
        currentStock: 0, // start at 0, adjust below if needed
      }, { transaction: t });

      const stockToAdjust = parseInt(initialStock, 10) || 0;
      if (stockToAdjust > 0) {
        await product.update({ currentStock: stockToAdjust }, { transaction: t });
        await StockLog.create({
          productId: product.id,
          quantityChanged: stockToAdjust,
          movementType: 'IN',
          reason: 'Initial Product Import / Creation',
          referenceType: 'STOCK_ADJUSTMENT',
          referenceId: `INIT-${product.id}`,
          createdBy: userId,
        }, { transaction: t });
      }

      return product;
    });

    // Refetch to return full updated object
    return Product.findByPk(result.id);
  }

  public static async updateProductMetadata(id: number, data: any) {
    const product = await Product.findByPk(id);
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const { name, sku, category, unitPrice, minStockAlert, warehouseLocation } = data;

    // Enforce metadata only! Prevent stock updates through this endpoint
    await product.update({
      name: name !== undefined ? name : product.name,
      sku: sku !== undefined ? sku : product.sku,
      category: category !== undefined ? category : product.category,
      unitPrice: unitPrice !== undefined ? unitPrice : product.unitPrice,
      minStockAlert: minStockAlert !== undefined ? minStockAlert : product.minStockAlert,
      warehouseLocation: warehouseLocation !== undefined ? warehouseLocation : product.warehouseLocation,
    });

    return product;
  }

  public static async adjustStock(id: number, quantity: number, reason: string, userId: number) {
    if (!quantity) {
      throw new AppError(400, 'BAD_REQUEST', 'Quantity adjustment must be a non-zero integer.');
    }
    if (!reason) {
      throw new AppError(400, 'BAD_REQUEST', 'Reason for stock adjustment is required.');
    }

    return await sequelize.transaction(async (t) => {
      // Lock product row to prevent concurrent race conditions
      const product = await Product.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!product) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
      }

      const newStock = product.currentStock + quantity;
      if (newStock < 0) {
        throw new AppError(400, 'INSUFFICIENT_STOCK', `Insufficient stock. Current: ${product.currentStock}, Requested adjustment: ${quantity}`, {
          available: product.currentStock,
          requested: Math.abs(quantity),
        });
      }

      // Update stock
      await product.update({ currentStock: newStock }, { transaction: t });

      // Create log
      await StockLog.create({
        productId: product.id,
        quantityChanged: quantity,
        movementType: quantity > 0 ? 'IN' : 'OUT',
        reason,
        referenceType: 'STOCK_ADJUSTMENT',
        referenceId: `ADJ-${Date.now()}`,
        createdBy: userId,
      }, { transaction: t });

      return product;
    });
  }

  public static async getStockLogs(productId: number) {
    const logs = await StockLog.findAll({
      where: { productId },
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username', 'role'],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    return logs;
  }
}
