import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Submission = sequelize.define('Submission', {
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
  submitted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  submittedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  fileUrl: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  fileName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  fileSize: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  shortDescription: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  technologies: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  sourceCodeUrl: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  hostedAppUrl: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  supportingDocs: {
    type: DataTypes.TEXT, // Store as JSON string
    get() {
      const rawValue = this.getDataValue('supportingDocs');
      return rawValue ? JSON.parse(rawValue) : [];
    },
    set(value) {
      this.setDataValue('supportingDocs', JSON.stringify(value));
    },
  },
  videoFile: {
    type: DataTypes.TEXT, // Store as JSON string
    get() {
      const rawValue = this.getDataValue('videoFile');
      return rawValue ? JSON.parse(rawValue) : null;
    },
    set(value) {
      this.setDataValue('videoFile', JSON.stringify(value));
    },
  },
  status: {
    type: DataTypes.ENUM('Submitted', 'Under Review', 'Approved', 'Rejected', 'Needs Rework'),
    defaultValue: 'Submitted',
  },
  retentionUntil: {
    type: DataTypes.DATE,
  },
}, {
  tableName: 'submissions',
  timestamps: true,
});

export default Submission;
