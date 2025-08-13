import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Trophy,
  User,
  FileText,
  ArrowLeft,
  Upload,
  X,
  ThumbsUp,
  Users,
  Eye,
  Star,
  CheckCircle,
  Calendar,
  Code,
  AlertTriangle,
  Send,
  Download,
} from "lucide-react";
import Layout from "@/components/Layout.jsx";
import { useChallenges } from "@/contexts/ChallengesContext";
import { useChallengeAcceptance } from "@/contexts/ChallengeAcceptanceContext";
import { useSubmission } from "@/contexts/SubmissionContext";
import { useSubmissionReview } from "@/contexts/SubmissionReviewContext";
import { useAuth } from "@/contexts/AuthContext";
import { useChallengeStatus } from "@/hooks/useChallengeStatus.js";
import { toast } from "@/hooks/use-toast.js";
import SubmitSolutionDialog from "@/components/SubmitSolutionDialog.jsx";
import ChallengeAcceptanceDialog from "@/components/ChallengeAcceptanceDialog.jsx";
import SubmissionCard from "@/components/SubmissionCard.jsx";
import SubmissionOnlyDetailsDialog from "@/components/SubmissionOnlyDetailsDialog.jsx";

export default function ChallengeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  // Add error handling for context usage
  let challengesContext;
  try {
    challengesContext = useChallenges();
  } catch (error) {
    console.error('Error accessing ChallengesContext:', error);
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading...</h2>
            <p className="text-gray-600">Please wait while we load the challenge details.</p>
          </div>
        </div>
      </Layout>
    );
  }
  
  const { getChallenge, loading: challengesLoading } = challengesContext;
  const { user } = useAuth();
  
  // Show loading state if contexts are not ready
  if (challengesLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading Challenge...</h2>
            <p className="text-gray-600">Please wait while we load the challenge details.</p>
          </div>
        </div>
      </Layout>
    );
  }
  
  const {
    acceptChallenge,
    withdrawChallenge,
    hasUserAcceptedChallenge,
    canUserAcceptChallenge,
    getUserActiveChallenge,
    getChallengeAcceptances,
    acceptances,
    getEffectiveUserStatus,
    updateAcceptanceStatus,
    refreshAcceptances,
  } = useChallengeAcceptance();
  const {
    hasUserSubmitted,
    getUserSubmission,
    getChallengeSubmissions,
    submissions,
    submitSolution,
  } = useSubmission();
  const { reviews } = useSubmissionReview();
  const {
    getChallengeStatus,
    hasActiveChallenge,
    getActiveChallenge,
  } = useChallengeStatus();

  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);
  const [isAcceptDialogOpen, setIsAcceptDialogOpen] = useState(false);
  const [isAcceptingChallenge, setIsAcceptingChallenge] = useState(false);
  const [isSubmittingSolution, setIsSubmittingSolution] = useState(false);
  const [activeTab, setActiveTab] = useState("details");

  const [isSubmissionDetailsOpen, setIsSubmissionDetailsOpen] = useState(false);
  const [selectedSubmissionChallenge, setSelectedSubmissionChallenge] = useState("");
  const [selectedSubmissionUsername, setSelectedSubmissionUsername] = useState("");
  const submissionsTabRef = useRef(null);

  // State for API-based acceptance status
  const [acceptanceStatus, setAcceptanceStatus] = useState({
    accepted: false,
    status: null,
    loading: true,
  });

  const challenge = useMemo(() => {
    if (!id || !getChallenge) return null;
    try {
      return getChallenge(id);
    } catch (error) {
      console.error('Error getting challenge:', error);
      return null;
    }
  }, [id, getChallenge]);

  const challengeAcceptances = useMemo(() => {
    if (!id) return [];
    return getChallengeAcceptances(id);
  }, [id, getChallengeAcceptances]);

  const challengeSubmissions = useMemo(() => {
    if (!id) return [];
    return getChallengeSubmissions(id);
  }, [id, getChallengeSubmissions]);

  const userSubmission = useMemo(() => {
    if (!id || !user?.username) return null;
    return getUserSubmission(user.username, id);
  }, [id, user?.username, getUserSubmission]);

  const userAcceptance = useMemo(() => {
    if (!id || !user?.username) return null;
    return challengeAcceptances.find(acc => acc.username === user.username);
  }, [id, user?.username, challengeAcceptances]);

  const userReview = useMemo(() => {
    if (!userSubmission) return null;
    return reviews.find(review => review.submissionId === userSubmission.id);
  }, [userSubmission, reviews]);

  const isUserAccepted = useMemo(() => {
    if (!id || !user?.username) return false;
    return hasUserAcceptedChallenge(user.username, id);
  }, [id, user?.username, hasUserAcceptedChallenge]);

  const canAccept = useMemo(() => {
    if (!id || !user?.username) return false;
    return canUserAcceptChallenge(user.username, id);
  }, [id, user?.username, canUserAcceptChallenge]);

  const hasSubmitted = useMemo(() => {
    if (!id || !user?.username) return false;
    return hasUserSubmitted(user.username, id);
  }, [id, user?.username, hasUserSubmitted]);

  const effectiveStatus = useMemo(() => {
    if (!id || !user?.username) return null;
    return getEffectiveUserStatus(user.username, id);
  }, [id, user?.username, getEffectiveUserStatus]);

  // Load acceptance status from API
  useEffect(() => {
    const loadAcceptanceStatus = async () => {
      if (!id || !user?.username) {
        setAcceptanceStatus({ accepted: false, status: null, loading: false });
        return;
      }

      try {
        setAcceptanceStatus(prev => ({ ...prev, loading: true }));
        
        // Check if user has accepted this challenge
        const accepted = hasUserAcceptedChallenge(user.username, id);
        const status = getEffectiveUserStatus(user.username, id);
        
        setAcceptanceStatus({
          accepted,
          status,
          loading: false,
        });
      } catch (error) {
        console.error('Error loading acceptance status:', error);
        setAcceptanceStatus({ accepted: false, status: null, loading: false });
      }
    };

    loadAcceptanceStatus();
  }, [id, user?.username, hasUserAcceptedChallenge, getEffectiveUserStatus]);

  const handleAcceptChallenge = async (committedDate) => {
    if (!id || !user?.username) return;

    try {
      setIsAcceptingChallenge(true);
      const success = await acceptChallenge(id, committedDate);
      
      if (success) {
        toast({
          title: "Challenge Accepted",
          description: "You have successfully accepted this challenge.",
        });
        setIsAcceptDialogOpen(false);
        refreshAcceptances();
      }
    } catch (error) {
      console.error('Error accepting challenge:', error);
      toast({
        title: "Error Accepting Challenge",
        description: "Failed to accept the challenge. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAcceptingChallenge(false);
    }
  };

  const handleWithdrawChallenge = async () => {
    if (!id || !user?.username) return;

    try {
      const success = await withdrawChallenge(id);
      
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

  const handleSubmitSolution = async (formData) => {
    if (!id || !user?.username) return;

    try {
      setIsSubmittingSolution(true);
      const success = await submitSolution(id, formData);
      
      if (success) {
        toast({
          title: "Solution Submitted",
          description: "Your solution has been submitted successfully.",
        });
        setIsSubmitDialogOpen(false);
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

  const handleViewSubmission = (challengeId, username) => {
    setSelectedSubmissionChallenge(challengeId);
    setSelectedSubmissionUsername(username);
    setIsSubmissionDetailsOpen(true);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Not set";
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "Not set";
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Open":
        return "bg-green-100 text-green-800";
      case "Accepted":
        return "bg-blue-100 text-blue-800";
      case "Submitted":
        return "bg-yellow-100 text-yellow-800";
      case "Approved":
        return "bg-green-100 text-green-800";
      case "Rejected":
        return "bg-red-100 text-red-800";
      case "Needs Rework":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "Open":
        return <Eye className="w-4 h-4" />;
      case "Accepted":
        return <CheckCircle className="w-4 h-4" />;
      case "Submitted":
        return <Upload className="w-4 h-4" />;
      case "Approved":
        return <ThumbsUp className="w-4 h-4" />;
      case "Rejected":
        return <X className="w-4 h-4" />;
      case "Needs Rework":
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  if (!challenge) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading challenge...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(-1)}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{challenge.title}</h1>
              <div className="flex items-center space-x-2 mt-2">
                <Badge className={getStatusColor(challenge.status)}>
                  {getStatusIcon(challenge.status)}
                  <span className="ml-1">{challenge.status}</span>
                </Badge>
                <Badge variant="outline" className="flex items-center space-x-1">
                  <Trophy className="w-4 h-4" />
                  <span>{challenge.points} points</span>
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Challenge Details */}
          <div className="lg:col-span-2">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="submissions">Submissions</TabsTrigger>
                <TabsTrigger value="acceptances">Acceptances</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
              </TabsList>

              {/* Details Tab */}
              <TabsContent value="details" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <FileText className="w-5 h-5" />
                      <span>Challenge Description</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose max-w-none">
                      <p className="text-gray-700 mb-4">{challenge.description}</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2">Expected Outcome</h4>
                          <p className="text-gray-600">{challenge.expectedOutcome}</p>
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2">Deadline</h4>
                          <p className="text-gray-600">{formatDate(challenge.deadline)}</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Tags */}
                {challenge.tags && challenge.tags.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Code className="w-5 h-5" />
                        <span>Technologies</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {challenge.tags.map((tag, index) => (
                          <Badge key={index} variant="secondary">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Challenge Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle>Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-4">
                      {!isUserAccepted && canAccept && (
                        <Button
                          onClick={() => setIsAcceptDialogOpen(true)}
                          className="flex items-center space-x-2"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Accept Challenge</span>
                        </Button>
                      )}

                      {isUserAccepted && !hasSubmitted && (
                        <Button
                          onClick={() => setIsSubmitDialogOpen(true)}
                          className="flex items-center space-x-2"
                        >
                          <Upload className="w-4 h-4" />
                          <span>Submit Solution</span>
                        </Button>
                      )}

                      {isUserAccepted && (
                        <Button
                          variant="outline"
                          onClick={handleWithdrawChallenge}
                          className="flex items-center space-x-2"
                        >
                          <X className="w-4 h-4" />
                          <span>Withdraw</span>
                        </Button>
                      )}

                      {user?.role === "Management" && (
                        <Button
                          variant="outline"
                          onClick={() => navigate(`/challenge/${id}/edit`)}
                          className="flex items-center space-x-2"
                        >
                          <FileText className="w-4 h-4" />
                          <span>Edit Challenge</span>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Submissions Tab */}
              <TabsContent value="submissions" ref={submissionsTabRef}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Upload className="w-5 h-5" />
                      <span>Submissions ({challengeSubmissions.length})</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {challengeSubmissions.length === 0 ? (
                      <div className="text-center py-8">
                        <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">No submissions yet</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {challengeSubmissions.map((submission) => (
                          <SubmissionCard
                            key={submission.id}
                            submission={submission}
                            onViewDetails={() => handleViewSubmission(id, submission.username)}
                          />
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Acceptances Tab */}
              <TabsContent value="acceptances">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Users className="w-5 h-5" />
                      <span>Challenge Acceptances ({challengeAcceptances.length})</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {challengeAcceptances.length === 0 ? (
                      <div className="text-center py-8">
                        <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">No acceptances yet</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {challengeAcceptances.map((acceptance) => (
                          <div
                            key={acceptance.id}
                            className="flex items-center justify-between p-4 border rounded-lg"
                          >
                            <div className="flex items-center space-x-3">
                              <Avatar>
                                <AvatarFallback>
                                  {acceptance.username?.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{acceptance.username}</p>
                                <p className="text-sm text-gray-500">
                                  Accepted on {formatDateTime(acceptance.acceptedAt)}
                                </p>
                              </div>
                            </div>
                            <Badge className={getStatusColor(acceptance.status)}>
                              {acceptance.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Reviews Tab */}
              <TabsContent value="reviews">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Star className="w-5 h-5" />
                      <span>Reviews ({reviews.filter(r => r.challengeId === id).length})</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {reviews.filter(r => r.challengeId === id).length === 0 ? (
                      <div className="text-center py-8">
                        <Star className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">No reviews yet</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {reviews
                          .filter(review => review.challengeId === id)
                          .map((review) => (
                            <div
                              key={review.id}
                              className="p-4 border rounded-lg"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                  <Avatar className="w-6 h-6">
                                    <AvatarFallback className="text-xs">
                                      {review.reviewedBy?.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="font-medium">{review.reviewedBy}</span>
                                </div>
                                <Badge className={getStatusColor(review.status)}>
                                  {review.status}
                                </Badge>
                              </div>
                              {review.reviewComment && (
                                <p className="text-gray-600 text-sm">{review.reviewComment}</p>
                              )}
                              <p className="text-xs text-gray-500 mt-2">
                                {formatDateTime(review.reviewedAt)}
                              </p>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Challenge Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Challenge Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Points</span>
                    <span className="font-semibold">{challenge.points}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Penalty</span>
                    <span className="font-semibold">{challenge.penaltyPoints}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Acceptances</span>
                    <span className="font-semibold">{challengeAcceptances.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Submissions</span>
                    <span className="font-semibold">{challengeSubmissions.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* User Status */}
            {user && (
              <Card>
                <CardHeader>
                  <CardTitle>Your Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status</span>
                      <Badge className={getStatusColor(effectiveStatus)}>
                        {effectiveStatus || "Not Accepted"}
                      </Badge>
                    </div>
                    {userSubmission && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Submitted</span>
                          <span className="font-semibold">
                            {formatDateTime(userSubmission.submittedAt)}
                          </span>
                        </div>
                        {userReview && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Reviewed</span>
                            <span className="font-semibold">
                              {formatDateTime(userReview.reviewedAt)}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Challenge Info */}
            <Card>
              <CardHeader>
                <CardTitle>Challenge Info</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <span className="text-gray-600 text-sm">Created by</span>
                    <p className="font-medium">{challenge.createdBy}</p>
                  </div>
                  <div>
                    <span className="text-gray-600 text-sm">Created on</span>
                    <p className="font-medium">{formatDateTime(challenge.createdAt)}</p>
                  </div>
                  <div>
                    <span className="text-gray-600 text-sm">Last updated</span>
                    <p className="font-medium">{formatDateTime(challenge.updatedAt)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Dialogs */}
        <ChallengeAcceptanceDialog
          isOpen={isAcceptDialogOpen}
          onClose={() => setIsAcceptDialogOpen(false)}
          onAccept={handleAcceptChallenge}
          challenge={challenge}
          isLoading={isAcceptingChallenge}
        />

        <SubmitSolutionDialog
          isOpen={isSubmitDialogOpen}
          onClose={() => setIsSubmitDialogOpen(false)}
          onSubmit={handleSubmitSolution}
          challenge={challenge}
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
