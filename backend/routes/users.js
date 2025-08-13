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

// Get all users
router.get('/', async (req, res) => {
  try {
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    const query = isMSSQL 
      ? `SELECT * FROM [CH].[Users] ORDER BY [points] DESC, [display_name] ASC`
      : `SELECT * FROM users ORDER BY points DESC, display_name ASC`;

    const [results] = await sequelize.query(query);

    res.json(results);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users', details: error.message });
  }
});

// Get user by username
router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    const [results] = await sequelize.query(
      isMSSQL 
        ? `SELECT * FROM [CH].[Users] WHERE [username] = @param0`
        : `SELECT * FROM users WHERE username = ?`,
      { replacements: createParams([username]) }
    );

    if (results.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(results[0]);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user', details: error.message });
  }
});

// Create new user
router.post('/', async (req, res) => {
  try {
    const {
      username,
      displayName,
      role,
      department,
      points
    } = req.body;

    const isMSSQL = sequelize.getDialect() === 'mssql';

    // Check if user already exists
    const [existingUser] = await sequelize.query(
      isMSSQL 
        ? `SELECT [id] FROM [CH].[Users] WHERE [username] = @param0`
        : `SELECT id FROM users WHERE username = ?`,
      { replacements: createParams([username]) }
    );

    if (existingUser.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    let query;
    if (isMSSQL) {
      query = `
        INSERT INTO [CH].[Users] (
          [username], [display_name], [role], [department], [points]
        ) OUTPUT INSERTED.[id]
        VALUES (@param0, @param1, @param2, @param3, @param4)
      `;
    } else {
      query = `
        INSERT INTO users (
          username, display_name, role, department, points
        ) VALUES (?, ?, ?, ?, ?)
      `;
    }

    const values = [
      username,
      displayName,
      role || 'Employee',
      department,
      points || 0
    ];

    const [result] = await sequelize.query(query, {
      replacements: createParams(values)
    });

    let userId;
    if (isMSSQL) {
      userId = result[0].id;
    } else {
      // For SQLite, get the last inserted ID
      const [lastIdResult] = await sequelize.query('SELECT last_insert_rowid() as id');
      userId = lastIdResult[0].id;
    }

    const [newUser] = await sequelize.query(
      isMSSQL 
        ? `SELECT * FROM [CH].[Users] WHERE [id] = @param0`
        : `SELECT * FROM users WHERE id = ?`,
      { replacements: createParams([userId]) }
    );

    res.status(201).json(newUser[0]);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user', details: error.message });
  }
});

// Update user points
router.patch('/:username/points', async (req, res) => {
  try {
    const { username } = req.params;
    const { points, reason } = req.body;
    const isMSSQL = sequelize.getDialect() === 'mssql';

    let query;
    if (isMSSQL) {
      query = `
        UPDATE [CH].[Users] 
        SET [points] = [points] + @param0, [updated_at] = SYSUTCDATETIME()
        OUTPUT INSERTED.*
        WHERE [username] = @param1
      `;
    } else {
      query = `
        UPDATE users 
        SET points = points + ?, updated_at = CURRENT_TIMESTAMP
        WHERE username = ?
      `;
    }

    const [result] = await sequelize.query(query, {
      replacements: createParams([points, username])
    });

    if (isMSSQL) {
      if (result.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(result[0]);
    } else {
      if (result.changes === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      // For SQLite, fetch the updated record
      const [updatedUser] = await sequelize.query(
        `SELECT * FROM users WHERE username = ?`,
        { replacements: [username] }
      );
      res.json(updatedUser[0]);
    }
  } catch (error) {
    console.error('Error updating user points:', error);
    res.status(500).json({ error: 'Failed to update user points', details: error.message });
  }
});

// Get leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    let query;
    if (isMSSQL) {
      query = `
        SELECT 
          [username],
          [display_name],
          [role],
          [department],
          [points],
          ROW_NUMBER() OVER (ORDER BY [points] DESC) as rank
        FROM [CH].[Users] 
        ORDER BY [points] DESC, [display_name] ASC
      `;
    } else {
      query = `
        SELECT 
          username,
          display_name,
          role,
          department,
          points,
          (SELECT COUNT(*) + 1 FROM users u2 WHERE u2.points > u1.points) as rank
        FROM users u1
        ORDER BY points DESC, display_name ASC
      `;
    }

    const [results] = await sequelize.query(query);
    res.json(results);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard', details: error.message });
  }
});

export default router;
