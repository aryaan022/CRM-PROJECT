import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class Customer extends Model {
  public id!: number;
  public name!: string;
  public mobile!: string;
  public email!: string;
  public businessName!: string;
  public gstNumber!: string | null;
  public customerType!: 'Retail' | 'Wholesale' | 'Distributor';
  public address!: string;
  public status!: 'Lead' | 'Active' | 'Inactive';
  public followUpDate!: Date | null;
  public notes!: string | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Customer.init(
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
    mobile: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isEmail: true,
      },
    },
    businessName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    gstNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    customerType: {
      type: DataTypes.ENUM('Retail', 'Wholesale', 'Distributor'),
      allowNull: false,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('Lead', 'Active', 'Inactive'),
      allowNull: false,
      defaultValue: 'Lead',
    },
    followUpDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'customers',
    indexes: [
      { fields: ['mobile'] },
      { fields: ['businessName'] },
      { fields: ['status'] },
    ],
  }
);
