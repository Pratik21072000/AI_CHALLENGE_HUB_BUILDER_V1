import express from 'express';
import { sequelize, sqliteSequelize, syncToMSSQL, syncFromMSSQL } from '../config/database.js';

const router = express.Router();

// Helper function to get the correct parameter placeholder
const getParamPlaceholder = (index) => {
  // Check if we're using MSSQL by looking at the dialect
  const isMSSQL = sequelize.getDialect() === 'mssql';
  return isMSSQL ? `@param${index}` : '?';
};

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

// Get all challenges
router.get('/', async (req, res) => {
  try {
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    let query;
    if (isMSSQL) {
      query = `
        SELECT 
          c.*,
          COUNT(ca.[id]) as acceptanceCount,
          COUNT(s.[id]) as submissionCount
        FROM [CH].[Challenges] c
        LEFT JOIN [CH].[ChallengeAcceptances] ca ON c.[id] = ca.[challenge_id]
        LEFT JOIN [CH].[Submissions] s ON c.[id] = s.[challenge_id]
        GROUP BY c.[id], c.[title], c.[description], c.[full_description], c.[expected_outcome], 
                 c.[tags], c.[points], c.[penalty_points], c.[deadline], c.[attachments], 
                 c.[created_by], c.[created_at], c.[updated_at]
        ORDER BY c.[created_at] DESC
      `;
    } else {
      query = `
        SELECT 
          c.*,
          COUNT(ca.id) as acceptanceCount,
          COUNT(s.id) as submissionCount
        FROM challenges c
        LEFT JOIN challenge_acceptances ca ON c.id = ca.challenge_id
        LEFT JOIN submissions s ON c.id = s.challenge_id
        GROUP BY c.id
        ORDER BY c.created_at DESC
      `;
    }

    const [results] = await sequelize.query(query);
    res.json(results);
  } catch (error) {
    console.error('Error fetching challenges:', error);
    res.status(500).json({ error: 'Failed to fetch challenges', details: error.message });
  }
});

// Get all acceptances
router.get('/acceptances', async (req, res) => {
  try {
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    const [results] = await sequelize.query(
      isMSSQL 
        ? `SELECT ca.*, c.title as challenge_title, u.display_name FROM [CH].[ChallengeAcceptances] ca JOIN [CH].[Challenges] c ON ca.[challenge_id] = c.[id] LEFT JOIN [CH].[Users] u ON ca.[username] = u.[username] ORDER BY ca.[accepted_at] DESC`
        : `SELECT ca.*, c.title as challenge_title FROM challenge_acceptances ca JOIN challenges c ON ca.challenge_id = c.id ORDER BY ca.accepted_at DESC`
    );

    res.json(results);
  } catch (error) {
    console.error('Error fetching all acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch acceptances', details: error.message });
  }
});

// Get challenge by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    let query;
    if (isMSSQL) {
      query = `
        SELECT 
          c.*,
          COUNT(ca.[id]) as acceptanceCount,
          COUNT(s.[id]) as submissionCount
        FROM [CH].[Challenges] c
        LEFT JOIN [CH].[ChallengeAcceptances] ca ON c.[id] = ca.[challenge_id]
        LEFT JOIN [CH].[Submissions] s ON c.[id] = s.[challenge_id]
        WHERE c.[id] = @param0
        GROUP BY c.[id], c.[title], c.[description], c.[full_description], c.[expected_outcome], 
                 c.[tags], c.[points], c.[penalty_points], c.[deadline], c.[attachments], 
                 c.[created_by], c.[created_at], c.[updated_at]
      `;
    } else {
      query = `
        SELECT 
          c.*,
          COUNT(ca.id) as acceptanceCount,
          COUNT(s.id) as submissionCount
        FROM challenges c
        LEFT JOIN challenge_acceptances ca ON c.id = ca.challenge_id
        LEFT JOIN submissions s ON c.id = s.challenge_id
        WHERE c.id = ?
        GROUP BY c.id
      `;
    }

    const [results] = await sequelize.query(query, {
      replacements: createParams([id])
    });

    if (results.length === 0) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    res.json(results[0]);
  } catch (error) {
    console.error('Error fetching challenge:', error);
    res.status(500).json({ error: 'Failed to fetch challenge', details: error.message });
  }
});

// Create new challenge with dual storage support
router.post('/', async (req, res) => {
  try {
    const {
      title,
      description,
      fullDescription,
      expectedOutcome,
      tags,
      points,
      penaltyPoints,
      deadline,
      attachments,
      createdBy
    } = req.body;

    const isMSSQL = sequelize.getDialect() === 'mssql';
    let newChallenge;
    
    // Try to create in primary database first
    try {
      let query;
      if (isMSSQL) {
                      query = `
          INSERT INTO [CH].[Challenges] (
            [title], [description], [full_description], [expected_outcome], 
            [tags], [points], [penalty_points], [deadline], [attachments], [created_by],
            [created_at], [updated_at]
          ) OUTPUT INSERTED.[id]
          VALUES (@param0, @param1, @param2, @param3, @param4, @param5, @param6, @param7, @param8, @param9, SYSUTCDATETIME(), SYSUTCDATETIME())
        `;
      } else {
        query = `
          INSERT INTO challenges (
            title, description, full_description, expected_outcome, 
            tags, points, penalty_points, deadline, attachments, created_by,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `;
      }

      const values = [
        title,
        description,
        fullDescription,
        expectedOutcome,
        JSON.stringify(tags),
        points,
        penaltyPoints,
        deadline,
        JSON.stringify(attachments || []),
        createdBy
      ];

      const [result] = await sequelize.query(query, {
        replacements: createParams(values)
      });

      let newId;
      if (isMSSQL) {
        newId = result[0].id;
      } else {
        // For SQLite, get the last inserted ID
        const [lastIdResult] = await sequelize.query('SELECT last_insert_rowid() as id');
        newId = lastIdResult[0].id;
      }
      
      const [challengeResult] = await sequelize.query(
        isMSSQL ? `SELECT * FROM [CH].[Challenges] WHERE [id] = @param0` : `SELECT * FROM challenges WHERE id = ?`,
        { replacements: createParams([newId]) }
      );

      newChallenge = challengeResult[0];
      
      // If MSSQL is primary and SQLite is available, sync to SQLite
      if (isMSSQL && sqliteSequelize) {
        await sqliteSequelize.query(`
          INSERT OR REPLACE INTO [TempChallenges] (
            [id], [title], [description], [full_description], [expected_outcome], 
            [tags], [points], [penalty_points], [deadline], [attachments], [created_by],
            [created_at], [updated_at], [sync_status]
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'synced')
        `, {
          replacements: [
            newId, title, description, fullDescription, expectedOutcome,
            JSON.stringify(tags), points, penaltyPoints, deadline,
            JSON.stringify(attachments || []), createdBy
          ]
        });
      }
      
    } catch (primaryError) {
      console.error('Primary database error:', primaryError);
      
      // If primary database fails and SQLite is available, use SQLite as fallback
      if (sqliteSequelize) {
        console.log('Falling back to SQLite storage...');
        
        const [result] = await sqliteSequelize.query(`
          INSERT INTO [TempChallenges] (
            [title], [description], [full_description], [expected_outcome], 
            [tags], [points], [penalty_points], [deadline], [attachments], [created_by],
            [created_at], [updated_at], [sync_status]
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'pending')
        `, {
          replacements: [
            title, description, fullDescription, expectedOutcome,
            JSON.stringify(tags), points, penaltyPoints, deadline,
            JSON.stringify(attachments || []), createdBy
          ]
        });

        // For SQLite temp storage, get the last inserted ID
        const [lastIdResult] = await sqliteSequelize.query('SELECT last_insert_rowid() as id');
        const tempId = lastIdResult[0].id;
        
        const [challengeResult] = await sqliteSequelize.query(
          `SELECT * FROM [TempChallenges] WHERE [id] = ?`,
          { replacements: [tempId] }
        );

        newChallenge = challengeResult[0];
        newChallenge.storage_type = 'sqlite_temp';
        
        // Try to sync to primary database in background
        setTimeout(async () => {
          try {
            await syncToMSSQL();
          } catch (syncError) {
            console.error('Background sync failed:', syncError);
          }
        }, 1000);
        
      } else {
        throw primaryError;
      }
    }

    res.status(201).json(newChallenge);
  } catch (error) {
    console.error('Error creating challenge:', error);
    res.status(500).json({ error: 'Failed to create challenge', details: error.message });
  }
});

// Accept challenge
router.post('/accept', async (req, res) => {
  try {
    const { challengeId, username, committedDate } = req.body;
    const isMSSQL = sequelize.getDialect() === 'mssql';

    // Check if user already has an active challenge
    const [existingAcceptance] = await sequelize.query(
      isMSSQL 
        ? `SELECT [id] FROM [CH].[ChallengeAcceptances] WHERE [username] = @param0 AND [status] IN ('Accepted', 'Submitted', 'Pending Review', 'Under Review')`
        : `SELECT id FROM challenge_acceptances WHERE username = ? AND status IN ('Accepted', 'Submitted', 'Pending Review', 'Under Review')`,
      { replacements: createParams([username]) }
    );

    if (existingAcceptance.length > 0) {
      return res.status(400).json({ error: 'User already has an active challenge' });
    }

    // Create acceptance
    let insertQuery;
    if (isMSSQL) {
      insertQuery = `
        INSERT INTO [CH].[ChallengeAcceptances] (
          [challenge_id], [username], [status], [committed_date]
        ) OUTPUT INSERTED.[id]
        VALUES (@param0, @param1, 'Accepted', @param2)
      `;
    } else {
      insertQuery = `
        INSERT INTO challenge_acceptances (
          challenge_id, username, status, committed_date,
          accepted_at, updated_at
        ) VALUES (?, ?, 'Accepted', ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;
    }

    const [result] = await sequelize.query(insertQuery, {
      replacements: createParams([challengeId, username, committedDate])
    });

    let acceptanceId;
    if (isMSSQL) {
      acceptanceId = result[0].id;
    } else {
      // For SQLite, get the last inserted ID
      const [lastIdResult] = await sequelize.query('SELECT last_insert_rowid() as id');
      acceptanceId = lastIdResult[0].id;
    }

    const [acceptance] = await sequelize.query(
      isMSSQL ? `SELECT * FROM [CH].[ChallengeAcceptances] WHERE [id] = @param0` : `SELECT * FROM challenge_acceptances WHERE id = ?`,
      { replacements: createParams([acceptanceId]) }
    );

    res.status(201).json(acceptance[0]);
  } catch (error) {
    console.error('Error accepting challenge:', error);
    res.status(500).json({ error: 'Failed to accept challenge', details: error.message });
  }
});

// Get user acceptances
router.get('/acceptances/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
         const [results] = await sequelize.query(
       isMSSQL 
         ? `SELECT ca.*, c.title as challenge_title, c.points as challenge_points FROM [CH].[ChallengeAcceptances] ca JOIN [CH].[Challenges] c ON ca.[challenge_id] = c.[id] WHERE ca.[username] = @param0 ORDER BY ca.[accepted_at] DESC`
         : `SELECT ca.*, c.title as challenge_title, c.points as challenge_points FROM challenge_acceptances ca JOIN challenges c ON ca.challenge_id = c.id WHERE ca.username = ? ORDER BY ca.accepted_at DESC`,
       { replacements: createParams([username]) }
     );

    res.json(results);
  } catch (error) {
    console.error('Error fetching user acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch user acceptances', details: error.message });
  }
});

// Get challenge acceptances
router.get('/:id/acceptances', async (req, res) => {
  try {
    const { id } = req.params;
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
         const [results] = await sequelize.query(
       isMSSQL 
         ? `SELECT ca.*, u.display_name, u.department FROM [CH].[ChallengeAcceptances] ca LEFT JOIN [CH].[Users] u ON ca.[username] = u.[username] WHERE ca.[challenge_id] = @param0 ORDER BY ca.[accepted_at] DESC`
         : `SELECT ca.* FROM challenge_acceptances ca WHERE ca.challenge_id = ? ORDER BY ca.accepted_at DESC`,
       { replacements: createParams([id]) }
     );

    res.json(results);
  } catch (error) {
    console.error('Error fetching challenge acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch challenge acceptances', details: error.message });
  }
});

// Delete acceptance
router.delete('/accept/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { username } = req.body;
    const isMSSQL = sequelize.getDialect() === 'mssql';

         const [result] = await sequelize.query(
       isMSSQL 
         ? `DELETE FROM [CH].[ChallengeAcceptances] WHERE [id] = @param0 AND [username] = @param1`
         : `DELETE FROM challenge_acceptances WHERE id = ? AND username = ?`,
       { replacements: createParams([id, username]) }
     );

    const affectedRows = isMSSQL ? result.rowsAffected[0] : result.changes;
    if (affectedRows === 0) {
      return res.status(404).json({ error: 'Acceptance not found or unauthorized' });
    }

    res.json({ message: 'Acceptance deleted successfully' });
  } catch (error) {
    console.error('Error deleting acceptance:', error);
    res.status(500).json({ error: 'Failed to delete acceptance', details: error.message });
  }
});

// Get acceptance status
router.get('/:id/acceptance-status', async (req, res) => {
  try {
    const { id } = req.params;
    const { username } = req.query;
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
         const [results] = await sequelize.query(
       isMSSQL 
         ? `SELECT status, accepted_at, committed_date FROM [CH].[ChallengeAcceptances] WHERE [challenge_id] = @param0 AND [username] = @param1`
         : `SELECT status, accepted_at, committed_date FROM challenge_acceptances WHERE challenge_id = ? AND username = ?`,
       { replacements: createParams([id, username]) }
     );

    res.json(results[0] || null);
  } catch (error) {
    console.error('Error fetching acceptance status:', error);
    res.status(500).json({ error: 'Failed to fetch acceptance status', details: error.message });
  }
});



// Update challenge
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      fullDescription,
      expectedOutcome,
      tags,
      points,
      penaltyPoints,
      deadline,
      attachments
    } = req.body;

    const isMSSQL = sequelize.getDialect() === 'mssql';
    
         let query;
     if (isMSSQL) {
       query = `
         UPDATE [CH].[Challenges] 
         SET [title] = @param0,
             [description] = @param1,
             [full_description] = @param2,
             [expected_outcome] = @param3,
             [tags] = @param4,
             [points] = @param5,
             [penalty_points] = @param6,
             [deadline] = @param7,
             [attachments] = @param8,
             [updated_at] = SYSUTCDATETIME()
         OUTPUT INSERTED.*
         WHERE [id] = @param9
       `;
     } else {
      query = `
        UPDATE challenges 
        SET title = ?,
            description = ?,
            full_description = ?,
            expected_outcome = ?,
            tags = ?,
            points = ?,
            penalty_points = ?,
            deadline = ?,
            attachments = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
    }

    const values = [
      title,
      description,
      fullDescription,
      expectedOutcome,
      JSON.stringify(tags),
      points,
      penaltyPoints,
      deadline,
      JSON.stringify(attachments || []),
      id
    ];

    const [result] = await sequelize.query(query, {
      replacements: createParams(values)
    });

    if (isMSSQL) {
      if (result.length === 0) {
        return res.status(404).json({ error: 'Challenge not found' });
      }
      res.json(result[0]);
    } else {
      if (result.changes === 0) {
        return res.status(404).json({ error: 'Challenge not found' });
      }
      // For SQLite, fetch the updated record
      const [updatedChallenge] = await sequelize.query(
        `SELECT * FROM challenges WHERE id = ?`,
        { replacements: [id] }
      );
      res.json(updatedChallenge[0]);
    }
  } catch (error) {
    console.error('Error updating challenge:', error);
    res.status(500).json({ error: 'Failed to update challenge', details: error.message });
  }
});

// Delete challenge
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const isMSSQL = sequelize.getDialect() === 'mssql';

         const [result] = await sequelize.query(
       isMSSQL 
         ? `DELETE FROM [CH].[Challenges] WHERE [id] = @param0`
         : `DELETE FROM challenges WHERE id = ?`,
       { replacements: createParams([id]) }
     );

    const affectedRows = isMSSQL ? result.rowsAffected[0] : result.changes;
    if (affectedRows === 0) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    res.json({ message: 'Challenge deleted successfully' });
  } catch (error) {
    console.error('Error deleting challenge:', error);
    res.status(500).json({ error: 'Failed to delete challenge', details: error.message });
  }
});

// Sync data between databases
router.post('/sync', async (req, res) => {
  try {
    const { direction } = req.body; // 'to-mssql' or 'from-mssql'
    
    if (direction === 'to-mssql') {
      await syncToMSSQL();
      res.json({ message: 'Data synced to MSSQL successfully' });
    } else if (direction === 'from-mssql') {
      await syncFromMSSQL();
      res.json({ message: 'Data synced from MSSQL successfully' });
    } else {
      res.status(400).json({ error: 'Invalid sync direction. Use "to-mssql" or "from-mssql"' });
    }
  } catch (error) {
    console.error('Error syncing data:', error);
    res.status(500).json({ error: 'Failed to sync data', details: error.message });
  }
});

export default router;
