import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext.jsx";
import { apiService } from '../services/api.js';
import { toast } from '../hooks/use-toast.js';

const SubmissionContext = createContext(undefined);

export function SubmissionProvider({ children }) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Load submissions from API
  useEffect(() => {
    const loadSubmissions = async () => {
      try {
        setLoading(true);
        console.log('🔄 Loading submissions from API...');

        const submissionsData = await apiService.getSubmissions();
        setSubmissions(submissionsData);
        console.log('✅ Loaded submissions from API:', submissionsData.length, 'records');
      } catch (error) {
        console.error('❌ Error loading submissions:', error);
        toast({
          title: "Error Loading Submissions",
          description: "Failed to load submissions from database.",
          variant: "destructive",
        });
        setSubmissions([]);
      } finally {
        setLoading(false);
      }
    };

    loadSubmissions();
  }, []);

  const submitSolution = async (challengeId, formData) => {
    if (!user) {
      console.error('❌ No user logged in');
      toast({
        title: "Authentication Error",
        description: "You must be logged in to submit a solution.",
        variant: "destructive",
      });
      return false;
    }

    try {
      console.log('🔄 Submitting solution via API:', challengeId);

      const submissionData = {
        challengeId,
        username: user.username,
        shortDescription: formData.shortDescription,
        description: formData.shortDescription,
        technologies: formData.technologies,
        sourceCodeUrl: formData.sourceCodeUrl,
        hostedAppUrl: formData.hostedAppUrl,
        submitted: true,
        status: 'Submitted'
      };

      const submission = await apiService.submitSolution(submissionData);
      
      // Update local state
      setSubmissions(prev => [...prev, submission]);
      console.log('✅ Solution submitted via API:', submission);

      toast({
        title: "Solution Submitted",
        description: "Your solution has been submitted successfully.",
      });

      return true;
    } catch (error) {
      console.error('❌ Error submitting solution:', error);
      toast({
        title: "Error Submitting Solution",
        description: "Failed to submit your solution. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const hasUserSubmitted = (username, challengeId) => {
    return submissions.some(sub => 
      sub.username === username && sub.challengeId === challengeId
    );
  };

  const getUserSubmission = (username, challengeId) => {
    return submissions.find(sub => 
      sub.username === username && sub.challengeId === challengeId
    ) || null;
  };

  const getUserSubmissions = (username) => {
    return submissions.filter(sub => sub.username === username);
  };

  const getChallengeSubmissions = (challengeId) => {
    return submissions.filter(sub => sub.challengeId === challengeId);
  };

  const refreshSubmissions = async () => {
    try {
      setLoading(true);
      console.log('🔄 Refreshing submissions from API...');

      const submissionsData = await apiService.getSubmissions();
      setSubmissions(submissionsData);
      console.log('✅ Refreshed submissions from API:', submissionsData.length, 'records');
    } catch (error) {
      console.error('❌ Error refreshing submissions:', error);
      toast({
        title: "Error Refreshing Submissions",
        description: "Failed to refresh submissions from database.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const value = {
    submissions,
    loading,
    submitSolution,
    hasUserSubmitted,
    getUserSubmission,
    getUserSubmissions,
    getChallengeSubmissions,
    refreshSubmissions
  };

  return (
    <SubmissionContext.Provider value={value}>
      {children}
    </SubmissionContext.Provider>
  );
}

export function useSubmission() {
  const context = useContext(SubmissionContext);
  if (context === undefined) {
    throw new Error('useSubmission must be used within a SubmissionProvider');
  }
  return context;
}
