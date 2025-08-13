import express from 'express';
import { sequelize } from '../config/database.js';

const router = express.Router();

// Helper function to create parameter object for MSSQL or array for SQLite
const createParams = (values) => {
  const isMSSQL = sequelize.getDialect() === 'mssql';
  if (isMSSQL) {
    const params = {};
    values.forEach((value, index) => {
      params[`param${index}`] = value;
    });
    return params;
  }
  return values;
};

// Initialize demo data
router.post('/init', async (req, res) => {
  try {
    console.log('🔄 Initializing demo data...');
    const isMSSQL = sequelize.getDialect() === 'mssql';

    // Clear existing data
    await sequelize.query('DELETE FROM submission_reviews');
    await sequelize.query('DELETE FROM submissions');
    await sequelize.query('DELETE FROM challenge_acceptances');
    await sequelize.query('DELETE FROM challenges');
    await sequelize.query('DELETE FROM users');

    // Reset identity columns (MSSQL only)
    if (isMSSQL) {
      await sequelize.query('DBCC CHECKIDENT (users, RESEED, 0)');
      await sequelize.query('DBCC CHECKIDENT (challenges, RESEED, 0)');
      await sequelize.query('DBCC CHECKIDENT (challenge_acceptances, RESEED, 0)');
      await sequelize.query('DBCC CHECKIDENT (submissions, RESEED, 0)');
      await sequelize.query('DBCC CHECKIDENT (submission_reviews, RESEED, 0)');
    }

    // Create demo users
    const demoUsers = [
      { username: 'employee01', displayName: 'John Doe', role: 'Employee', department: 'Engineering', points: 1250 },
      { username: 'employee02', displayName: 'Lisa Thompson', role: 'Employee', department: 'Design', points: 850 },
      { username: 'employee03', displayName: 'Mike Chen', role: 'Employee', department: 'Product', points: 650 },
      { username: 'manager01', displayName: 'Sarah Wilson', role: 'Management', department: 'Management', points: 2000 }
    ];

    for (const user of demoUsers) {
      let query;
      if (isMSSQL) {
        query = `
          INSERT INTO users (username, display_name, role, department, points)
          VALUES (@param0, @param1, @param2, @param3, @param4)
        `;
      } else {
        query = `
          INSERT INTO users (username, display_name, role, department, points)
          VALUES (?, ?, ?, ?, ?)
        `;
      }
      
      await sequelize.query(query, {
        replacements: createParams([user.username, user.displayName, user.role, user.department, user.points])
      });
    }

    // Create demo challenges
    const demoChallenges = [
      {
        title: 'Build a React Dashboard',
        description: 'Create a modern dashboard using React and TypeScript',
        fullDescription: 'Develop a comprehensive dashboard that displays key metrics and allows users to interact with data. Use React 18+ with TypeScript, implement responsive design, and include data visualization components.',
        expectedOutcome: 'A fully functional dashboard with charts, tables, and interactive elements',
        tags: JSON.stringify(['React', 'TypeScript', 'Dashboard', 'Frontend']),
        points: 500,
        penaltyPoints: 75,
        deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
        createdBy: 'manager01'
      },
      {
        title: 'API Integration Challenge',
        description: 'Integrate multiple external APIs into a unified service',
        fullDescription: 'Create a service that integrates with at least 3 different external APIs (weather, news, maps, etc.). Implement proper error handling, rate limiting, and caching mechanisms.',
        expectedOutcome: 'A robust API integration service with comprehensive error handling',
        tags: JSON.stringify(['API', 'Integration', 'Backend', 'Node.js']),
        points: 750,
        penaltyPoints: 100,
        deadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000), // 21 days from now
        createdBy: 'manager01'
      },
      {
        title: 'Mobile App Development',
        description: 'Build a cross-platform mobile app using React Native',
        fullDescription: 'Develop a mobile application that works on both iOS and Android. Include features like user authentication, offline functionality, and push notifications.',
        expectedOutcome: 'A fully functional mobile app with core features implemented',
        tags: JSON.stringify(['React Native', 'Mobile', 'Cross-platform', 'JavaScript']),
        points: 1000,
        penaltyPoints: 150,
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        createdBy: 'manager01'
      }
    ];

    for (const challenge of demoChallenges) {
      let query;
      if (isMSSQL) {
        query = `
          INSERT INTO challenges (title, description, full_description, expected_outcome, tags, points, penalty_points, deadline, created_by)
          VALUES (@param0, @param1, @param2, @param3, @param4, @param5, @param6, @param7, @param8)
        `;
      } else {
        query = `
          INSERT INTO challenges (title, description, full_description, expected_outcome, tags, points, penalty_points, deadline, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
      }
      
      await sequelize.query(query, {
        replacements: createParams([
          challenge.title,
          challenge.description,
          challenge.fullDescription,
          challenge.expectedOutcome,
          challenge.tags,
          challenge.points,
          challenge.penaltyPoints,
          challenge.deadline,
          challenge.createdBy
        ])
      });
    }

    // Create demo acceptances
    const demoAcceptances = [
      { challengeId: 1, username: 'employee01', status: 'Accepted', committedDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      { challengeId: 2, username: 'employee02', status: 'Accepted', committedDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000) },
      { challengeId: 3, username: 'employee03', status: 'Accepted', committedDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) }
    ];

    for (const acceptance of demoAcceptances) {
      let query;
      if (isMSSQL) {
        query = `
          INSERT INTO challenge_acceptances (challenge_id, username, status, committed_date)
          VALUES (@param0, @param1, @param2, @param3)
        `;
      } else {
        query = `
          INSERT INTO challenge_acceptances (challenge_id, username, status, committed_date)
          VALUES (?, ?, ?, ?)
        `;
      }
      
      await sequelize.query(query, {
        replacements: createParams([acceptance.challengeId, acceptance.username, acceptance.status, acceptance.committedDate])
      });
    }

    // Create demo submissions
    const demoSubmissions = [
      {
        challengeId: 1,
        username: 'employee01',
        shortDescription: 'Modern React dashboard with real-time data',
        description: 'Built a comprehensive dashboard using React 18, TypeScript, and Chart.js. Features include real-time data updates, responsive design, and interactive charts.',
        technologies: JSON.stringify(['React', 'TypeScript', 'Chart.js', 'Tailwind CSS']),
        sourceCodeUrl: 'https://github.com/employee01/react-dashboard',
        hostedAppUrl: 'https://dashboard-demo.vercel.app',
        status: 'Submitted'
      }
    ];

    for (const submission of demoSubmissions) {
      let query;
      if (isMSSQL) {
        query = `
          INSERT INTO submissions (challenge_id, username, short_description, description, technologies, source_code_url, hosted_app_url, submitted, status)
          VALUES (@param0, @param1, @param2, @param3, @param4, @param5, @param6, 1, @param7)
        `;
      } else {
        query = `
          INSERT INTO submissions (challenge_id, username, short_description, description, technologies, source_code_url, hosted_app_url, submitted, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
        `;
      }
      
      await sequelize.query(query, {
        replacements: createParams([
          submission.challengeId,
          submission.username,
          submission.shortDescription,
          submission.description,
          submission.technologies,
          submission.sourceCodeUrl,
          submission.hostedAppUrl,
          submission.status
        ])
      });
    }

    // Create demo reviews
    const demoReviews = [
      {
        submissionId: 1,
        reviewedBy: 'manager01',
        status: 'Approved',
        reviewComment: 'Excellent work! The dashboard is well-designed and includes all required features. Great use of TypeScript and modern React patterns.',
        pointsAwarded: 500
      }
    ];

    for (const review of demoReviews) {
      let query;
      if (isMSSQL) {
        query = `
          INSERT INTO submission_reviews (submission_id, reviewed_by, status, review_comment, points_awarded)
          VALUES (@param0, @param1, @param2, @param3, @param4)
        `;
      } else {
        query = `
          INSERT INTO submission_reviews (submission_id, reviewed_by, status, review_comment, points_awarded)
          VALUES (?, ?, ?, ?, ?)
        `;
      }
      
      await sequelize.query(query, {
        replacements: createParams([
          review.submissionId,
          review.reviewedBy,
          review.status,
          review.reviewComment,
          review.pointsAwarded
        ])
      });
    }

    console.log('✅ Demo data initialized successfully');
    res.json({ message: 'Demo data initialized successfully' });
  } catch (error) {
    console.error('❌ Error initializing demo data:', error);
    res.status(500).json({ error: 'Failed to initialize demo data', details: error.message });
  }
});

// Clear all data
router.delete('/clear', async (req, res) => {
  try {
    console.log('🔄 Clearing all data...');
    const isMSSQL = sequelize.getDialect() === 'mssql';

    // Clear all tables
    await sequelize.query('DELETE FROM submission_reviews');
    await sequelize.query('DELETE FROM submissions');
    await sequelize.query('DELETE FROM challenge_acceptances');
    await sequelize.query('DELETE FROM challenges');
    await sequelize.query('DELETE FROM users');

    // Reset identity columns (MSSQL only)
    if (isMSSQL) {
      await sequelize.query('DBCC CHECKIDENT (users, RESEED, 0)');
      await sequelize.query('DBCC CHECKIDENT (challenges, RESEED, 0)');
      await sequelize.query('DBCC CHECKIDENT (challenge_acceptances, RESEED, 0)');
      await sequelize.query('DBCC CHECKIDENT (submissions, RESEED, 0)');
      await sequelize.query('DBCC CHECKIDENT (submission_reviews, RESEED, 0)');
    }

    console.log('✅ All data cleared successfully');
    res.json({ message: 'All data cleared successfully' });
  } catch (error) {
    console.error('❌ Error clearing data:', error);
    res.status(500).json({ error: 'Failed to clear data', details: error.message });
  }
});

export default router;
