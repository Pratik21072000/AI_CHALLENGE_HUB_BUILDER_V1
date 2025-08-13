import express from 'express';
import { sequelize } from '../config/database.js';

const router = express.Router();

// Get all submissions
router.get('/', async (req, res) => {
  try {
    const [results] = await sequelize.query(`
      SELECT 
        s.*,
        c.title as challengeTitle,
        c.points as challengePoints
      FROM submissions s
      JOIN challenges c ON s.challenge_id = c.id
      ORDER BY s.submitted_at DESC
    `);

    res.json(results);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

// Get submission by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [results] = await sequelize.query(`
      SELECT 
        s.*,
        c.title as challengeTitle,
        c.points as challengePoints,
        c.description as challengeDescription
      FROM submissions s
      JOIN challenges c ON s.challenge_id = c.id
      WHERE s.id = ?
    `, {
      replacements: [id]
    });

    if (results.length === 0) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    res.json(results[0]);
  } catch (error) {
    console.error('Error fetching submission:', error);
    res.status(500).json({ error: 'Failed to fetch submission' });
  }
});

// Submit solution
router.post('/', async (req, res) => {
  try {
    const {
      username,
      challengeId,
      fileUrl,
      fileName,
      fileSize,
      shortDescription,
      technologies,
      sourceCodeUrl,
      hostedAppUrl,
      supportingDocs,
      videoFile
    } = req.body;

    // Check if user has accepted this challenge
    const [acceptance] = await sequelize.query(`
      SELECT * FROM challenge_acceptances 
      WHERE challenge_id = ? AND username = ? AND status = 'Accepted'
    `, {
      replacements: [challengeId, username]
    });

    if (acceptance.length === 0) {
      return res.status(400).json({ error: 'You must accept the challenge before submitting' });
    }

    // Check if already submitted
    const [existingSubmission] = await sequelize.query(`
      SELECT * FROM submissions 
      WHERE challenge_id = ? AND username = ?
    `, {
      replacements: [challengeId, username]
    });

    if (existingSubmission.length > 0) {
      return res.status(400).json({ error: 'You have already submitted for this challenge' });
    }

    // Create submission
    const [result] = await sequelize.query(`
      INSERT INTO submissions (
        username, challenge_id, submitted, submitted_at, file_url, file_name, 
        file_size, short_description, technologies, source_code_url, 
        hosted_app_url, supporting_docs, video_file, status
      ) VALUES (?, ?, true, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted')
    `, {
      replacements: [
        username,
        challengeId,
        fileUrl,
        fileName,
        fileSize,
        shortDescription,
        technologies,
        sourceCodeUrl,
        hostedAppUrl,
        JSON.stringify(supportingDocs || []),
        JSON.stringify(videoFile || null)
      ]
    });

    // Update acceptance status
    await sequelize.query(`
      UPDATE challenge_acceptances 
      SET status = 'Submitted'
      WHERE challenge_id = ? AND username = ?
    `, {
      replacements: [challengeId, username]
    });

    // Update challenge status
    await sequelize.query(`
      UPDATE challenges 
      SET status = 'Submitted'
      WHERE id = ?
    `, {
      replacements: [challengeId]
    });

    const [newSubmission] = await sequelize.query(`
      SELECT * FROM submissions WHERE id = ?
    `, {
      replacements: [result.insertId]
    });

    res.status(201).json(newSubmission[0]);
  } catch (error) {
    console.error('Error submitting solution:', error);
    res.status(500).json({ error: 'Failed to submit solution' });
  }
});

// Get user submissions
router.get('/user/:username', async (req, res) => {
  try {
    const { username } = req.params;

    const [results] = await sequelize.query(`
      SELECT 
        s.*,
        c.title as challengeTitle,
        c.points as challengePoints
      FROM submissions s
      JOIN challenges c ON s.challenge_id = c.id
      WHERE s.username = ?
      ORDER BY s.submitted_at DESC
    `, {
      replacements: [username]
    });

    res.json(results);
  } catch (error) {
    console.error('Error fetching user submissions:', error);
    res.status(500).json({ error: 'Failed to fetch user submissions' });
  }
});

// Get challenge submissions
router.get('/challenge/:challengeId', async (req, res) => {
  try {
    const { challengeId } = req.params;

    const [results] = await sequelize.query(`
      SELECT 
        s.*,
        u.name as userName,
        u.department as userDepartment
      FROM submissions s
      LEFT JOIN users u ON s.username = u.username
      WHERE s.challenge_id = ?
      ORDER BY s.submitted_at DESC
    `, {
      replacements: [challengeId]
    });

    res.json(results);
  } catch (error) {
    console.error('Error fetching challenge submissions:', error);
    res.status(500).json({ error: 'Failed to fetch challenge submissions' });
  }
});

// Review submission
router.patch('/:id/review', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewedBy, reviewComment, pointsAwarded } = req.body;

    // Update submission status
    await sequelize.query(`
      UPDATE submissions 
      SET status = ?, reviewed_at = NOW()
      WHERE id = ?
    `, {
      replacements: [status, id]
    });

    // Get submission details
    const [submission] = await sequelize.query(`
      SELECT * FROM submissions WHERE id = ?
    `, {
      replacements: [id]
    });

    if (submission.length === 0) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    const sub = submission[0];

    // Update acceptance status
    await sequelize.query(`
      UPDATE challenge_acceptances 
      SET status = ?
      WHERE challenge_id = ? AND username = ?
    `, {
      replacements: [status, sub.challenge_id, sub.username]
    });

    // Update challenge status
    await sequelize.query(`
      UPDATE challenges 
      SET status = ?, reviewed_at = NOW(), reviewed_by = ?, review_comment = ?, awarded_points = ?
      WHERE id = ?
    `, {
      replacements: [status, reviewedBy, reviewComment, pointsAwarded, sub.challenge_id]
    });

    // Update user points if approved
    if (status === 'Approved' && pointsAwarded) {
      await sequelize.query(`
        UPDATE users 
        SET total_points = total_points + ?
        WHERE username = ?
      `, {
        replacements: [pointsAwarded, sub.username]
      });
    }

    res.json({ message: 'Submission reviewed successfully' });
  } catch (error) {
    console.error('Error reviewing submission:', error);
    res.status(500).json({ error: 'Failed to review submission' });
  }
});

// Get all reviews
router.get('/reviews', async (req, res) => {
  try {
    const [results] = await sequelize.query(`
      SELECT 
        s.id as submissionId,
        s.challenge_id as challengeId,
        s.username,
        s.status,
        s.submitted_at as submissionDate,
        c.title as challengeTitle,
        c.points as challengePoints,
        ca.committed_date as commitmentDate,
        u.name as userName
      FROM submissions s
      JOIN challenges c ON s.challenge_id = c.id
      LEFT JOIN challenge_acceptances ca ON s.challenge_id = ca.challenge_id AND s.username = ca.username
      LEFT JOIN users u ON s.username = u.username
      WHERE s.status IN ('Submitted', 'Under Review')
      ORDER BY s.submitted_at DESC
    `);

    res.json(results);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Get audit log
router.get('/audit/:challengeId', async (req, res) => {
  try {
    const { challengeId } = req.params;

    const [results] = await sequelize.query(`
      SELECT 
        'submission' as type,
        s.id as id,
        s.username as targetUsername,
        s.status as action,
        s.submitted_at as timestamp,
        s.short_description as description
      FROM submissions s
      WHERE s.challenge_id = ?
      
      UNION ALL
      
      SELECT 
        'acceptance' as type,
        ca.id as id,
        ca.username as targetUsername,
        ca.status as action,
        ca.accepted_at as timestamp,
        'Challenge accepted' as description
      FROM challenge_acceptances ca
      WHERE ca.challenge_id = ?
      
      ORDER BY timestamp DESC
    `, {
      replacements: [challengeId, challengeId]
    });

    res.json(results);
  } catch (error) {
    console.error('Error fetching audit log:', error);
    res.status(500).json({ error: 'Failed to fetch audit log' });
  }
});

export default router;
