import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trophy, Crown, Medal, Star, Info, Users, Award, CheckCircle, X, RotateCcw, TrendingUp, RefreshCw } from 'lucide-react';
import Layout from '@/components/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { useChallengeAcceptance } from '@/contexts/ChallengeAcceptanceContext';
import { useSubmission } from '@/contexts/SubmissionContext';
import { useSubmissionReview } from '@/contexts/SubmissionReviewContext';
import { useChallenges } from '@/contexts/ChallengesContext';
// import { onLeaderboardRefresh } from '@/utils/leaderboardRefresh';
import { localStorageLeaderboard } from '@/services/localStorageLeaderboard.js';
import { Badge } from '@/components/ui/badge';

export default function NewLeaderboard() {
  const { user } = useAuth();
  const { acceptances } = useChallengeAcceptance();
  const { submissions, getUserSubmission } = useSubmission();
  const { reviews, getSubmissionReview } = useSubmissionReview();
  const { getChallenge } = useChallenges();
  const [timeFilter, setTimeFilter] = useState('all-time');
  const [refreshKey, setRefreshKey] = useState(0);
  const [localStorageLeaderboardData, setLocalStorageLeaderboardData] = useState([]);
  const [leaderboardStats, setLeaderboardStats] = useState({ totalUsers: 0, totalSubmissions: 0, totalPoints: 0 });
  const [useLocalStorageLeaderboard, setUseLocalStorageLeaderboard] = useState(true);

  // Auto-refresh on data changes (with debouncing to prevent infinite loops)
  useEffect(() => {
    const timeout = setTimeout(() => {
      setRefreshKey(prev => prev + 1);
    }, 100); // Debounce to prevent rapid updates

    return () => clearTimeout(timeout);
  }, [acceptances.length, submissions.length, reviews.length]);

  // Load localStorage leaderboard data
  const loadLocalStorageLeaderboard = () => {
    try {
      let leaderboardData = localStorageLeaderboard.generateLeaderboard();
      const stats = localStorageLeaderboard.getLeaderboardStats();

      // If no localStorage data exists, try to import from context data
      if (leaderboardData.length === 0 && stats.totalSubmissions === 0) {
        console.log('🔄 No localStorage leaderboard data found, attempting import from context...');
        const importResult = localStorageLeaderboard.importFromContexts();

        if (importResult.imported > 0) {
          console.log(`✅ Imported ${importResult.imported} submissions from context data`);
          leaderboardData = localStorageLeaderboard.generateLeaderboard();
        } else {
          // Force creation of sample data if import fails
          console.log('⚠️ No data to import, creating sample data for demonstration');
          try {
            // Create sample submission data based on current context data if available
            const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
            const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

            if (acceptances.length > 0 || reviews.length > 0) {
              acceptances.forEach((acc) => {
                const review = reviews.find((rev) =>
                  rev.challengeId === acc.challengeId && rev.username === acc.username
                );

                if (review && review.status !== 'Pending Review') {
                  let status = 'Approved';
                  let reworkPenalty;

                  switch (review.status) {
                    case 'Approved':
                      status = 'Approved';
                      break;
                    case 'Rework':
                      status = 'Rework';
                      reworkPenalty = review.reworkPenalty || 75;
                      break;
                    case 'Rejected':
                      status = 'Denied';
                      break;
                  }

                  localStorageLeaderboard.addSubmission({
                    username: acc.username,
                    challengeId: acc.challengeId,
                    challengeTitle: acc.challengeTitle || `Challenge ${acc.challengeId}`,
                    submittedDate: review.reviewedAt || new Date().toISOString(),
                    committedDate: acc.committedDate || new Date().toISOString(),
                    reviewStatus: status,
                    penaltyPoints: reworkPenalty,
                    pointsAwarded: status === 'Approved' ? 500 : 0,
                    isOnTime: true
                  });
                }
              });
            } else {
              // Create completely sample data
              localStorageLeaderboard.addSubmission({
                username: 'employee01',
                challengeId: 'ch001',
                challengeTitle: 'Sample Challenge 1',
                submittedDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
                committedDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
                reviewStatus: 'Approved',
                pointsAwarded: 500,
                isOnTime: true
              });

              localStorageLeaderboard.addSubmission({
                username: 'employee02',
                challengeId: 'ch002',
                challengeTitle: 'Sample Challenge 2',
                submittedDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
                committedDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
                reviewStatus: 'Approved',
                pointsAwarded: 500,
                isOnTime: true
              });

              localStorageLeaderboard.addSubmission({
                username: 'employee03',
                challengeId: 'ch003',
                challengeTitle: 'Sample Challenge 3',
                submittedDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
                committedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
                reviewStatus: 'Rework',
                penaltyPoints: 75,
                pointsAwarded: 425,
                isOnTime: true
              });
            }

            // Regenerate leaderboard with new data
            leaderboardData = localStorageLeaderboard.generateLeaderboard();
          } catch (error) {
            console.error('Failed to create sample data:', error);
          }
        }
      }

      setLocalStorageLeaderboardData(leaderboardData);
      setLeaderboardStats(localStorageLeaderboard.getLeaderboardStats());
    } catch (error) {
      console.error('Failed to load localStorage leaderboard:', error);
      setLocalStorageLeaderboardData([]);
      setLeaderboardStats({ totalUsers: 0, totalSubmissions: 0, totalPoints: 0 });
    }
  };

  // Load leaderboard data on mount and when refresh key changes
  useEffect(() => {
    if (useLocalStorageLeaderboard) {
      loadLocalStorageLeaderboard();
    }
  }, [refreshKey, useLocalStorageLeaderboard]);

  // Manual refresh function
  const handleRefresh = () => {
    console.log('🔄 Manual leaderboard refresh triggered');
    // onLeaderboardRefresh();
    setRefreshKey(prev => prev + 1);
  };

  // Get user display name
  const getUserDisplayName = (username) => {
    const nameMap = {
      'employee01': 'John Doe',
      'employee02': 'Lisa Thompson',
      'employee03': 'Mike Chen',
      'manager01': 'Sarah Wilson'
    };
    return nameMap[username] || username;
  };

  // Get user initials
  const getUserInitials = (username) => {
    const displayName = getUserDisplayName(username);
    if (!displayName || typeof displayName !== 'string') return '??';
    return displayName.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  // Get user role/department
  const getUserRole = (username) => {
    const roleMap = {
      'employee01': 'Frontend Developer',
      'employee02': 'Backend Developer',
      'employee03': 'Full Stack Developer',
      'manager01': 'Tech Lead'
    };
    return roleMap[username] || 'Employee';
  };

  // Filter leaderboard data based on time filter
  const filteredLeaderboardData = useMemo(() => {
    if (!useLocalStorageLeaderboard) {
      // Use context-based leaderboard (simplified version)
      const userStats = {};
      
      submissions.forEach(submission => {
        const review = getSubmissionReview(submission.id);
        if (review && review.status === 'Approved') {
          if (!userStats[submission.username]) {
            userStats[submission.username] = {
              username: submission.username,
              displayName: getUserDisplayName(submission.username),
              initials: getUserInitials(submission.username),
              totalPoints: 0,
              challengesCompleted: 0,
              departmentRole: getUserRole(submission.username),
              statusBreakdown: { approved: 0, rework: 0, rejected: 0 }
            };
          }
          userStats[submission.username].totalPoints += 500;
          userStats[submission.username].challengesCompleted += 1;
          userStats[submission.username].statusBreakdown.approved += 1;
        }
      });

      return Object.values(userStats)
        .sort((a, b) => b.totalPoints - a.totalPoints)
        .map((user, index) => ({ ...user, rank: index + 1 }));
    }

    // Use localStorage leaderboard data
    return localStorageLeaderboardData
      .filter(entry => {
        if (timeFilter === 'all-time') return true;
        
        const now = new Date();
        const entryDate = new Date(entry.lastSubmissionDate || entry.createdAt);
        
        if (timeFilter === 'monthly') {
          return entryDate.getMonth() === now.getMonth() && 
                 entryDate.getFullYear() === now.getFullYear();
        }
        
        if (timeFilter === 'weekly') {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return entryDate >= weekAgo;
        }
        
        return true;
      })
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .map((entry, index) => ({
        ...entry,
        rank: index + 1,
        displayName: getUserDisplayName(entry.username),
        initials: getUserInitials(entry.username),
        departmentRole: getUserRole(entry.username)
      }));
  }, [localStorageLeaderboardData, timeFilter, useLocalStorageLeaderboard, submissions, getSubmissionReview]);

  // Get rank icon
  const getRankIcon = (rank) => {
    switch (rank) {
      case 1:
        return <Crown className="w-5 h-5 text-yellow-500" />;
      case 2:
        return <Medal className="w-5 h-5 text-gray-400" />;
      case 3:
        return <Medal className="w-5 h-5 text-amber-600" />;
      default:
        return <span className="text-sm font-medium text-gray-500">{rank}</span>;
    }
  };

  // Get rank badge color
  const getRankBadgeColor = (rank) => {
    switch (rank) {
      case 1:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 2:
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 3:
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                <Trophy className="w-8 h-8 text-yellow-500" />
                Leaderboard
              </h1>
              <p className="text-gray-600">
                Track employee performance and challenge completion
              </p>
            </div>
            <Button onClick={handleRefresh} variant="outline" className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Participants</p>
                  <p className="text-2xl font-bold text-gray-900">{leaderboardStats.totalUsers}</p>
                </div>
                <Users className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Submissions</p>
                  <p className="text-2xl font-bold text-gray-900">{leaderboardStats.totalSubmissions}</p>
                </div>
                <Award className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Points Awarded</p>
                  <p className="text-2xl font-bold text-gray-900">{leaderboardStats.totalPoints}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Leaderboard Tabs */}
        <Tabs value={timeFilter} onValueChange={setTimeFilter} className="space-y-6">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="all-time">All Time</TabsTrigger>
              <TabsTrigger value="monthly">This Month</TabsTrigger>
              <TabsTrigger value="weekly">This Week</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value={timeFilter} className="space-y-4">
            {filteredLeaderboardData.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Leaderboard Data
                  </h3>
                  <p className="text-gray-500">
                    No submissions have been completed yet. Leaderboard will populate as employees complete challenges.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredLeaderboardData.map((entry) => (
                  <Card key={entry.username} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gray-100">
                              {getRankIcon(entry.rank)}
                            </div>
                            <Avatar className="h-12 w-12">
                              <AvatarFallback className="bg-blue-500 text-white font-semibold">
                                {entry.initials}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="font-semibold text-gray-900">{entry.displayName}</h3>
                              <p className="text-sm text-gray-500">{entry.departmentRole}</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-6">
                          <div className="text-center">
                            <p className="text-sm font-medium text-gray-600">Points</p>
                            <p className="text-2xl font-bold text-gray-900">{entry.totalPoints}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-medium text-gray-600">Completed</p>
                            <p className="text-2xl font-bold text-gray-900">{entry.challengesCompleted}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={getRankBadgeColor(entry.rank)}>
                              Rank #{entry.rank}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Status Breakdown */}
                      {entry.statusBreakdown && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <CheckCircle className="w-4 h-4 text-green-500" />
                              <span className="text-gray-600">
                                {entry.statusBreakdown.approved} Approved
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <RotateCcw className="w-4 h-4 text-orange-500" />
                              <span className="text-gray-600">
                                {entry.statusBreakdown.rework} Rework
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <X className="w-4 h-4 text-red-500" />
                              <span className="text-gray-600">
                                {entry.statusBreakdown.rejected} Rejected
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Info Section */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="w-5 h-5 text-blue-500" />
              How Points Work
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Point System</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    Approved submission: 500 points
                  </li>
                  <li className="flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-orange-500" />
                    Rework submission: 500 - penalty points
                  </li>
                  <li className="flex items-center gap-2">
                    <X className="w-4 h-4 text-red-500" />
                    Rejected submission: 0 points
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Ranking Criteria</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>• Total points earned</li>
                  <li>• Number of challenges completed</li>
                  <li>• Quality of submissions (approval rate)</li>
                  <li>• Timeliness of submissions</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
