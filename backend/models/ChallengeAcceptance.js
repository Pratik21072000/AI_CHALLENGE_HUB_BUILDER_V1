import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const ChallengeAcceptance = sequelize.define('ChallengeAcceptance', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  username: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  challengeId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('Accepted', 'Submitted', 'Pending Review', 'Under Review', 'Approved', 'Rejected', 'Needs Rework', 'Withdrawn'),
    defaultValue: 'Accepted',
  },
  committedDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  acceptedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'challenge_acceptances',
  timestamps: true,
});

export default ChallengeAcceptance;
