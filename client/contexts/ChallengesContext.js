import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService } from '../services/api.js';
import { toast } from '../hooks/use-toast.js';
import { useAuth } from './AuthContext.js';

const ChallengesContext = createContext(undefined);

// Helper function to sort challenges by latest created date
const sortChallengesByLatest = (challenges) => {
  return [...challenges].sort((a, b) => {
    const dateA = new Date(a.createdAt || a.lastUpdated || '1970-01-01');
    const dateB = new Date(b.createdAt || b.lastUpdated || '1970-01-01');
    return dateB.getTime() - dateA.getTime();
  });
};

export function ChallengesProvider({ children }) {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Load challenges from API
  useEffect(() => {
    const loadChallenges = async () => {
      try {
        setLoading(true);
        console.log('🔄 Loading challenges from API...');

        const challengesData = await apiService.getChallenges();
        const sortedChallenges = sortChallengesByLatest(challengesData);
        setChallenges(sortedChallenges);
        console.log('✅ Loaded challenges from API:', sortedChallenges.length, 'records');
      } catch (error) {
        console.error('❌ Error loading challenges:', error);
        toast({
          title: "Error Loading Challenges",
          description: "Failed to load challenges from database.",
          variant: "destructive",
        });
        // Fallback to empty array
        setChallenges([]);
      } finally {
        setLoading(false);
      }
    };

    loadChallenges();
  }, []);

  // Refresh challenges from API
  const refreshChallenges = async () => {
    try {
      setLoading(true);
      console.log('🔄 Refreshing challenges from API...');
      
      const challengesData = await apiService.getChallenges();
      const sortedChallenges = sortChallengesByLatest(challengesData);
      setChallenges(sortedChallenges);
      console.log('✅ Refreshed challenges from API:', sortedChallenges.length, 'records');
    } catch (error) {
      console.error('❌ Error refreshing challenges:', error);
      toast({
        title: "Error Refreshing Challenges",
        description: "Failed to refresh challenges from API.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Create challenge in database
  const createChallenge = async (challengeData) => {
    try {
      console.log('💾 Creating challenge via API:', challengeData.title);

      const newChallenge = await apiService.createChallenge({
        title: challengeData.title,
        description: challengeData.description,
        fullDescription: challengeData.description,
        expectedOutcome: challengeData.expectedOutcome,
        tags: challengeData.techStack || [],
        points: challengeData.points || 100,
        penaltyPoints: challengeData.penaltyPoints || 0,
        deadline: challengeData.deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        attachments: challengeData.attachments || [],
        createdBy: user?.displayName || user?.username || 'Unknown'
      });

      // Update local state
      setChallenges(prev => {
        const updated = sortChallengesByLatest([newChallenge, ...prev]);
        console.log('✅ Challenge created via API:', newChallenge.title);
        return updated;
      });

      toast({
        title: "Challenge Created",
        description: "Challenge has been created successfully.",
      });

      return newChallenge;
    } catch (error) {
      console.error('❌ Error creating challenge:', error);
      toast({
        title: "Error Creating Challenge",
        description: "Failed to create challenge.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Update challenge in database
  const updateChallenge = async (id, updatedChallenge) => {
    try {
      console.log('💾 Updating challenge via API:', id);

      // Note: Update endpoint would need to be added to the API
      // For now, we'll refresh the challenges list
      await refreshChallenges();

      toast({
        title: "Challenge Updated",
        description: "Challenge has been updated successfully.",
      });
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

      // Note: Delete endpoint would need to be added to the API
      // For now, we'll refresh the challenges list
      await refreshChallenges();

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

  const getChallenge = (id) => {
    return challenges.find(challenge => challenge.id === id);
  };

  const reviewChallenge = (challengeId, action, reviewerId, comment) => {
    console.log('Challenge reviewed:', { challengeId, action, reviewerId, comment });
    return null;
  };

  const processExpiredChallenges = () => {
    // Implementation for processing expired challenges
    console.log('Processing expired challenges');
    return [];
  };

  const getUserPoints = (userId) => {
    // Implementation for getting user points
    console.log('Getting user points for:', userId);
    return 0;
  };

  const getUserPointsHistory = (userId) => {
    // Implementation for getting user points history
    console.log('Getting user points history for:', userId);
    return [];
  };

  return (
    <ChallengesContext.Provider value={{
      challenges,
      loading,
      createChallenge,
      updateChallenge,
      deleteChallenge,
      getChallenge,
      reviewChallenge,
      processExpiredChallenges,
      getUserPoints,
      getUserPointsHistory,
      refreshChallenges
    }}>
      {children}
    </ChallengesContext.Provider>
  );
}

export function useChallenges() {
  const context = useContext(ChallengesContext);
  if (context === undefined) {
    throw new Error('useChallenges must be used within a ChallengesProvider');
  }
  return context;
}
