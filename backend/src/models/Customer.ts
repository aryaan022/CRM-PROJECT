import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db';

export class Customer extends Model {
  declare id: number;
  declare name: string;
  declare mobile: string;
  declare email: string;
  declare businessName: string;
  declare gstNumber: string | null;
  declare customerType: 'Retail' | 'Wholesale' | 'Distributor';
  declare address: string;
  declare status: 'Lead' | 'Active' | 'Inactive';
  declare followUpDate: string | null; // Date as string from SQL
  declare notes: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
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
