import express from 'express';
import { sequelize } from '../config/database.js';

const router = express.Router();

// Initialize demo data
router.post('/init', async (req, res) => {
  try {
    console.log('🔄 Initializing demo data...');

    // Create demo users
    await sequelize.query(`
      INSERT OR IGNORE INTO users (username, name, email, department, points, created_at, updated_at)
      VALUES 
        ('employee01', 'John Doe', 'john.doe@company.com', 'Engineering', 0, NOW(), NOW()),
        ('employee02', 'Lisa Thompson', 'lisa.thompson@company.com', 'Design', 0, NOW(), NOW()),
        ('employee03', 'Mike Chen', 'mike.chen@company.com', 'Product', 0, NOW(), NOW()),
        ('manager01', 'Sarah Wilson', 'sarah.wilson@company.com', 'Management', 0, NOW(), NOW())
    `);

    // Create demo challenges
    await sequelize.query(`
      INSERT OR IGNORE INTO challenges (
        id, title, description, full_description, expected_outcome, 
        tags, status, points, penalty_points, deadline, 
        attachments, created_by, created_at, updated_at
      )
      VALUES 
        (
          'demo-challenge-1',
          'Build a React Todo App',
          'Create a modern todo application using React and TypeScript',
          'Create a modern todo application using React and TypeScript. The app should include features like adding, editing, deleting, and marking todos as complete. Use modern React patterns and ensure good UX.',
          'A fully functional todo application with clean code and good user experience',
          '["React", "TypeScript", "CSS"]',
          'Open',
          500,
          50,
          '2024-12-31',
          '[]',
          'Sarah Wilson',
          NOW(),
          NOW()
        ),
        (
          'demo-challenge-2',
          'Design System Components',
          'Create reusable UI components for our design system',
          'Design and implement a set of reusable UI components that can be used across our applications. Include components like Button, Input, Modal, and Card with proper documentation.',
          'A comprehensive design system with well-documented components',
          '["React", "Storybook", "Design"]',
          'Open',
          750,
          75,
          '2024-12-15',
          '[]',
          'Sarah Wilson',
          NOW(),
          NOW()
        ),
        (
          'demo-challenge-3',
          'API Integration Challenge',
          'Integrate external APIs into our application',
          'Research and integrate 2-3 external APIs into our application. Implement proper error handling, loading states, and data caching. Document the integration process.',
          'Successfully integrated APIs with proper error handling and documentation',
          '["JavaScript", "API", "Documentation"]',
          'Open',
          600,
          60,
          '2024-12-20',
          '[]',
          'Sarah Wilson',
          NOW(),
          NOW()
        )
    `);

    // Create demo challenge acceptances
    await sequelize.query(`
      INSERT OR IGNORE INTO challenge_acceptances (
        id, username, challenge_id, status, committed_date, accepted_at, created_at, updated_at
      )
      VALUES 
        (
          'demo-acc-1',
          'employee01',
          'demo-challenge-1',
          'Accepted',
          '2024-11-01',
          NOW(),
          NOW(),
          NOW()
        ),
        (
          'demo-acc-2',
          'employee02',
          'demo-challenge-2',
          'Accepted',
          '2024-11-05',
          NOW(),
          NOW(),
          NOW()
        )
    `);

    // Create demo submissions
    await sequelize.query(`
      INSERT OR IGNORE INTO submissions (
        id, username, challenge_id, short_description, description, 
        technologies, source_code_url, hosted_app_url, status, 
        submitted_at, created_at, updated_at
      )
      VALUES 
        (
          'demo-sub-1',
          'employee01',
          'demo-challenge-1',
          'React Todo App with TypeScript',
          'A modern todo application built with React and TypeScript. Features include adding, editing, deleting todos, and marking them as complete.',
          '["React", "TypeScript", "CSS"]',
          'https://github.com/employee01/react-todo-app',
          'https://react-todo-app-demo.netlify.app',
          'Submitted',
          NOW(),
          NOW(),
          NOW()
        )
    `);

    console.log('✅ Demo data initialized successfully');

    res.json({ 
      message: 'Demo data initialized successfully',
      users: 4,
      challenges: 3,
      acceptances: 2,
      submissions: 1
    });
  } catch (error) {
    console.error('❌ Error initializing demo data:', error);
    res.status(500).json({ error: 'Failed to initialize demo data' });
  }
});

// Clear demo data
router.delete('/clear', async (req, res) => {
  try {
    console.log('🔄 Clearing demo data...');

    // Clear all data (in reverse order of dependencies)
    await sequelize.query('DELETE FROM submissions');
    await sequelize.query('DELETE FROM challenge_acceptances');
    await sequelize.query('DELETE FROM challenges');
    await sequelize.query('DELETE FROM users');

    console.log('✅ Demo data cleared successfully');

    res.json({ message: 'Demo data cleared successfully' });
  } catch (error) {
    console.error('❌ Error clearing demo data:', error);
    res.status(500).json({ error: 'Failed to clear demo data' });
  }
});

export default router;
