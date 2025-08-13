import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckCircle,
  XCircle,
  RotateCcw,
  Eye,
  Calendar,
  Code,
  Globe,
  FileText,
  Clock,
  AlertTriangle,
  History,
  ChevronDown,
  Video,
  Edit,
  Trash2,
} from "lucide-react";
import Layout from "@/components/Layout";
import ManagerAuditHistory from "@/components/ManagerAuditHistory";
import VideoPlayer from "@/components/VideoPlayer";
import EditChallengeDialog from "@/components/EditChallengeDialog";
import AuditLogView from "@/components/AuditLogView";
import { useAuth } from "@/contexts/AuthContext";
import { useChallenges } from "@/contexts/ChallengesContext";
import { useSubmission } from "@/contexts/SubmissionContext";
import { useSubmissionReview } from "@/contexts/SubmissionReviewContext";
import { useChallengeAcceptance } from "@/contexts/ChallengeAcceptanceContext";
import { useAuditLog } from "@/contexts/AuditLogContext";
import { ensureTestSubmissions } from "@/utils/ensureTestSubmissions.js";

export default function ReviewChallenges() {
  const { user } = useAuth();
  const { challenges } = useChallenges();
  const { submissions, downloadFile } = useSubmission();
  const { approveSubmission, rejectSubmission, requestRework } =
    useSubmissionReview();
  const { getAllUserAcceptances } = useChallengeAcceptance();
  const { addAuditLog } = useAuditLog();

  // Listen for challenge changes (without page reload)
  React.useEffect(() => {
    const handleChallengeChanges = () => {
      console.log('🔄 Challenge changes detected in ReviewChallenges - contexts will auto-update');
      // Let the contexts handle the updates automatically, no need to reload
    };

    window.addEventListener('challengeHub:challengeUpdated', handleChallengeChanges);
    window.addEventListener('challengeHub:challengeDeleted', handleChallengeChanges);

    return () => {
      window.removeEventListener('challengeHub:challengeUpdated', handleChallengeChanges);
      window.removeEventListener('challengeHub:challengeDeleted', handleChallengeChanges);
    };
  }, []);

  // Helper function to get video URL from localStorage
  const getVideoUrl = (fileId) => {
    try {
      const fileData = localStorage.getItem(`challengeHub_file_${fileId}`);
      if (fileData) {
        const { content } = JSON.parse(fileData);
        return content; // base64 data URL
      }
    } catch (error) {
      console.error("Error retrieving video file:", error);
    }
    return null;
  };

  // Check if current user can edit/delete a challenge
  const canManageChallenge = (challenge) => {
    if (!user || !challenge) return false;

    // Admins can manage all challenges
    if (user.role === "Admin") return true;

    // Challenge creator can manage their own challenges
    return (
      challenge.createdBy === user.name || challenge.createdBy === user.username
    );
  };

  // Handle challenge deletion
  const handleDeleteChallenge = (challengeId, challengeTitle) => {
    setDeleteDialog({
      open: true,
      challengeId,
      challengeTitle,
    });
  };

  // Confirm challenge deletion
  const confirmDeleteChallenge = async () => {
    if (!deleteDialog.challengeId) return;

    setIsDeletingChallenge(true);
    try {
      // Here you would typically call an API to delete the challenge
      // For now, we'll show a message since we're using mock data
      console.log("Deleting challenge:", deleteDialog.challengeId);

      // In a real app, you'd call something like:
      // await challengeService.deleteChallenge(deleteDialog.challengeId);

      alert(
        "Challenge deletion is not implemented in this demo. In a real application, this would permanently delete the challenge and all associated submissions.",
      );

      setDeleteDialog({ open: false, challengeId: null, challengeTitle: "" });
    } catch (error) {
      console.error("Failed to delete challenge:", error);
      alert("Failed to delete challenge. Please try again.");
    } finally {
      setIsDeletingChallenge(false);
    }
  };

  // Handle challenge editing
  const handleEditChallenge = (challengeId) => {
    setEditChallengeDialog({
      open: true,
      challengeId,
    });
  };

  const [reviewDialog, setReviewDialog] = useState({
    open: false,
    action: null,
  });
  const [reviewComment, setReviewComment] = useState("");
  const [customPenalty, setCustomPenalty] = useState("75");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAuditLogExpanded, setIsAuditLogExpanded] = useState(false);

  // Challenge management state
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    challengeId: null,
    challengeTitle: "",
  });
  const [isDeletingChallenge, setIsDeletingChallenge] = useState(false);

  // Edit challenge state
  const [editChallengeDialog, setEditChallengeDialog] = useState({
    open: false,
    challengeId: null,
  });

  // Access control - only managers can access this page
  if (!user || (user.role !== "Management" && user.role !== "Admin")) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Access Denied
            </h1>
            <p className="text-gray-600 mb-4">
              Only managers can access the review page.
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  // Ensure we have test submissions for demo purposes
  useEffect(() => {
    ensureTestSubmissions();
  }, []);

  // Get all user acceptances to show who has accepted which challenges
  const allAcceptances = getAllUserAcceptances();

  // Group submissions by challenge
  const submissionsByChallenge = submissions.reduce((acc, submission) => {
    if (!acc[submission.challengeId]) {
      acc[submission.challengeId] = [];
    }
    acc[submission.challengeId].push(submission);
    return acc;
  }, {});

  // Handle review actions
  const handleReviewAction = (action) => {
    setReviewDialog({
      open: true,
      action,
    });
  };

  const submitReview = async () => {
    if (!reviewDialog.action) return;

    setIsSubmitting(true);
    try {
      const { type, submissionId, challengeId, username, comment } = reviewDialog.action;

      switch (type) {
        case "approve":
          await approveSubmission(submissionId, comment);
          break;
        case "reject":
          await rejectSubmission(submissionId, comment);
          break;
        case "rework":
          const penalty = parseInt(customPenalty) || 75;
          await requestRework(submissionId, comment, penalty);
          break;
      }

      // Add audit log entry
      await addAuditLog({
        challengeId,
        submissionId,
        action: type,
        performedBy: user.username,
        targetUsername: username,
        optionalComments: comment,
        awardedPoints: type === "approve" ? 500 : 0,
        reworkPenalty: type === "rework" ? parseInt(customPenalty) || 75 : undefined,
      });

      setReviewDialog({ open: false, action: null });
      setReviewComment("");
      setCustomPenalty("75");
    } catch (error) {
      console.error("Failed to submit review:", error);
      alert("Failed to submit review. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return '??';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Review Challenges
          </h1>
          <p className="text-gray-600">
            Review and manage challenge submissions from employees
          </p>
        </div>

        {/* Audit History Section */}
        <div className="mb-8">
          <ManagerAuditHistory 
            hasSubmissions={submissions.length > 0}
            compact={true}
          />
        </div>

        {/* Challenges List */}
        <div className="space-y-6">
          {challenges.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No Challenges Available
                </h3>
                <p className="text-gray-500">
                  No challenges have been created yet. Challenges will appear here once they are created.
                </p>
              </CardContent>
            </Card>
          ) : (
            challenges.map((challenge) => {
              const challengeSubmissions = submissionsByChallenge[challenge.id] || [];
              const challengeAcceptances = allAcceptances.filter(
                (acc) => acc.challengeId === challenge.id
              );

              return (
                <Card key={challenge.id} className="overflow-hidden">
                  <CardHeader className="bg-gray-50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-xl font-semibold text-gray-900 mb-2">
                          {challenge.title}
                        </CardTitle>
                        <p className="text-gray-600 mb-3">{challenge.description}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <span>Created by: {challenge.createdBy}</span>
                          <span>•</span>
                          <span>Due: {formatDate(challenge.dueDate)}</span>
                          <span>•</span>
                          <span>{challengeAcceptances.length} accepted</span>
                          <span>•</span>
                          <span>{challengeSubmissions.length} submitted</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {canManageChallenge(challenge) && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditChallenge(challenge.id)}
                            >
                              <Edit className="w-4 h-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteChallenge(challenge.id, challenge.title)}
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-6">
                    {challengeSubmissions.length === 0 ? (
                      <div className="text-center py-8">
                        <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-gray-900 mb-1">
                          No Submissions Yet
                        </h3>
                        <p className="text-gray-500">
                          {challengeAcceptances.length > 0
                            ? `${challengeAcceptances.length} employee(s) have accepted this challenge but haven't submitted yet.`
                            : "No employees have accepted this challenge yet."}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {challengeSubmissions.map((submission) => (
                          <div
                            key={submission.id}
                            className="border rounded-lg p-4 bg-white"
                          >
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <Avatar className="h-10 w-10">
                                  <AvatarFallback className="bg-blue-500 text-white text-sm">
                                    {getInitials(submission.username)}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <h4 className="font-semibold text-gray-900">
                                    {submission.username}
                                  </h4>
                                  <p className="text-sm text-gray-500">
                                    Submitted: {formatDate(submission.submittedAt)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant={
                                    submission.status === "Pending Review"
                                      ? "default"
                                      : submission.status === "Approved"
                                      ? "secondary"
                                      : "destructive"
                                  }
                                >
                                  {submission.status}
                                </Badge>
                              </div>
                            </div>

                            <div className="space-y-3">
                              {/* Submission Description */}
                              {submission.shortDescription && (
                                <div>
                                  <h5 className="text-sm font-medium text-gray-700 mb-1">
                                    Description:
                                  </h5>
                                  <p className="text-sm text-gray-600">
                                    {submission.shortDescription}
                                  </p>
                                </div>
                              )}

                              {/* Technologies Used */}
                              {submission.technologies && (
                                <div>
                                  <h5 className="text-sm font-medium text-gray-700 mb-1">
                                    Technologies:
                                  </h5>
                                  <div className="flex flex-wrap gap-1">
                                    {submission.technologies.split(',').map((tech, index) => (
                                      <Badge key={index} variant="outline" className="text-xs">
                                        {tech.trim()}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Links */}
                              <div className="flex flex-wrap gap-4">
                                {submission.sourceCodeUrl && (
                                  <a
                                    href={submission.sourceCodeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm"
                                  >
                                    <Code className="w-4 h-4" />
                                    Source Code
                                  </a>
                                )}
                                {submission.hostedAppUrl && (
                                  <a
                                    href={submission.hostedAppUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm"
                                  >
                                    <Globe className="w-4 h-4" />
                                    Live Demo
                                  </a>
                                )}
                              </div>

                              {/* Files */}
                              {submission.fileName && (
                                <div>
                                  <h5 className="text-sm font-medium text-gray-700 mb-1">
                                    Files:
                                  </h5>
                                  <div className="flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm text-gray-600">
                                      {submission.fileName}
                                    </span>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => downloadFile(submission.fileUrl)}
                                      className="text-blue-600 hover:text-blue-700"
                                    >
                                      Download
                                    </Button>
                                  </div>
                                </div>
                              )}

                              {/* Video */}
                              {submission.videoFile && (
                                <div>
                                  <h5 className="text-sm font-medium text-gray-700 mb-2">
                                    Demo Video:
                                  </h5>
                                  <VideoPlayer
                                    videoUrl={
                                      getVideoUrl(submission.videoFile.fileUrl) ||
                                      submission.videoFile.fileUrl ||
                                      ""
                                    }
                                    fileName={submission.videoFile.fileName || "demo-video"}
                                    showDownloadButton={!submission.videoFile.isPlaceholder}
                                    onDownload={() => downloadFile(submission.videoFile.fileUrl)}
                                    className="mb-4"
                                    isPlaceholder={submission.videoFile.isPlaceholder}
                                    recommendedAction={submission.videoFile.recommendedAction}
                                    fileSize={submission.videoFile.fileSize}
                                  />
                                </div>
                              )}

                              {/* Review Actions */}
                              {submission.status === "Pending Review" && (
                                <div className="flex gap-2 pt-4 border-t">
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      handleReviewAction({
                                        type: "approve",
                                        submissionId: submission.id,
                                        challengeId: challenge.id,
                                        username: submission.username,
                                        comment: "",
                                      })
                                    }
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                  >
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      handleReviewAction({
                                        type: "rework",
                                        submissionId: submission.id,
                                        challengeId: challenge.id,
                                        username: submission.username,
                                        comment: "",
                                      })
                                    }
                                    className="border-orange-300 text-orange-700 hover:bg-orange-50"
                                  >
                                    <RotateCcw className="w-4 h-4 mr-1" />
                                    Request Rework
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      handleReviewAction({
                                        type: "reject",
                                        submissionId: submission.id,
                                        challengeId: challenge.id,
                                        username: submission.username,
                                        comment: "",
                                      })
                                    }
                                    className="border-red-300 text-red-700 hover:bg-red-50"
                                  >
                                    <XCircle className="w-4 h-4 mr-1" />
                                    Reject
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Review Dialog */}
        <Dialog open={reviewDialog.open} onOpenChange={(open) => setReviewDialog({ ...reviewDialog, open })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {reviewDialog.action?.type === "approve" && "Approve Submission"}
                {reviewDialog.action?.type === "reject" && "Reject Submission"}
                {reviewDialog.action?.type === "rework" && "Request Rework"}
              </DialogTitle>
              <DialogDescription>
                {reviewDialog.action?.type === "approve" && "Provide feedback for the approved submission."}
                {reviewDialog.action?.type === "reject" && "Provide a reason for rejecting this submission."}
                {reviewDialog.action?.type === "rework" && "Provide feedback for the employee to improve their submission."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="comment">Comments</Label>
                <Textarea
                  id="comment"
                  placeholder={
                    reviewDialog.action?.type === "approve"
                      ? "Great work! (optional)"
                      : reviewDialog.action?.type === "reject"
                      ? "Explain why this submission is being rejected..."
                      : "Explain what needs to be improved..."
                  }
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={4}
                />
              </div>
              {reviewDialog.action?.type === "rework" && (
                <div>
                  <Label htmlFor="penalty">Point Penalty</Label>
                  <Input
                    id="penalty"
                    type="number"
                    min="0"
                    max="500"
                    placeholder="75"
                    value={customPenalty}
                    onChange={(e) => setCustomPenalty(e.target.value)}
                    className="max-w-xs"
                  />
                  <p className="text-xs text-gray-600 mt-1">
                    Points to deduct from base score (default: 75, max: 500)
                  </p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setReviewDialog({ open: false, action: null })}>
                Cancel
              </Button>
              <Button
                onClick={submitReview}
                disabled={isSubmitting}
                className={
                  reviewDialog.action?.type === "approve"
                    ? "bg-green-600 hover:bg-green-700"
                    : reviewDialog.action?.type === "reject"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-orange-600 hover:bg-orange-700"
                }
              >
                {isSubmitting ? "Submitting..." : "Submit Review"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Challenge Dialog */}
        <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Challenge</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{deleteDialog.challengeTitle}"? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialog({ open: false, challengeId: null, challengeTitle: "" })}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={confirmDeleteChallenge}
                disabled={isDeletingChallenge}
              >
                {isDeletingChallenge ? "Deleting..." : "Delete Challenge"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Challenge Dialog */}
        <EditChallengeDialog
          open={editChallengeDialog.open}
          onOpenChange={(open) => setEditChallengeDialog({ ...editChallengeDialog, open })}
          challengeId={editChallengeDialog.challengeId}
        />
      </div>
    </Layout>
  );
}
