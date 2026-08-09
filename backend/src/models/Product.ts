import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class Product extends Model {
  public id!: number;
  public name!: string;
  public sku!: string;
  public category!: string;
  public unitPrice!: number;
  public currentStock!: number;
  public minStockAlert!: number;
  public warehouseLocation!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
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
