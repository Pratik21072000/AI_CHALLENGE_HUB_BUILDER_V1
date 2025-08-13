import express from 'express';
import { sequelize } from '../config/database.js';
import { Challenge, ChallengeAcceptance } from '../models/index.js';

const router = express.Router();

// Get all challenges
router.get('/', async (req, res) => {
  try {
    const [results] = await sequelize.query(`
      SELECT 
        c.*,
        COUNT(ca.id) as acceptanceCount,
        COUNT(s.id) as submissionCount
      FROM challenges c
      LEFT JOIN challenge_acceptances ca ON c.id = ca.challenge_id
      LEFT JOIN submissions s ON c.id = s.challenge_id
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `);

    res.json(results);
  } catch (error) {
    console.error('Error fetching challenges:', error);
    res.status(500).json({ error: 'Failed to fetch challenges' });
  }
});

// Get challenge by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [results] = await sequelize.query(`
      SELECT 
        c.*,
        COUNT(ca.id) as acceptanceCount,
        COUNT(s.id) as submissionCount
      FROM challenges c
      LEFT JOIN challenge_acceptances ca ON c.id = ca.challenge_id
      LEFT JOIN submissions s ON c.id = s.challenge_id
      WHERE c.id = ?
      GROUP BY c.id
    `, {
      replacements: [id]
    });

    if (results.length === 0) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    res.json(results[0]);
  } catch (error) {
    console.error('Error fetching challenge:', error);
    res.status(500).json({ error: 'Failed to fetch challenge' });
  }
});

// Create new challenge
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

    const [result] = await sequelize.query(`
      INSERT INTO challenges (
        title, description, full_description, expected_outcome, 
        tags, points, penalty_points, deadline, attachments, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, {
      replacements: [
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
      ]
    });

    const [newChallenge] = await sequelize.query(`
      SELECT * FROM challenges WHERE id = ?
    `, {
      replacements: [result.insertId]
    });

    res.status(201).json(newChallenge[0]);
  } catch (error) {
    console.error('Error creating challenge:', error);
    res.status(500).json({ error: 'Failed to create challenge' });
  }
});

// Accept challenge
router.post('/accept', async (req, res) => {
  try {
    const { challengeId, username, committedDate } = req.body;

    // Check if user already accepted this challenge
    const [existingAcceptance] = await sequelize.query(`
      SELECT * FROM challenge_acceptances 
      WHERE challenge_id = ? AND username = ?
    `, {
      replacements: [challengeId, username]
    });

    if (existingAcceptance.length > 0) {
      return res.status(400).json({ error: 'User already accepted this challenge' });
    }

    // Create acceptance
    await sequelize.query(`
      INSERT INTO challenge_acceptances (
        username, challenge_id, status, committed_date, accepted_at
      ) VALUES (?, ?, 'Accepted', ?, NOW())
    `, {
      replacements: [username, challengeId, committedDate]
    });

    // Update challenge status
    await sequelize.query(`
      UPDATE challenges 
      SET status = 'Accepted', accepted_by = ?
      WHERE id = ?
    `, {
      replacements: [JSON.stringify([username]), challengeId]
    });

    res.json({ message: 'Challenge accepted successfully' });
  } catch (error) {
    console.error('Error accepting challenge:', error);
    res.status(500).json({ error: 'Failed to accept challenge' });
  }
});

// Get user acceptances
router.get('/acceptances/:username', async (req, res) => {
  try {
    const { username } = req.params;

    const [results] = await sequelize.query(`
      SELECT 
        ca.*,
        c.title,
        c.description,
        c.points,
        c.deadline
      FROM challenge_acceptances ca
      JOIN challenges c ON ca.challenge_id = c.id
      WHERE ca.username = ?
      ORDER BY ca.accepted_at DESC
    `, {
      replacements: [username]
    });

    res.json(results);
  } catch (error) {
    console.error('Error fetching user acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch acceptances' });
  }
});

// Get challenge acceptances
router.get('/:id/acceptances', async (req, res) => {
  try {
    const { id } = req.params;

    const [results] = await sequelize.query(`
      SELECT 
        ca.*,
        u.name,
        u.department
      FROM challenge_acceptances ca
      LEFT JOIN users u ON ca.username = u.username
      WHERE ca.challenge_id = ?
      ORDER BY ca.accepted_at DESC
    `, {
      replacements: [id]
    });

    res.json(results);
  } catch (error) {
    console.error('Error fetching challenge acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch acceptances' });
  }
});

// Withdraw challenge acceptance
router.delete('/accept/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { username } = req.body;

    // Update acceptance status
    await sequelize.query(`
      UPDATE challenge_acceptances 
      SET status = 'Withdrawn'
      WHERE id = ? AND username = ?
    `, {
      replacements: [id, username]
    });

    // Update challenge status if no active acceptances
    const [activeAcceptances] = await sequelize.query(`
      SELECT COUNT(*) as count FROM challenge_acceptances 
      WHERE challenge_id = (SELECT challenge_id FROM challenge_acceptances WHERE id = ?)
      AND status != 'Withdrawn'
    `, {
      replacements: [id]
    });

    if (activeAcceptances[0].count === 0) {
      await sequelize.query(`
        UPDATE challenges 
        SET status = 'Open', accepted_by = NULL
        WHERE id = (SELECT challenge_id FROM challenge_acceptances WHERE id = ?)
      `, {
        replacements: [id]
      });
    }

    res.json({ message: 'Challenge withdrawn successfully' });
  } catch (error) {
    console.error('Error withdrawing challenge:', error);
    res.status(500).json({ error: 'Failed to withdraw challenge' });
  }
});

// Get challenge acceptance status
router.get('/:id/acceptance-status', async (req, res) => {
  try {
    const { id } = req.params;
    const { username } = req.query;

    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    const [results] = await sequelize.query(`
      SELECT * FROM challenge_acceptances 
      WHERE challenge_id = ? AND username = ?
    `, {
      replacements: [id, username]
    });

    res.json(results[0] || null);
  } catch (error) {
    console.error('Error fetching acceptance status:', error);
    res.status(500).json({ error: 'Failed to fetch acceptance status' });
  }
});

// Get all challenge acceptances (for dashboard)
router.get('/acceptances', async (req, res) => {
  try {
    const [results] = await sequelize.query(`
      SELECT 
        ca.*,
        c.title,
        c.description,
        c.points,
        c.deadline,
        u.name,
        u.department
      FROM challenge_acceptances ca
      JOIN challenges c ON ca.challenge_id = c.id
      LEFT JOIN users u ON ca.username = u.username
      ORDER BY ca.accepted_at DESC
    `);

    res.json(results);
  } catch (error) {
    console.error('Error fetching all acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch acceptances' });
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
      attachments,
      status
    } = req.body;

    await sequelize.query(`
      UPDATE challenges 
      SET title = ?, description = ?, full_description = ?, expected_outcome = ?,
          tags = ?, points = ?, penalty_points = ?, deadline = ?, attachments = ?, status = ?
      WHERE id = ?
    `, {
      replacements: [
        title,
        description,
        fullDescription,
        expectedOutcome,
        JSON.stringify(tags),
        points,
        penaltyPoints,
        deadline,
        JSON.stringify(attachments || []),
        status,
        id
      ]
    });

    const [updatedChallenge] = await sequelize.query(`
      SELECT * FROM challenges WHERE id = ?
    `, {
      replacements: [id]
    });

    res.json(updatedChallenge[0]);
  } catch (error) {
    console.error('Error updating challenge:', error);
    res.status(500).json({ error: 'Failed to update challenge' });
  }
});

// Delete challenge
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Delete related records first
    await sequelize.query(`
      DELETE FROM challenge_acceptances WHERE challenge_id = ?
    `, {
      replacements: [id]
    });

    await sequelize.query(`
      DELETE FROM submissions WHERE challenge_id = ?
    `, {
      replacements: [id]
    });

    // Delete the challenge
    await sequelize.query(`
      DELETE FROM challenges WHERE id = ?
    `, {
      replacements: [id]
    });

    res.json({ message: 'Challenge deleted successfully' });
  } catch (error) {
    console.error('Error deleting challenge:', error);
    res.status(500).json({ error: 'Failed to delete challenge' });
  }
});

export default router;
