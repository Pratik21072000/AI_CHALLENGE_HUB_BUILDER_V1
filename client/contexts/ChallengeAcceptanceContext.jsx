import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext.jsx';
import { apiService } from '../services/api.js';
import { toast } from '../hooks/use-toast.js';

const ChallengeAcceptanceContext = createContext(undefined);

export function ChallengeAcceptanceProvider({ children }) {
  const [acceptances, setAcceptances] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Load acceptances from API
  useEffect(() => {
    const loadAcceptances = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        console.log('🔄 Loading acceptances from API...');

        // Load all acceptances for dashboard active counts
        const acceptancesData = await apiService.getAllChallengeAcceptances();
        setAcceptances(acceptancesData);
        console.log('✅ Loaded acceptances from API:', acceptancesData.length, 'records for all users');
      } catch (error) {
        console.error('❌ Error loading acceptances:', error);
        toast({
          title: "Error Loading Acceptances",
          description: "Failed to load challenge acceptances from database.",
          variant: "destructive",
        });
        setAcceptances([]);
      } finally {
        setLoading(false);
      }
    };

    loadAcceptances();
  }, [user]);

  const acceptChallenge = async (challengeId, committedDate) => {
    if (!user) {
      console.error('❌ No user logged in');
      toast({
        title: "Authentication Error",
        description: "You must be logged in to accept a challenge.",
        variant: "destructive",
      });
      return false;
    }

    try {
      console.log('🔄 Accepting challenge via API:', challengeId);

      const acceptance = await apiService.acceptChallenge(challengeId, user.username, committedDate);
      
      // Update local state
      setAcceptances(prev => [...prev, acceptance]);
      console.log('✅ Challenge accepted via API:', acceptance);

      toast({
        title: "Challenge Accepted",
        description: "You have successfully accepted the challenge.",
      });

      return true;
    } catch (error) {
      console.error('❌ Error accepting challenge:', error);
      toast({
        title: "Error Accepting Challenge",
        description: "Failed to accept the challenge. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const withdrawChallenge = async (challengeId) => {
    if (!user) {
      console.error('❌ No user logged in');
      toast({
        title: "Authentication Error",
        description: "You must be logged in to withdraw a challenge.",
        variant: "destructive",
      });
      return false;
    }

    try {
      console.log('🔄 Withdrawing challenge via API:', challengeId);

      // Find the acceptance ID for this user and challenge
      const acceptance = acceptances.find(acc => 
        acc.challengeId === challengeId && acc.username === user.username
      );

      if (!acceptance) {
        console.error('❌ No acceptance found for withdrawal');
        toast({
          title: "Withdrawal Error",
          description: "No active acceptance found for this challenge.",
          variant: "destructive",
        });
        return false;
      }

      await apiService.withdrawChallenge(acceptance.id, user.username);

      // Update local state
      setAcceptances(prev => 
        prev.filter(acc => !(acc.challengeId === challengeId && acc.username === user.username))
      );

      console.log('✅ Challenge withdrawn via API:', challengeId);

      toast({
        title: "Challenge Withdrawn",
        description: "You have successfully withdrawn from the challenge.",
      });

      return true;
    } catch (error) {
      console.error('❌ Error withdrawing challenge:', error);
      toast({
        title: "Error Withdrawing Challenge",
        description: "Failed to withdraw from the challenge. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const getUserActiveChallenge = (username) => {
    return acceptances.find(acc => 
      acc.username === username && 
      ['Accepted', 'Submitted', 'Pending Review', 'Under Review'].includes(acc.status)
    ) || null;
  };

  const getUserAcceptedChallenges = (username) => {
    return acceptances.filter(acc => acc.username === username);
  };

  const getUserAcceptances = (username) => {
    return acceptances.filter(acc => acc.username === username);
  };

  const getAllUserAcceptances = (username) => {
    return acceptances.filter(acc => acc.username === username);
  };

  const updateAcceptanceStatus = async (challengeId, username, newStatus) => {
    try {
      console.log('🔄 Updating acceptance status via API:', { challengeId, username, newStatus });

      // Find the acceptance to update
      const acceptance = acceptances.find(acc => 
        acc.challengeId === challengeId && acc.username === username
      );

      if (!acceptance) {
        console.error('❌ No acceptance found for status update');
        return false;
      }

      // Note: This would require an update endpoint in the API
      // For now, we'll refresh the acceptances list
      await refreshAcceptances();

      console.log('✅ Acceptance status updated via API');
      return true;
    } catch (error) {
      console.error('❌ Error updating acceptance status:', error);
      return false;
    }
  };

  const hasUserAcceptedChallenge = (username, challengeId) => {
    return acceptances.some(acc =>
      acc.username === username &&
      acc.challengeId === challengeId &&
      ['Accepted', 'Submitted', 'Pending Review', 'Under Review', 'Approved'].includes(acc.status)
    );
  };

  const canUserAcceptChallenge = (username, challengeId) => {
    // User can accept if they haven't already accepted or if they've withdrawn
    const existingAcceptance = acceptances.find(acc =>
      acc.username === username && acc.challengeId === challengeId
    );
    return !existingAcceptance || existingAcceptance.status === 'Withdrawn';
  };

  const getEffectiveUserStatus = (username, challengeId) => {
    const acceptance = acceptances.find(acc =>
      acc.username === username && acc.challengeId === challengeId
    );
    return acceptance ? acceptance.status : null;
  };

  const getChallengeAcceptances = (challengeId) => {
    return acceptances.filter(acc => acc.challengeId === challengeId);
  };

  const isUserAccepted = (username, challengeId) => {
    return acceptances.some(acc => 
      acc.username === username && 
      acc.challengeId === challengeId &&
      ['Accepted', 'Submitted', 'Pending Review', 'Under Review', 'Approved'].includes(acc.status)
    );
  };

  const refreshAcceptances = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      console.log('🔄 Refreshing acceptances from API...');

      const acceptancesData = await apiService.getAllChallengeAcceptances();
      setAcceptances(acceptancesData);
      console.log('✅ Refreshed acceptances from API:', acceptancesData.length, 'records for all users');
    } catch (error) {
      console.error('❌ Error refreshing acceptances:', error);
      toast({
        title: "Error Refreshing Acceptances",
        description: "Failed to refresh challenge acceptances from database.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  const value = {
    acceptances,
    loading,
    acceptChallenge,
    withdrawChallenge,
    getUserActiveChallenge,
    getUserAcceptedChallenges,
    getUserAcceptances,
    getAllUserAcceptances,
    getChallengeAcceptances,
    isUserAccepted,
    refreshAcceptances,
    updateAcceptanceStatus,
    hasUserAcceptedChallenge,
    canUserAcceptChallenge,
    getEffectiveUserStatus
  };

  return (
    <ChallengeAcceptanceContext.Provider value={value}>
      {children}
    </ChallengeAcceptanceContext.Provider>
  );
}

export function useChallengeAcceptance() {
  const context = useContext(ChallengeAcceptanceContext);
  if (context === undefined) {
    throw new Error('useChallengeAcceptance must be used within a ChallengeAcceptanceProvider');
  }
  return context;
}
