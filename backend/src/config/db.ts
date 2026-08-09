import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

// Establish Sequelize instance using SQLite for zero-config out-of-the-box run
const dbPath = path.resolve(__dirname, '../../database.sqlite');

export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: dbPath,
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  define: {
    timestamps: true, // adds createdAt and updatedAt
  },
});

// Helper function to initialize database
export async function initializeDatabase() {
  try {
    await sequelize.authenticate();
    console.log('SQLite Database connection has been established successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    throw error;
  }
}
