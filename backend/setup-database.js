import { initializeDatabase } from './config/database.js';
import { sequelize } from './config/database.js';

const setupDatabase = async () => {
  try {
    console.log('🔧 Setting up MSSQL database...');
    
    // Initialize database and create tables
    await initializeDatabase();
    
    console.log('✅ Database setup completed successfully!');
    console.log('📊 MSSQL Database: challenge_hub');
    
    // Test the connection
    await sequelize.authenticate();
    console.log('✅ Database connection test passed');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  }
};

setupDatabase();
