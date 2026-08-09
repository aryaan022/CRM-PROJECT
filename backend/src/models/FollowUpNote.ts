import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class FollowUpNote extends Model {
  declare id: number;
  declare customerId: number;
  declare note: string;
  declare createdBy: number | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

FollowUpNote.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    customerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'follow_up_notes',
    indexes: [
      { fields: ['customerId'] },
      { fields: ['createdBy'] },
    ],
  }
);
