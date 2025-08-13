#!/usr/bin/env node

import { initializeDatabase, syncFromMSSQL } from '../backend/config/database.js';
import dotenv from 'dotenv';

dotenv.config();

async function setupDatabase() {
  try {
    console.log('🚀 Starting database setup...');
    
    // Initialize databases
    await initializeDatabase();
    
    // If MSSQL is configured, sync data to SQLite
    if (process.env.DB_SERVER && process.env.DB_NAME) {
      console.log('📊 Syncing data from MSSQL to SQLite...');
      await syncFromMSSQL();
    }
    
    console.log('✅ Database setup completed successfully!');
    console.log('\n📋 Setup Summary:');
    console.log(`   Primary Database: ${process.env.DB_SERVER ? 'MSSQL' : 'SQLite'}`);
    console.log(`   SQLite Temp Storage: ${process.env.SQLITE_ENABLED === 'true' ? 'Enabled' : 'Disabled'}`);
    console.log(`   Logging: ${process.env.SEQUELIZE_LOGGING === 'true' ? 'Enabled' : 'Disabled'}`);
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  }
}

setupDatabase();
