import bcrypt from 'bcryptjs';
import { sequelize, initializeDatabase } from './config/db';
import { User, Customer, Product, StockLog } from './models';

async function seed() {
  try {
    console.log('Starting database seeding...');
    
    // Initialize DB (creates database if not exists)
    await initializeDatabase();
    
    // Sync models (force sync to rebuild everything clean for seed)
    await sequelize.sync({ force: true });
    console.log('Database synced (force: true).');
    
    // 1. Seed Users
    const salt = await bcrypt.genSalt(10);
    
    const adminPassword = await bcrypt.hash('admin123', salt);
    const salesPassword = await bcrypt.hash('sales123', salt);
    const warehousePassword = await bcrypt.hash('warehouse123', salt);
    const accountsPassword = await bcrypt.hash('accounts123', salt);
    
    const users = await User.bulkCreate([
      { username: 'admin', email: 'admin@company.com', password: adminPassword, role: 'Admin' },
      { username: 'sales', email: 'sales@company.com', password: salesPassword, role: 'Sales' },
      { username: 'warehouse', email: 'warehouse@company.com', password: warehousePassword, role: 'Warehouse' },
      { username: 'accounts', email: 'accounts@company.com', password: accountsPassword, role: 'Accounts' }
    ]);
    
    const adminUser = users[0];
    console.log('Users seeded successfully.');
    
    // 2. Seed Customers
    await Customer.bulkCreate([
      {
        name: 'Amit Sharma',
        mobile: '9876543210',
        email: 'amit@acmeretail.com',
        businessName: 'Acme Retailers',
        gstNumber: '07AAAAA1111A1Z1',
        customerType: 'Retail',
        address: '123 Main Street, Sector 15, Noida, UP',
        status: 'Active',
        followUpDate: new Date().toISOString().split('T')[0],
        notes: 'Frequent buyer of soft drinks.'
      },
      {
        name: 'Rajesh Gupta',
        mobile: '9123456789',
        email: 'contact@hindustandist.com',
        businessName: 'Hindustan Distributors',
        gstNumber: '27BBBBB2222B2Z2',
        customerType: 'Distributor',
        address: '456 Ring Road, Andheri West, Mumbai, MH',
        status: 'Active',
        followUpDate: null,
        notes: 'Invoiced monthly.'
      },
      {
        name: 'Sanjeev Grover',
        mobile: '9876123456',
        email: 'grover@store.com',
        businessName: 'Grover Store',
        gstNumber: null,
        customerType: 'Wholesale',
        address: '78 Market Street, Salt Lake, Kolkata, WB',
        status: 'Lead',
        followUpDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // tomorrow
        notes: 'Interested in bulk grocery items. Needs follow-up on wholesale price list.'
      }
    ]);
    console.log('Customers seeded successfully.');
    
    // 3. Seed Products and create initial StockLogs
    const productsData = [
      { name: 'Coca Cola 500ml', sku: 'COKE-500', category: 'Beverages', unitPrice: 40.00, initialStock: 50, minStockAlert: 10, warehouseLocation: 'Aisle A-1' },
      { name: 'Pepsi 500ml', sku: 'PEPSI-500', category: 'Beverages', unitPrice: 38.00, initialStock: 8, minStockAlert: 10, warehouseLocation: 'Aisle A-2' },
      { name: 'Sprite 500ml', sku: 'SPRITE-500', category: 'Beverages', unitPrice: 39.00, initialStock: 3, minStockAlert: 10, warehouseLocation: 'Aisle A-3' },
      { name: 'Maggi Noodles 70g', sku: 'MAGGI-70', category: 'Groceries', unitPrice: 14.00, initialStock: 120, minStockAlert: 20, warehouseLocation: 'Aisle B-5' }
    ];
    
    for (const prodInfo of productsData) {
      const product = await Product.create({
        name: prodInfo.name,
        sku: prodInfo.sku,
        category: prodInfo.category,
        unitPrice: prodInfo.unitPrice,
        currentStock: prodInfo.initialStock,
        minStockAlert: prodInfo.minStockAlert,
        warehouseLocation: prodInfo.warehouseLocation,
      });
      
      // Log stock movement
      if (prodInfo.initialStock > 0) {
        await StockLog.create({
          productId: product.id,
          quantityChanged: prodInfo.initialStock,
          movementType: 'IN',
          reason: 'Initial Seeding Stock',
          referenceType: 'STOCK_ADJUSTMENT',
          referenceId: 'INITIAL_SEED',
          createdBy: adminUser.id
        });
      }
    }
    
    console.log('Products & Stock Logs seeded successfully.');
    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
