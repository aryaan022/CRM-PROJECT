import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class Challan extends Model {
  public id!: number;
  public challanNumber!: string;
  public customerId!: number;
  public totalQuantity!: number;
  public totalAmount!: number;
  public status!: 'Draft' | 'Confirmed' | 'Cancelled';
  public createdBy!: number;
  public confirmedBy!: number | null;
  public confirmedAt!: Date | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Challan.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    challanNumber: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    customerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    totalQuantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    totalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0.00,
    },
    status: {
      type: DataTypes.ENUM('Draft', 'Confirmed', 'Cancelled'),
      allowNull: false,
      defaultValue: 'Draft',
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    confirmedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    confirmedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'challans',
    indexes: [
      { unique: true, fields: ['challanNumber'] },
      { fields: ['customerId'] },
      { fields: ['status'] },
      { fields: ['createdAt'] },
    ],
  }
);
