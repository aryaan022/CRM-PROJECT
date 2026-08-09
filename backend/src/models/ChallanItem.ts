import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class ChallanItem extends Model {
  declare id: number;
  declare challanId: number;
  declare productId: number;
  declare productName: string;
  declare sku: string;
  declare unitPrice: number;
  declare quantity: number;
  declare subtotal: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

ChallanItem.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    challanId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    productName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    sku: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    unitPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'challan_items',
    indexes: [
      { fields: ['challanId'] },
      { fields: ['productId'] },
    ],
  }
);
