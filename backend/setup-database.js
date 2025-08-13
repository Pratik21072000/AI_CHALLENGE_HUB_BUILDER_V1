import { initializeDatabase } from './config/database.js';
import { sequelize } from './config/database.js';
import './models/index.js';

const setupDatabase = async () => {
  try {
    console.log('🔧 Setting up database...');
    
    // Initialize database and sync models
    await initializeDatabase();
    
    console.log('✅ Database setup completed successfully!');
    console.log('📊 Database file location: ./database/challenge_hub.db');
    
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
