import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class FollowUpNote extends Model {
  public id!: number;
  public customerId!: number;
  public note!: string;
  public createdBy!: number | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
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
