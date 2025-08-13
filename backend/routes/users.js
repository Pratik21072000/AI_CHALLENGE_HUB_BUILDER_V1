import express from 'express';
import { sequelize } from '../config/database.js';

const router = express.Router();

// Get all users
router.get('/', async (req, res) => {
  try {
    const [results] = await sequelize.query(`
      SELECT 
        u.*,
        COUNT(DISTINCT ca.challenge_id) as acceptedChallenges,
        COUNT(DISTINCT s.challenge_id) as submittedChallenges,
        SUM(CASE WHEN s.status = 'Approved' THEN 1 ELSE 0 END) as approvedSubmissions
      FROM users u
      LEFT JOIN challenge_acceptances ca ON u.username = ca.username
      LEFT JOIN submissions s ON u.username = s.username
      GROUP BY u.id
      ORDER BY u.total_points DESC
    `);

    res.json(results);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get user by username
router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params;

    const [results] = await sequelize.query(`
      SELECT 
        u.*,
        COUNT(DISTINCT ca.challenge_id) as acceptedChallenges,
        COUNT(DISTINCT s.challenge_id) as submittedChallenges,
        SUM(CASE WHEN s.status = 'Approved' THEN 1 ELSE 0 END) as approvedSubmissions,
        SUM(CASE WHEN s.status = 'Approved' THEN c.points ELSE 0 END) as totalEarnedPoints
      FROM users u
      LEFT JOIN challenge_acceptances ca ON u.username = ca.username
      LEFT JOIN submissions s ON u.username = s.username
      LEFT JOIN challenges c ON s.challenge_id = c.id
      WHERE u.username = ?
      GROUP BY u.id
    `, {
      replacements: [username]
    });

    if (results.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(results[0]);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Create or update user
router.post('/', async (req, res) => {
  try {
    const {
      username,
      name,
      email,
      department,
      avatar
    } = req.body;

    // Check if user exists
    const [existingUser] = await sequelize.query(`
      SELECT * FROM users WHERE username = ?
    `, {
      replacements: [username]
    });

    if (existingUser.length > 0) {
      // Update existing user
      await sequelize.query(`
        UPDATE users 
        SET name = ?, email = ?, department = ?, avatar = ?, updated_at = NOW()
        WHERE username = ?
      `, {
        replacements: [name, email, department, avatar, username]
      });
    } else {
      // Create new user
      await sequelize.query(`
        INSERT INTO users (username, name, email, department, avatar, total_points, badges)
        VALUES (?, ?, ?, ?, ?, 0, '[]')
      `, {
        replacements: [username, name, email, department, avatar]
      });
    }

    const [user] = await sequelize.query(`
      SELECT * FROM users WHERE username = ?
    `, {
      replacements: [username]
    });

    res.json(user[0]);
  } catch (error) {
    console.error('Error creating/updating user:', error);
    res.status(500).json({ error: 'Failed to create/update user' });
  }
});

// Update user points
router.patch('/:username/points', async (req, res) => {
  try {
    const { username } = req.params;
    const { points, reason } = req.body;

    await sequelize.query(`
      UPDATE users 
      SET total_points = total_points + ?, updated_at = NOW()
      WHERE username = ?
    `, {
      replacements: [points, username]
    });

    res.json({ message: 'User points updated successfully' });
  } catch (error) {
    console.error('Error updating user points:', error);
    res.status(500).json({ error: 'Failed to update user points' });
  }
});

// Get user leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const [results] = await sequelize.query(`
      SELECT 
        u.username,
        u.name,
        u.department,
        u.total_points,
        u.badges,
        COUNT(DISTINCT ca.challenge_id) as acceptedChallenges,
        COUNT(DISTINCT s.challenge_id) as submittedChallenges,
        SUM(CASE WHEN s.status = 'Approved' THEN 1 ELSE 0 END) as approvedSubmissions
      FROM users u
      LEFT JOIN challenge_acceptances ca ON u.username = ca.username
      LEFT JOIN submissions s ON u.username = s.username
      GROUP BY u.id
      ORDER BY u.total_points DESC, u.name ASC
    `);

    res.json(results);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

export default router;
