import Challenge from './Challenge.js';
import ChallengeAcceptance from './ChallengeAcceptance.js';
import Submission from './Submission.js';
import User from './User.js';

// Define associations
Challenge.hasMany(ChallengeAcceptance, {
  foreignKey: 'challengeId',
  as: 'acceptances'
});

ChallengeAcceptance.belongsTo(Challenge, {
  foreignKey: 'challengeId',
  as: 'challenge'
});

Challenge.hasMany(Submission, {
  foreignKey: 'challengeId',
  as: 'submissions'
});

Submission.belongsTo(Challenge, {
  foreignKey: 'challengeId',
  as: 'challenge'
});

User.hasMany(ChallengeAcceptance, {
  foreignKey: 'username',
  sourceKey: 'username',
  as: 'acceptances'
});

ChallengeAcceptance.belongsTo(User, {
  foreignKey: 'username',
  targetKey: 'username',
  as: 'user'
});

User.hasMany(Submission, {
  foreignKey: 'username',
  sourceKey: 'username',
  as: 'submissions'
});

Submission.belongsTo(User, {
  foreignKey: 'username',
  targetKey: 'username',
  as: 'user'
});

export {
  Challenge,
  ChallengeAcceptance,
  Submission,
  User
};
