import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  FileText,
  Clock,
  CheckCircle,
  Eye,
  ChevronRight,
  ChevronLeft,
  RefreshCw
} from 'lucide-react';
import Layout from '@/components/Layout.jsx';
import { useChallenges } from '@/contexts/ChallengesContext.jsx';
import { useSubmission } from '@/contexts/SubmissionContext.jsx';
import { useChallengeAcceptance } from '@/contexts/ChallengeAcceptanceContext.jsx';
import { useSubmissionReview } from '@/contexts/SubmissionReviewContext.jsx';
import { useAuth } from '@/contexts/AuthContext.jsx';
import SubmissionCard from '@/components/SubmissionCard.jsx';
import SubmitSolutionDialog from '@/components/SubmitSolutionDialog.jsx';
import SubmissionOnlyDetailsDialog from '@/components/SubmissionOnlyDetailsDialog.jsx';
import { toast } from '@/hooks/use-toast.js';

export default function MySubmissions() {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);
  const [selectedChallengeId, setSelectedChallengeId] = useState('');
  const [isSubmittingSolution, setIsSubmittingSolution] = useState(false);
  const [isSubmissionDetailsOpen, setIsSubmissionDetailsOpen] = useState(false);
  const [selectedSubmissionChallenge, setSelectedSubmissionChallenge] = useState('');
  const [selectedSubmissionUsername, setSelectedSubmissionUsername] = useState('');
  
  const { challenges } = useChallenges();
  const { submissions, getUserSubmission, submitSolution } = useSubmission();
  const { getChallengeAcceptances, getUserAcceptances, getAllUserAcceptances, refreshAcceptances, withdrawChallenge, updateAcceptanceStatus } = useChallengeAcceptance();
  const { reviews, getSubmissionReview } = useSubmissionReview();
  const { user } = useAuth();

  const currentUsername = user?.username || 'employee01';

  // Refresh acceptances when component mounts or user changes
  useEffect(() => {
    console.log('🛡️ Auto-cleanup disabled to preserve completed challenges');
    refreshAcceptances();
  }, [currentUsername, refreshAcceptances]);

  // Auto-refresh data every 30 seconds to ensure real-time sync
  useEffect(() => {
    const interval = setInterval(() => {
      refreshAcceptances();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [refreshAcceptances]);

  // Refresh data when page becomes visible (user switches back to tab)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refreshAcceptances();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [refreshAcceptances]);

  // Helper function to get display names
  const getUserDisplayName = (username) => {
    const nameMap = {
      'employee01': 'John Doe',
      'employee02': 'Lisa Thompson',
      'employee03': 'Mike Chen',
      'manager01': 'Sarah Wilson'
    };
    return nameMap[username] || username;
  };

  // Get only challenges accepted by the current user
  const getUserAcceptedChallenges = () => {
    // Get ALL acceptances for current user (including completed ones), but exclude withdrawn challenges
    const userAcceptances = getAllUserAcceptances(currentUsername).filter(acceptance =>
      acceptance.status !== 'Withdrawn'
    );

    const submissionData = userAcceptances.map(acceptance => {
      const challenge = challenges.find(c => c.id === acceptance.challengeId);
      const submission = getUserSubmission(acceptance.username, acceptance.challengeId);
      const review = getSubmissionReview(submission?.id);

      // Determine status based on acceptance status (which gets updated by reviews)
      let status = 'Accepted';
      let submittedDate;

      if (submission) {
        submittedDate = submission.submittedAt;
        if (review) {
          switch (review.status) {
            case 'Approved':
              status = 'Approved';
              break;
            case 'Rejected':
              status = 'Denied';
              break;
            case 'Needs Rework':
              status = 'Rework';
              break;
            default:
              status = 'In Review';
          }
        } else {
          status = 'In Review';
        }
      }

      return {
        id: acceptance.id,
        challengeId: acceptance.challengeId,
        challengeTitle: challenge?.title || 'Unknown Challenge',
        challengeDescription: challenge?.description || '',
        challengePoints: challenge?.points || 0,
        status,
        submittedDate,
        acceptedDate: acceptance.acceptedAt,
        committedDate: acceptance.committedDate,
        submission,
        review,
        challenge
      };
    });

    return submissionData.sort((a, b) => new Date(b.acceptedDate) - new Date(a.acceptedDate));
  };

  const userAcceptedChallenges = getUserAcceptedChallenges();

  // Pagination
  const totalPages = Math.ceil(userAcceptedChallenges.length / itemsPerPage);
  const paginatedChallenges = userAcceptedChallenges.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSubmitSolution = async (formData) => {
    if (!selectedChallengeId || !user?.username) return;

    setIsSubmittingSolution(true);
    try {
      const success = await submitSolution(selectedChallengeId, formData);
      
      if (success) {
        toast({
          title: "Solution Submitted",
          description: "Your solution has been submitted successfully.",
        });
        setIsSubmitDialogOpen(false);
        refreshAcceptances();
      }
    } catch (error) {
      console.error('Error submitting solution:', error);
      toast({
        title: "Error Submitting Solution",
        description: "Failed to submit your solution. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingSolution(false);
    }
  };

  const handleWithdrawChallenge = async (challengeId) => {
    try {
      const success = await withdrawChallenge(challengeId);
      
      if (success) {
        toast({
          title: "Challenge Withdrawn",
          description: "You have successfully withdrawn from this challenge.",
        });
        refreshAcceptances();
      }
    } catch (error) {
      console.error('Error withdrawing challenge:', error);
      toast({
        title: "Error Withdrawing Challenge",
        description: "Failed to withdraw from the challenge. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleViewSubmission = (challengeId, username) => {
    setSelectedSubmissionChallenge(challengeId);
    setSelectedSubmissionUsername(username);
    setIsSubmissionDetailsOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Accepted':
        return 'bg-blue-100 text-blue-800';
      case 'In Review':
        return 'bg-yellow-100 text-yellow-800';
      case 'Approved':
        return 'bg-green-100 text-green-800';
      case 'Denied':
        return 'bg-red-100 text-red-800';
      case 'Rework':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Accepted':
        return <Clock className="w-4 h-4" />;
      case 'In Review':
        return <Eye className="w-4 h-4" />;
      case 'Approved':
        return <CheckCircle className="w-4 h-4" />;
      case 'Denied':
        return <FileText className="w-4 h-4" />;
      case 'Rework':
        return <RefreshCw className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Submissions</h1>
            <p className="text-gray-600 mt-1">
              Track your accepted challenges and submissions
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              onClick={refreshAcceptances}
              className="flex items-center space-x-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {/* Content */}
        {userAcceptedChallenges.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No Accepted Challenges
                </h3>
                <p className="text-gray-600 mb-4">
                  You haven't accepted any challenges yet. Browse available challenges to get started.
                </p>
                <Button onClick={() => window.location.href = '/'}>
                  Browse Challenges
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Submissions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              {paginatedChallenges.map((challengeData) => (
                <SubmissionCard
                  key={challengeData.id}
                  submission={challengeData}
                  onViewDetails={() => handleViewSubmission(challengeData.challengeId, currentUsername)}
                  onWithdraw={() => handleWithdrawChallenge(challengeData.challengeId)}
                  onSubmit={() => {
                    setSelectedChallengeId(challengeData.challengeId);
                    setIsSubmitDialogOpen(true);
                  }}
                  showActions={true}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to{' '}
                  {Math.min(currentPage * itemsPerPage, userAcceptedChallenges.length)} of{' '}
                  {userAcceptedChallenges.length} submissions
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </Button>
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(page)}
                        className="w-8 h-8 p-0"
                      >
                        {page}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Summary Stats */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Accepted</p>
                  <p className="text-2xl font-bold text-gray-900">{userAcceptedChallenges.length}</p>
                </div>
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <FileText className="w-4 h-4 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">In Progress</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {userAcceptedChallenges.filter(c => c.status === 'Accepted').length}
                  </p>
                </div>
                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                  <Clock className="w-4 h-4 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Approved</p>
                  <p className="text-2xl font-bold text-green-600">
                    {userAcceptedChallenges.filter(c => c.status === 'Approved').length}
                  </p>
                </div>
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Points</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {userAcceptedChallenges
                      .filter(c => c.status === 'Approved')
                      .reduce((total, c) => total + (c.challengePoints || 0), 0)}
                  </p>
                </div>
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Dialogs */}
        <SubmitSolutionDialog
          isOpen={isSubmitDialogOpen}
          onClose={() => setIsSubmitDialogOpen(false)}
          onSubmit={handleSubmitSolution}
          challenge={challenges.find(c => c.id === selectedChallengeId)}
          isLoading={isSubmittingSolution}
        />

        <SubmissionOnlyDetailsDialog
          isOpen={isSubmissionDetailsOpen}
          onClose={() => setIsSubmissionDetailsOpen(false)}
          challengeId={selectedSubmissionChallenge}
          username={selectedSubmissionUsername}
        />
      </div>
    </Layout>
  );
}
