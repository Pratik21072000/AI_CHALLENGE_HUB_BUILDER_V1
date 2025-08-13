import { sequelize } from './backend/config/database.js';

async function testAPI() {
  try {
    console.log('Testing API...');
    
    // Add a test challenge
    const [result] = await sequelize.query(`
      INSERT INTO challenges (
        title, description, full_description, expected_outcome, 
        tags, points, penalty_points, deadline, attachments, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      'Test Challenge',
      'This is a test challenge',
      'Full test challenge description',
      'Expected test outcome',
      '[]',
      500,
      50,
      '2025-12-31',
      '[]',
      'TestUser'
    ]);
    
    console.log('Challenge created with ID:', result.lastID);
    
    // Test getting all challenges
    const [challenges] = await sequelize.query('SELECT * FROM challenges');
    console.log('All challenges:', challenges);
    
    // Test getting challenge by ID
    const [challenge] = await sequelize.query('SELECT * FROM challenges WHERE id = ?', [result.lastID]);
    console.log('Challenge by ID:', challenge);
    
    console.log('✅ API test completed successfully');
  } catch (error) {
    console.error('❌ API test failed:', error);
  }
}

testAPI();
