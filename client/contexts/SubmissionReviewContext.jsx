import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext.jsx';
import { apiService } from '../services/api.js';
import { toast } from '../hooks/use-toast.js';

const SubmissionReviewContext = createContext(undefined);

export function SubmissionReviewProvider({ children }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Load reviews from API
  useEffect(() => {
    const loadReviews = async () => {
      try {
        setLoading(true);
        console.log('🔄 Loading reviews from API...');

        const reviewsData = await apiService.getReviews();
        setReviews(reviewsData);
        console.log('✅ Loaded reviews from API:', reviewsData.length, 'records');
      } catch (error) {
        console.error('❌ Error loading reviews:', error);
        toast({
          title: "Error Loading Reviews",
          description: "Failed to load reviews from database.",
          variant: "destructive",
        });
        setReviews([]);
      } finally {
        setLoading(false);
      }
    };

    loadReviews();
  }, []);

  const addReview = async (review) => {
    try {
      console.log('🔄 Adding review via API:', review.submissionId);

      const reviewData = {
        submissionId: review.submissionId,
        status: review.status,
        reviewComment: review.reviewComment || review.comments || '',
        pointsAwarded: review.pointsAwarded || 0,
        reviewedBy: review.reviewedBy || user?.username || '',
        challengeId: review.challengeId,
        username: review.username
      };

      const newReview = await apiService.reviewSubmission(review.submissionId, reviewData);
      
      // Update local state
      setReviews(prev => [...prev, newReview]);
      console.log('✅ Review added via API:', newReview);

      toast({
        title: "Review Added",
        description: "Review has been added successfully.",
      });

      return newReview;
    } catch (error) {
      console.error('❌ Error adding review:', error);
      toast({
        title: "Error Adding Review",
        description: "Failed to add review. Please try again.",
        variant: "destructive",
      });
      return null;
    }
  };

  const approveSubmission = async (submissionId, reviewComment = '') => {
    try {
      console.log('✅ Approving submission via API:', submissionId);

      // Get submission details first
      const submission = await apiService.getSubmission(submissionId);
      if (!submission) {
        console.error('❌ Submission not found:', submissionId);
        toast({
          title: "Submission Not Found",
          description: "The submission could not be found.",
          variant: "destructive",
        });
        return false;
      }

      // Create review
      const review = await addReview({
        submissionId,
        challengeId: submission.challengeId,
        username: submission.username,
        status: 'Approved',
        reviewComment,
        pointsAwarded: submission.challenge?.points || 500, // Default points
        reviewedBy: user?.username || 'manager'
      });

      if (review) {
        console.log('✅ Submission approved via API');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Error approving submission:', error);
      toast({
        title: "Error Approving Submission",
        description: "Failed to approve submission. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const rejectSubmission = async (submissionId, reviewComment = '') => {
    try {
      console.log('❌ Rejecting submission via API:', submissionId);

      // Get submission details first
      const submission = await apiService.getSubmission(submissionId);
      if (!submission) {
        console.error('❌ Submission not found:', submissionId);
        toast({
          title: "Submission Not Found",
          description: "The submission could not be found.",
          variant: "destructive",
        });
        return false;
      }

      const review = await addReview({
        submissionId,
        challengeId: submission.challengeId,
        username: submission.username,
        status: 'Rejected',
        reviewComment,
        pointsAwarded: 0,
        reviewedBy: user?.username || 'manager'
      });

      if (review) {
        console.log('✅ Submission rejected via API');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Error rejecting submission:', error);
      toast({
        title: "Error Rejecting Submission",
        description: "Failed to reject submission. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const requestRework = async (submissionId, reviewComment = '', penalty = 75) => {
    try {
      console.log('🔧 Requesting rework for submission via API:', submissionId);

      // Get submission details first
      const submission = await apiService.getSubmission(submissionId);
      if (!submission) {
        console.error('❌ Submission not found:', submissionId);
        toast({
          title: "Submission Not Found",
          description: "The submission could not be found.",
          variant: "destructive",
        });
        return false;
      }

      const pointsAfterPenalty = Math.max(0, (submission.challenge?.points || 500) - penalty);

      const review = await addReview({
        submissionId,
        challengeId: submission.challengeId,
        username: submission.username,
        status: 'Needs Rework',
        reviewComment,
        pointsAwarded: pointsAfterPenalty,
        reviewedBy: user?.username || 'manager'
      });

      if (review) {
        console.log('✅ Rework requested via API');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Error requesting rework:', error);
      toast({
        title: "Error Requesting Rework",
        description: "Failed to request rework. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const getReviewsForChallenge = (challengeId) => {
    return reviews.filter(review => review.challengeId === challengeId);
  };

  const getReviewForSubmission = (submissionId) => {
    return reviews.find(review => review.submissionId === submissionId) || null;
  };

  const getSubmissionReview = (submissionId) => {
    return reviews.find(review => review.submissionId === submissionId) || null;
  };

  const getUserReviews = (username) => {
    return reviews.filter(review => review.username === username);
  };

  const refreshReviews = async () => {
    try {
      setLoading(true);
      console.log('🔄 Refreshing reviews from API...');

      const reviewsData = await apiService.getReviews();
      setReviews(reviewsData);
      console.log('✅ Refreshed reviews from API:', reviewsData.length, 'records');
    } catch (error) {
      console.error('❌ Error refreshing reviews:', error);
      toast({
        title: "Error Refreshing Reviews",
        description: "Failed to refresh reviews from database.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const value = {
    reviews,
    loading,
    addReview,
    getReviewsForChallenge,
    getReviewForSubmission,
    getUserReviews,
    getSubmissionReview,
    refreshReviews,
    approveSubmission,
    rejectSubmission,
    requestRework
  };

  return (
    <SubmissionReviewContext.Provider value={value}>
      {children}
    </SubmissionReviewContext.Provider>
  );
}

export function useSubmissionReview() {
  const context = useContext(SubmissionReviewContext);
  if (context === undefined) {
    throw new Error('useSubmissionReview must be used within a SubmissionReviewProvider');
  }
  return context;
}
