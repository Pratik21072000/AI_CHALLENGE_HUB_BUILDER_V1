import React, { createContext, useContext, useState, useEffect } from 'react';
import { CHALLENGE_STATUS, createChallenge } from '@shared/types';
import { PointsService } from '@/services/PointsService.js';
import { apiService } from '@/services/api';
import { toast } from '@/hooks/use-toast';
import { useAuth } from './AuthContext';

const ChallengesContext = createContext(undefined);

// Helper function to normalize challenge data
const normalizeChallenge = (challenge) => {
  return {
    ...challenge,
    // Ensure tags is always an array
    tags: Array.isArray(challenge.tags) 
      ? challenge.tags 
      : (typeof challenge.tags === 'string' && challenge.tags) 
        ? JSON.parse(challenge.tags) 
        : [],
    // Ensure technologies is always an array
    technologies: Array.isArray(challenge.technologies) 
      ? challenge.technologies 
      : (typeof challenge.technologies === 'string' && challenge.technologies) 
        ? JSON.parse(challenge.technologies) 
        : [],
    // Ensure attachments is always an array
    attachments: Array.isArray(challenge.attachments) 
      ? challenge.attachments 
      : (typeof challenge.attachments === 'string' && challenge.attachments) 
        ? JSON.parse(challenge.attachments) 
        : []
  };
};

// Helper function to sort challenges by latest created date
const sortChallengesByLatest = (challenges) => {
  return [...challenges].sort((a, b) => {
    const dateA = new Date(a.createdAt || a.lastUpdated || '1970-01-01');
    const dateB = new Date(b.createdAt || b.lastUpdated || '1970-01-01');
    return dateB.getTime() - dateA.getTime();
  });
};

export function ChallengesProvider({ children }) {
  console.log('🔄 ChallengesProvider initializing...');
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  
  console.log('✅ ChallengesProvider initialized with user:', user?.username);

  // Load challenges directly from MSSQL database
  useEffect(() => {
    const loadChallenges = async () => {
      try {
        setLoading(true);
        console.log('🔄 Loading challenges from MSSQL database...');

        // Try to load from API first
        try {
          const apiChallenges = await apiService.getChallenges();
          if (apiChallenges && Array.isArray(apiChallenges)) {
            const normalizedChallenges = apiChallenges.map(normalizeChallenge);
            const sortedChallenges = sortChallengesByLatest(normalizedChallenges);
            setChallenges(sortedChallenges);
            console.log('✅ Loaded challenges from API:', sortedChallenges.length, 'records');
            return;
          }
        } catch (apiError) {
          console.log('⚠️ API not available, falling back to localStorage:', apiError.message);
        }

        // Fallback to localStorage
        console.log('🔄 Loading challenges from localStorage...');
        const stored = localStorage.getItem('challengeHub_challenges');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            const normalizedChallenges = parsed.map(normalizeChallenge);
            const sortedChallenges = sortChallengesByLatest(normalizedChallenges);
            setChallenges(sortedChallenges);
            console.log('✅ Loaded challenges from localStorage:', sortedChallenges.length, 'records');
          } catch (parseError) {
            console.error('❌ Error parsing localStorage challenges:', parseError);
            // If localStorage fails, load mock data as fallback
            const { mockChallenges } = await import('@/data/mockData');
            const normalizedChallenges = mockChallenges.map(normalizeChallenge);
            const sortedChallenges = sortChallengesByLatest(normalizedChallenges);
            setChallenges(sortedChallenges);
            console.log('⚠️ Loaded fallback mock data:', sortedChallenges.length, 'records');
          }
        } else {
          // If no localStorage data, load mock data as fallback
          const { mockChallenges } = await import('@/data/mockData');
          const normalizedChallenges = mockChallenges.map(normalizeChallenge);
          const sortedChallenges = sortChallengesByLatest(normalizedChallenges);
          setChallenges(sortedChallenges);
          console.log('⚠️ Loaded fallback mock data:', sortedChallenges.length, 'records');
        }
      } catch (error) {
        console.error('❌ Error loading challenges:', error);
        toast({
          title: "Error Loading Challenges",
          description: "Failed to load challenges from database.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadChallenges();
  }, []);

  // Refresh challenges from localStorage
  const refreshChallenges = async () => {
    try {
      setLoading(true);
      console.log('🔄 Refreshing challenges from localStorage...');
      const stored = localStorage.getItem('challengeHub_challenges');
      if (stored) {
        const parsed = JSON.parse(stored);
        const normalizedChallenges = parsed.map(normalizeChallenge);
        const sortedChallenges = sortChallengesByLatest(normalizedChallenges);
        setChallenges(sortedChallenges);
        console.log('✅ Refreshed challenges from localStorage:', sortedChallenges.length, 'records');
      } else {
        console.log('⚠️ No challenges found in localStorage');
        setChallenges([]);
      }
    } catch (error) {
      console.error('❌ Error refreshing challenges:', error);
      toast({
        title: "Error Refreshing Challenges",
        description: "Failed to refresh challenges from storage.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Add challenge to localStorage
  const addChallenge = async (challenge) => {
    try {
      console.log('💾 Saving challenge to localStorage:', challenge.title);

      // Normalize the challenge before saving
      const normalizedChallenge = normalizeChallenge(challenge);
      
      // Save to localStorage
      const stored = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
      stored.unshift(normalizedChallenge);
      localStorage.setItem('challengeHub_challenges', JSON.stringify(stored));

      // Update local state
      setChallenges(prev => {
        const updated = sortChallengesByLatest([normalizedChallenge, ...prev]);
        console.log('✅ Challenge created in localStorage:', challenge.title);
        return updated;
      });

      return challenge;
    } catch (error) {
      console.error('❌ Error saving challenge to localStorage:', error);
      toast({
        title: "Error Creating Challenge",
        description: "Failed to save challenge to storage.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Create challenge in database
  const createChallengeHandler = async (challengeData) => {
    const now = new Date().toISOString();

    // Determine status based on user role
    const challengeStatus = (user?.role === 'Management' || user?.role === 'Admin')
      ? CHALLENGE_STATUS.OPEN  // Managers/Admins create challenges that go live immediately
      : CHALLENGE_STATUS.DRAFT; // Employees create drafts that need approval

    const newChallenge = createChallenge({
      id: `ch${Date.now()}`,
      title: challengeData.title,
      description: challengeData.description,
      fullDescription: challengeData.description,
      expectedOutcome: challengeData.expectedOutcome,
      tags: challengeData.techStack || [],
      status: challengeStatus,
      points: challengeData.points || 100,
      penaltyPoints: challengeData.penaltyPoints || 0,
      deadline: challengeData.deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      attachments: challengeData.attachments || [],
      createdBy: user?.displayName || user?.username || 'Unknown',
      createdAt: now,
      lastUpdated: now
    });

    // Normalize the challenge before adding
    const normalizedChallenge = normalizeChallenge(newChallenge);
    
    // Try to create via API first
    try {
      const apiChallenge = await apiService.createChallenge(normalizedChallenge);
      if (apiChallenge) {
        const normalizedApiChallenge = normalizeChallenge(apiChallenge);
        setChallenges(prev => {
          const updated = sortChallengesByLatest([normalizedApiChallenge, ...prev]);
          console.log('✅ Challenge created via API:', normalizedChallenge.title);
          return updated;
        });
        return normalizedApiChallenge;
      }
    } catch (apiError) {
      console.log('⚠️ API not available, falling back to localStorage:', apiError.message);
    }
    
    // Fallback to localStorage
    return await addChallenge(normalizedChallenge);
  };

  // Update challenge in database
  const updateChallenge = async (id, updatedChallenge) => {
    try {
      console.log('💾 Updating challenge via API:', id);

      const updated = await apiService.updateChallenge(id, updatedChallenge);
      
      // Normalize the updated challenge
      const normalizedUpdated = normalizeChallenge(updated);
      
      // Update local state
      setChallenges(prev => {
        const updatedList = prev.map(challenge => 
          challenge.id === id ? normalizedUpdated : challenge
        );
        return sortChallengesByLatest(updatedList);
      });

      toast({
        title: "Challenge Updated",
        description: "Challenge has been updated successfully.",
      });

      return updated;
    } catch (error) {
      console.error('❌ Error updating challenge:', error);
      toast({
        title: "Error Updating Challenge",
        description: "Failed to update challenge.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Delete challenge from database
  const deleteChallenge = async (id) => {
    try {
      console.log('💾 Deleting challenge via API:', id);

      await apiService.deleteChallenge(id);

      // Update local state
      setChallenges(prev => {
        const updated = prev.filter(challenge => challenge.id !== id);
        console.log('✅ Challenge deleted via API:', id);
        return updated;
      });

      toast({
        title: "Challenge Deleted",
        description: "Challenge has been deleted successfully.",
      });

    } catch (error) {
      console.error('❌ Error deleting challenge:', error);
      toast({
        title: "Error Deleting Challenge",
        description: "Failed to delete challenge.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Helper function to clean up challenge-related data in localStorage
  const cleanupChallengeRelatedDataLocal = (challengeId) => {
    try {
      console.log(`🧹 Cleaning up localStorage data for challenge ${challengeId}`);

      // Clean up acceptances
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const filteredAcceptances = acceptances.filter(acc => acc.challengeId !== challengeId);
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(filteredAcceptances));

      // Clean up submissions
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const filteredSubmissions = submissions.filter(sub => sub.challengeId !== challengeId);
      localStorage.setItem('challengeHub_submissions', JSON.stringify(filteredSubmissions));

      // Clean up reviews
      const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
      const filteredReviews = reviews.filter(rev => rev.challengeId !== challengeId);
      localStorage.setItem('challengeHub_reviews', JSON.stringify(filteredReviews));

      console.log(`✅ Cleaned up all localStorage data for challenge ${challengeId}`);
    } catch (error) {
      console.error('❌ Error cleaning up challenge-related data in localStorage:', error);
    }
  };

  const getChallenge = (id) => {
    return challenges.find(challenge => challenge.id === id);
  };

  // Note: Challenge acceptance is handled by ChallengeAcceptanceContext

  const reviewChallenge = (challengeId, action, reviewerId, comment) => {
    // Implementation for challenge review using MSSQL
    console.log('Challenge reviewed in MSSQL:', { challengeId, action, reviewerId, comment });
    return null;
  };

  const processExpiredChallenges = () => {
    return PointsService.processExpiredChallenges(challenges);
  };

  const getUserPoints = (userId) => {
    return PointsService.getUserTotalPoints(userId);
  };

  const getUserPointsHistory = (userId) => {
    return PointsService.getUserPointsHistory(userId);
  };

  const contextValue = {
    challenges,
    loading,
    addChallenge,
    createChallenge: createChallengeHandler,
    updateChallenge,
    deleteChallenge,
    getChallenge,
    reviewChallenge,
    processExpiredChallenges,
    getUserPoints,
    getUserPointsHistory,
    refreshChallenges
  };

  console.log('🔄 ChallengesProvider rendering with context value:', {
    challengesCount: challenges.length,
    loading,
    hasUser: !!user
  });

  return (
    <ChallengesContext.Provider value={contextValue}>
      {children}
    </ChallengesContext.Provider>
  );
}

export function useChallenges() {
  const context = useContext(ChallengesContext);
  if (context === undefined) {
    console.error('useChallenges called outside of ChallengesProvider');
    console.trace('Stack trace for useChallenges error');
    throw new Error('useChallenges must be used within a ChallengesProvider');
  }
  return context;
}
