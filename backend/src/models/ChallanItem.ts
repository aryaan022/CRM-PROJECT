import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class ChallanItem extends Model {
  public id!: number;
  public challanId!: number;
  public productId!: number;
  public productName!: string;
  public sku!: string;
  public unitPrice!: number;
  public quantity!: number;
  public subtotal!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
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
