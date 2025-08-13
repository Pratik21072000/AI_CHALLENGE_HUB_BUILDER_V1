import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Challenge = sequelize.define('Challenge', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  fullDescription: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  expectedOutcome: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  tags: {
    type: DataTypes.TEXT, // Store as JSON string
    allowNull: false,
    get() {
      const rawValue = this.getDataValue('tags');
      return rawValue ? JSON.parse(rawValue) : [];
    },
    set(value) {
      this.setDataValue('tags', JSON.stringify(value));
    },
  },
  status: {
    type: DataTypes.ENUM('Open', 'Accepted', 'Submitted', 'Approved', 'Rejected', 'Needs Rework', 'Withdrawn', 'Pending Approval', 'Draft'),
    defaultValue: 'Open',
  },
  points: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  penaltyPoints: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  deadline: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  attachments: {
    type: DataTypes.TEXT, // Store as JSON string
    get() {
      const rawValue = this.getDataValue('attachments');
      return rawValue ? JSON.parse(rawValue) : [];
    },
    set(value) {
      this.setDataValue('attachments', JSON.stringify(value));
    },
  },
  createdBy: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  acceptedBy: {
    type: DataTypes.TEXT, // Store as JSON string
    get() {
      const rawValue = this.getDataValue('acceptedBy');
      return rawValue ? JSON.parse(rawValue) : null;
    },
    set(value) {
      this.setDataValue('acceptedBy', JSON.stringify(value));
    },
  },
  committedDate: {
    type: DataTypes.DATE,
  },
  submittedAt: {
    type: DataTypes.DATE,
  },
  reviewedAt: {
    type: DataTypes.DATE,
  },
  reviewedBy: {
    type: DataTypes.STRING,
  },
  reviewComment: {
    type: DataTypes.TEXT,
  },
  withdrawnAt: {
    type: DataTypes.DATE,
  },
  withdrawnBy: {
    type: DataTypes.STRING,
  },
  awardedPoints: {
    type: DataTypes.INTEGER,
  },
  submissionDetails: {
    type: DataTypes.TEXT, // Store as JSON string
    get() {
      const rawValue = this.getDataValue('submissionDetails');
      return rawValue ? JSON.parse(rawValue) : null;
    },
    set(value) {
      this.setDataValue('submissionDetails', JSON.stringify(value));
    },
  },
}, {
  tableName: 'challenges',
  timestamps: true,
});

export default Challenge;
