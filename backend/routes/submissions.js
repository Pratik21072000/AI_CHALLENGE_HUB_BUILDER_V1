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

// Get all submissions
router.get('/', async (req, res) => {
  try {
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    let query;
    if (isMSSQL) {
      query = `
        SELECT s.*, c.title as challenge_title, c.points as challenge_points, u.display_name
        FROM [CH].[Submissions] s
        JOIN [CH].[Challenges] c ON s.[challenge_id] = c.[id]
        LEFT JOIN [CH].[Users] u ON s.[username] = u.[username]
        ORDER BY s.[submitted_at] DESC
      `;
    } else {
      query = `
        SELECT s.*, c.title as challenge_title, c.points as challenge_points
        FROM submissions s
        JOIN challenges c ON s.challenge_id = c.id
        ORDER BY s.submitted_at DESC
      `;
    }

    const [results] = await sequelize.query(query);
    res.json(results);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions', details: error.message });
  }
});

// Get reviews
router.get('/reviews', async (req, res) => {
  try {
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    let query;
    if (isMSSQL) {
      query = `
        SELECT sr.*, s.username, s.challenge_id, c.title as challenge_title, u.display_name
        FROM [CH].[SubmissionReviews] sr
        JOIN [CH].[Submissions] s ON sr.[submission_id] = s.[id]
        JOIN [CH].[Challenges] c ON s.[challenge_id] = c.[id]
        LEFT JOIN [CH].[Users] u ON s.[username] = u.[username]
        ORDER BY sr.[reviewed_at] DESC
      `;
    } else {
      query = `
        SELECT sr.*, s.username, s.challenge_id, c.title as challenge_title
        FROM submission_reviews sr
        JOIN submissions s ON sr.submission_id = s.id
        JOIN challenges c ON s.challenge_id = c.id
        ORDER BY sr.reviewed_at DESC
      `;
    }

    const [results] = await sequelize.query(query);
    res.json(results);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews', details: error.message });
  }
});

// Get submission by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    let query;
    if (isMSSQL) {
      query = `
        SELECT s.*, c.title as challenge_title, c.points as challenge_points, u.display_name 
        FROM [CH].[Submissions] s 
        JOIN [CH].[Challenges] c ON s.[challenge_id] = c.[id] 
        LEFT JOIN [CH].[Users] u ON s.[username] = u.[username] 
        WHERE s.[id] = @param0
      `;
    } else {
      query = `
        SELECT s.*, c.title as challenge_title, c.points as challenge_points
        FROM submissions s 
        JOIN challenges c ON s.challenge_id = c.id 
        WHERE s.id = ?
      `;
    }
    
    const [results] = await sequelize.query(query, { replacements: createParams([id]) });

    if (results.length === 0) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    res.json(results[0]);
  } catch (error) {
    console.error('Error fetching submission:', error);
    res.status(500).json({ error: 'Failed to fetch submission', details: error.message });
  }
});

// Create new submission
router.post('/', async (req, res) => {
  try {
    const {
      challengeId,
      username,
      shortDescription,
      description,
      technologies,
      sourceCodeUrl,
      hostedAppUrl
    } = req.body;

    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    let query;
    if (isMSSQL) {
      query = `
        INSERT INTO [CH].[Submissions] (
          [challenge_id], [username], [short_description], [description], 
          [technologies], [source_code_url], [hosted_app_url], [submitted], [status]
        ) OUTPUT INSERTED.[id]
        VALUES (@param0, @param1, @param2, @param3, @param4, @param5, @param6, 1, 'Submitted')
      `;
    } else {
      query = `
        INSERT INTO submissions (
          challenge_id, username, short_description, description, 
          technologies, source_code_url, hosted_app_url, submitted, status,
          submitted_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'Submitted', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;
    }

    const values = [
      challengeId,
      username,
      shortDescription,
      description,
      JSON.stringify(technologies),
      sourceCodeUrl,
      hostedAppUrl
    ];

    const [result] = await sequelize.query(query, {
      replacements: createParams(values)
    });

    let submissionId;
    if (isMSSQL) {
      submissionId = result[0].id;
    } else {
      // For SQLite, get the last inserted ID
      const [lastIdResult] = await sequelize.query('SELECT last_insert_rowid() as id');
      submissionId = lastIdResult[0].id;
    }

    // Update challenge acceptance status
    await sequelize.query(
      isMSSQL 
        ? `UPDATE [CH].[ChallengeAcceptances] SET [status] = 'Submitted', [updated_at] = SYSUTCDATETIME() WHERE [challenge_id] = @param0 AND [username] = @param1`
        : `UPDATE challenge_acceptances SET status = 'Submitted', updated_at = CURRENT_TIMESTAMP WHERE challenge_id = ? AND username = ?`,
      { replacements: createParams([challengeId, username]) }
    );

    const [newSubmission] = await sequelize.query(
      isMSSQL 
        ? `SELECT s.*, c.title as challenge_title, c.points as challenge_points FROM [CH].[Submissions] s JOIN [CH].[Challenges] c ON s.[challenge_id] = c.[id] WHERE s.[id] = @param0`
        : `SELECT s.*, c.title as challenge_title, c.points as challenge_points FROM submissions s JOIN challenges c ON s.challenge_id = c.id WHERE s.id = ?`,
      { replacements: createParams([submissionId]) }
    );

    res.status(201).json(newSubmission[0]);
  } catch (error) {
    console.error('Error creating submission:', error);
    res.status(500).json({ error: 'Failed to create submission', details: error.message });
  }
});

// Get user submissions
router.get('/user/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    const [results] = await sequelize.query(
      isMSSQL 
        ? `SELECT s.*, c.title as challenge_title, c.points as challenge_points FROM [CH].[Submissions] s JOIN [CH].[Challenges] c ON s.[challenge_id] = c.[id] WHERE s.[username] = @param0 ORDER BY s.[submitted_at] DESC`
        : `SELECT s.*, c.title as challenge_title, c.points as challenge_points FROM submissions s JOIN challenges c ON s.challenge_id = c.id WHERE s.username = ? ORDER BY s.submitted_at DESC`,
      { replacements: createParams([username]) }
    );

    res.json(results);
  } catch (error) {
    console.error('Error fetching user submissions:', error);
    res.status(500).json({ error: 'Failed to fetch user submissions', details: error.message });
  }
});

// Get challenge submissions
router.get('/challenge/:challengeId', async (req, res) => {
  try {
    const { challengeId } = req.params;
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    const [results] = await sequelize.query(
      isMSSQL 
        ? `SELECT s.*, u.display_name, u.department FROM [CH].[Submissions] s LEFT JOIN [CH].[Users] u ON s.[username] = u.[username] WHERE s.[challenge_id] = @param0 ORDER BY s.[submitted_at] DESC`
        : `SELECT s.* FROM submissions s WHERE s.challenge_id = ? ORDER BY s.submitted_at DESC`,
      { replacements: createParams([challengeId]) }
    );

    res.json(results);
  } catch (error) {
    console.error('Error fetching challenge submissions:', error);
    res.status(500).json({ error: 'Failed to fetch challenge submissions', details: error.message });
  }
});

// Review submission
router.patch('/:id/review', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      status,
      reviewComment,
      pointsAwarded,
      reviewedBy
    } = req.body;

    const isMSSQL = sequelize.getDialect() === 'mssql';

    // Create review
    let reviewQuery;
    if (isMSSQL) {
      reviewQuery = `
        INSERT INTO [CH].[SubmissionReviews] (
          [submission_id], [reviewed_by], [status], [review_comment], [points_awarded]
        ) OUTPUT INSERTED.[id]
        VALUES (@param0, @param1, @param2, @param3, @param4)
      `;
    } else {
      reviewQuery = `
        INSERT INTO submission_reviews (
          submission_id, reviewed_by, status, review_comment, points_awarded,
          reviewed_at
        ) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `;
    }

    const [reviewResult] = await sequelize.query(reviewQuery, {
      replacements: createParams([id, reviewedBy, status, reviewComment, pointsAwarded])
    });

    let reviewId;
    if (isMSSQL) {
      reviewId = reviewResult[0].id;
    } else {
      // For SQLite, get the last inserted ID
      const [lastIdResult] = await sequelize.query('SELECT last_insert_rowid() as id');
      reviewId = lastIdResult[0].id;
    }

    // Update submission status
    await sequelize.query(
      isMSSQL 
        ? `UPDATE [CH].[Submissions] SET [status] = @param0, [updated_at] = SYSUTCDATETIME() WHERE [id] = @param1`
        : `UPDATE submissions SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      { replacements: createParams([status, id]) }
    );

    // Update challenge acceptance status
    await sequelize.query(
      isMSSQL 
        ? `UPDATE [CH].[ChallengeAcceptances] SET [status] = @param0, [updated_at] = SYSUTCDATETIME() WHERE [challenge_id] = (SELECT [challenge_id] FROM [CH].[Submissions] WHERE [id] = @param1) AND [username] = (SELECT [username] FROM [CH].[Submissions] WHERE [id] = @param1)`
        : `UPDATE challenge_acceptances SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE challenge_id = (SELECT challenge_id FROM submissions WHERE id = ?) AND username = (SELECT username FROM submissions WHERE id = ?)`,
      { replacements: createParams([status, id, id]) }
    );

    // Award points to user if approved
    if (status === 'Approved' && pointsAwarded > 0) {
      await sequelize.query(
        isMSSQL 
          ? `UPDATE [CH].[Users] SET [points] = [points] + @param0, [updated_at] = SYSUTCDATETIME() WHERE [username] = (SELECT [username] FROM [CH].[Submissions] WHERE [id] = @param1)`
          : `UPDATE users SET points = points + ?, updated_at = CURRENT_TIMESTAMP WHERE username = (SELECT username FROM submissions WHERE id = ?)`,
        { replacements: createParams([pointsAwarded, id]) }
      );
    }

    const [review] = await sequelize.query(
      isMSSQL 
        ? `SELECT * FROM [CH].[SubmissionReviews] WHERE [id] = @param0`
        : `SELECT * FROM submission_reviews WHERE id = ?`,
      { replacements: createParams([reviewId]) }
    );

    res.json(review[0]);
  } catch (error) {
    console.error('Error reviewing submission:', error);
    res.status(500).json({ error: 'Failed to review submission', details: error.message });
  }
});

// Get audit log for challenge
router.get('/audit/:challengeId', async (req, res) => {
  try {
    const { challengeId } = req.params;
    const isMSSQL = sequelize.getDialect() === 'mssql';
    
    let query;
    if (isMSSQL) {
      query = `
        SELECT 
          'Acceptance' as action_type,
          ca.username,
          ca.status,
          ca.accepted_at as timestamp,
          u.display_name,
          c.title as challenge_title
        FROM [CH].[ChallengeAcceptances] ca
        JOIN [CH].[Challenges] c ON ca.[challenge_id] = c.[id]
        LEFT JOIN [CH].[Users] u ON ca.[username] = u.[username]
        WHERE ca.[challenge_id] = @param0
        
        UNION ALL
        
        SELECT 
          'Submission' as action_type,
          s.username,
          s.status,
          s.submitted_at as timestamp,
          u.display_name,
          c.title as challenge_title
        FROM [CH].[Submissions] s
        JOIN [CH].[Challenges] c ON s.[challenge_id] = c.[id]
        LEFT JOIN [CH].[Users] u ON s.[username] = u.[username]
        WHERE s.[challenge_id] = @param0
        
        UNION ALL
        
        SELECT 
          'Review' as action_type,
          s.username,
          sr.status,
          sr.reviewed_at as timestamp,
          u.display_name,
          c.title as challenge_title
        FROM [CH].[SubmissionReviews] sr
        JOIN [CH].[Submissions] s ON sr.[submission_id] = s.[id]
        JOIN [CH].[Challenges] c ON s.[challenge_id] = c.[id]
        LEFT JOIN [CH].[Users] u ON s.[username] = u.[username]
        WHERE s.[challenge_id] = @param0
        
        ORDER BY timestamp DESC
      `;
    } else {
      query = `
        SELECT 
          'Acceptance' as action_type,
          ca.username,
          ca.status,
          ca.accepted_at as timestamp,
          c.title as challenge_title
        FROM challenge_acceptances ca
        JOIN challenges c ON ca.challenge_id = c.id
        WHERE ca.challenge_id = ?
        
        UNION ALL
        
        SELECT 
          'Submission' as action_type,
          s.username,
          s.status,
          s.submitted_at as timestamp,
          c.title as challenge_title
        FROM submissions s
        JOIN challenges c ON s.challenge_id = c.id
        WHERE s.challenge_id = ?
        
        UNION ALL
        
        SELECT 
          'Review' as action_type,
          s.username,
          sr.status,
          sr.reviewed_at as timestamp,
          c.title as challenge_title
        FROM submission_reviews sr
        JOIN submissions s ON sr.submission_id = s.id
        JOIN challenges c ON s.challenge_id = c.id
        WHERE s.challenge_id = ?
        
        ORDER BY timestamp DESC
      `;
    }

    const [results] = await sequelize.query(query, {
      replacements: createParams([challengeId, challengeId, challengeId])
    });

    res.json(results);
  } catch (error) {
    console.error('Error fetching audit log:', error);
    res.status(500).json({ error: 'Failed to fetch audit log', details: error.message });
  }
});

export default router;
