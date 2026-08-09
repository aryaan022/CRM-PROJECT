import { User } from './User';
import { Customer } from './Customer';
import { FollowUpNote } from './FollowUpNote';
import { Product } from './Product';
import { StockLog } from './StockLog';
import { Challan } from './Challan';
import { ChallanItem } from './ChallanItem';

// Customer <-> FollowUpNote
Customer.hasMany(FollowUpNote, { foreignKey: 'customerId', as: 'followUpNotes', onDelete: 'CASCADE' });
FollowUpNote.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

// User <-> FollowUpNote
User.hasMany(FollowUpNote, { foreignKey: 'createdBy', as: 'createdNotes' });
FollowUpNote.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// Product <-> StockLog
Product.hasMany(StockLog, { foreignKey: 'productId', as: 'stockLogs', onDelete: 'CASCADE' });
StockLog.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// User <-> StockLog
User.hasMany(StockLog, { foreignKey: 'createdBy', as: 'createdStockLogs' });
StockLog.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// Customer <-> Challan
Customer.hasMany(Challan, { foreignKey: 'customerId', as: 'challans' });
Challan.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

// User <-> Challan (Created By)
User.hasMany(Challan, { foreignKey: 'createdBy', as: 'createdChallans' });
Challan.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// User <-> Challan (Confirmed By)
User.hasMany(Challan, { foreignKey: 'confirmedBy', as: 'confirmedChallans' });
Challan.belongsTo(User, { foreignKey: 'confirmedBy', as: 'confirmer' });

// Challan <-> ChallanItem
Challan.hasMany(ChallanItem, { foreignKey: 'challanId', as: 'items', onDelete: 'CASCADE' });
ChallanItem.belongsTo(Challan, { foreignKey: 'challanId', as: 'challan' });

// Product <-> ChallanItem
Product.hasMany(ChallanItem, { foreignKey: 'productId', as: 'challanItems' });
ChallanItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

export {
  User,
  Customer,
  FollowUpNote,
  Product,
  StockLog,
  Challan,
  ChallanItem,
};
