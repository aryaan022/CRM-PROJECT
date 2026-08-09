import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class StockLog extends Model {
  public id!: number;
  public productId!: number;
  public quantityChanged!: number;
  public movementType!: 'IN' | 'OUT';
  public reason!: string;
  public referenceType!: string | null;
  public referenceId!: string | null;
  public createdBy!: number | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

StockLog.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    quantityChanged: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    movementType: {
      type: DataTypes.ENUM('IN', 'OUT'),
      allowNull: false,
    },
    reason: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    referenceType: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    referenceId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'stock_logs',
    indexes: [
      { fields: ['productId'] },
      { fields: ['createdAt'] },
    ],
  }
);
