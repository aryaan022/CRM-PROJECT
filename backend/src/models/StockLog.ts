import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class StockLog extends Model {
  declare id: number;
  declare productId: number;
  declare quantityChanged: number;
  declare movementType: 'IN' | 'OUT';
  declare reason: string;
  declare referenceType: string | null;
  declare referenceId: string | null;
  declare createdBy: number | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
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
