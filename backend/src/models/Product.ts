import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class Product extends Model {
  declare id: number;
  declare name: string;
  declare sku: string;
  declare category: string;
  declare unitPrice: number;
  declare currentStock: number;
  declare minStockAlert: number;
  declare warehouseLocation: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Product.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    sku: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    category: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    unitPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0.00,
    },
    currentStock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    minStockAlert: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
    },
    warehouseLocation: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'products',
    indexes: [
      { unique: true, fields: ['sku'] },
      { fields: ['category'] },
    ],
  }
);
