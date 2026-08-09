import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase, sequelize } from './config/db';
import authRoutes from './modules/auth/auth.routes';
import customerRoutes from './modules/customers/customers.routes';
import productRoutes from './modules/products/products.routes';
import challanRoutes from './modules/challans/challans.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: '*', // For development, allow all origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Standard health check route
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/challans', challanRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Global Error Handler (must be registered last)
app.use(errorHandler);

// Database initialization & server start
async function startServer() {
  try {
    // 1. Ensure DB exists and connection is valid
    await initializeDatabase();
    
    // 2. Sync database schema (safe sync, does not drop tables)
    await sequelize.sync();
    console.log('Database synced successfully.');
    
    // 3. Listen on port
    app.listen(port, () => {
      console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${port}`);
    });
  } catch (error) {
    console.error('Server failed to start due to database errors:', error);
    process.exit(1);
  }
}

startServer();
