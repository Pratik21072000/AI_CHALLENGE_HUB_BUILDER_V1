import { useState, useCallback } from 'react';
import { toast } from '@/hooks/use-toast';
import { apiService } from '@/services/api';

export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const executeApiCall = useCallback(async (apiFunction, successMessage = null, errorMessage = null) => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiFunction();
      
      if (successMessage) {
        toast({
          title: "Success",
          description: successMessage,
        });
      }
      
      return result;
    } catch (err) {
      const errorMsg = errorMessage || err.message || 'An error occurred';
      setError(errorMsg);
      
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
      
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    loading,
    error,
    executeApiCall,
    clearError,
  };
};

// Specific API hooks for different operations
export const useChallenges = () => {
  const { loading, error, executeApiCall, clearError } = useApi();
  const [challenges, setChallenges] = useState([]);

  const fetchChallenges = useCallback(async () => {
    const result = await executeApiCall(
      () => apiService.getChallenges(),
      null,
      'Failed to fetch challenges'
    );
    setChallenges(result);
    return result;
  }, [executeApiCall]);

  const createChallenge = useCallback(async (challengeData) => {
    const result = await executeApiCall(
      () => apiService.createChallenge(challengeData),
      'Challenge created successfully',
      'Failed to create challenge'
    );
    await fetchChallenges(); // Refresh the list
    return result;
  }, [executeApiCall, fetchChallenges]);

  const updateChallenge = useCallback(async (id, challengeData) => {
    const result = await executeApiCall(
      () => apiService.updateChallenge(id, challengeData),
      'Challenge updated successfully',
      'Failed to update challenge'
    );
    await fetchChallenges(); // Refresh the list
    return result;
  }, [executeApiCall, fetchChallenges]);

  const deleteChallenge = useCallback(async (id) => {
    await executeApiCall(
      () => apiService.deleteChallenge(id),
      'Challenge deleted successfully',
      'Failed to delete challenge'
    );
    await fetchChallenges(); // Refresh the list
  }, [executeApiCall, fetchChallenges]);

  return {
    challenges,
    loading,
    error,
    fetchChallenges,
    createChallenge,
    updateChallenge,
    deleteChallenge,
    clearError,
  };
};

export const useSubmissions = () => {
  const { loading, error, executeApiCall, clearError } = useApi();
  const [submissions, setSubmissions] = useState([]);

  const fetchSubmissions = useCallback(async () => {
    const result = await executeApiCall(
      () => apiService.getSubmissions(),
      null,
      'Failed to fetch submissions'
    );
    setSubmissions(result);
    return result;
  }, [executeApiCall]);

  const submitSolution = useCallback(async (submissionData) => {
    const result = await executeApiCall(
      () => apiService.submitSolution(submissionData),
      'Solution submitted successfully',
      'Failed to submit solution'
    );
    await fetchSubmissions(); // Refresh the list
    return result;
  }, [executeApiCall, fetchSubmissions]);

  const reviewSubmission = useCallback(async (submissionId, reviewData) => {
    const result = await executeApiCall(
      () => apiService.reviewSubmission(submissionId, reviewData),
      'Submission reviewed successfully',
      'Failed to review submission'
    );
    await fetchSubmissions(); // Refresh the list
    return result;
  }, [executeApiCall, fetchSubmissions]);

  return {
    submissions,
    loading,
    error,
    fetchSubmissions,
    submitSolution,
    reviewSubmission,
    clearError,
  };
};

export const useUsers = () => {
  const { loading, error, executeApiCall, clearError } = useApi();
  const [users, setUsers] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);

  const fetchUsers = useCallback(async () => {
    const result = await executeApiCall(
      () => apiService.getUsers(),
      null,
      'Failed to fetch users'
    );
    setUsers(result);
    return result;
  }, [executeApiCall]);

  const fetchLeaderboard = useCallback(async () => {
    const result = await executeApiCall(
      () => apiService.getLeaderboard(),
      null,
      'Failed to fetch leaderboard'
    );
    setLeaderboard(result);
    return result;
  }, [executeApiCall]);

  const createUser = useCallback(async (userData) => {
    const result = await executeApiCall(
      () => apiService.createUser(userData),
      'User created successfully',
      'Failed to create user'
    );
    await fetchUsers(); // Refresh the list
    return result;
  }, [executeApiCall, fetchUsers]);

  const updateUserPoints = useCallback(async (username, points, reason) => {
    const result = await executeApiCall(
      () => apiService.updateUserPoints(username, points, reason),
      'User points updated successfully',
      'Failed to update user points'
    );
    await fetchUsers(); // Refresh the list
    await fetchLeaderboard(); // Refresh leaderboard
    return result;
  }, [executeApiCall, fetchUsers, fetchLeaderboard]);

  return {
    users,
    leaderboard,
    loading,
    error,
    fetchUsers,
    fetchLeaderboard,
    createUser,
    updateUserPoints,
    clearError,
  };
};

export const useChallengeAcceptances = () => {
  const { loading, error, executeApiCall, clearError } = useApi();
  const [acceptances, setAcceptances] = useState([]);

  const fetchAcceptances = useCallback(async () => {
    const result = await executeApiCall(
      () => apiService.getAllChallengeAcceptances(),
      null,
      'Failed to fetch acceptances'
    );
    setAcceptances(result);
    return result;
  }, [executeApiCall]);

  const acceptChallenge = useCallback(async (challengeId, username, committedDate) => {
    const result = await executeApiCall(
      () => apiService.acceptChallenge(challengeId, username, committedDate),
      'Challenge accepted successfully',
      'Failed to accept challenge'
    );
    await fetchAcceptances(); // Refresh the list
    return result;
  }, [executeApiCall, fetchAcceptances]);

  const withdrawChallenge = useCallback(async (acceptanceId, username) => {
    await executeApiCall(
      () => apiService.withdrawChallenge(acceptanceId, username),
      'Challenge withdrawn successfully',
      'Failed to withdraw challenge'
    );
    await fetchAcceptances(); // Refresh the list
  }, [executeApiCall, fetchAcceptances]);

  return {
    acceptances,
    loading,
    error,
    fetchAcceptances,
    acceptChallenge,
    withdrawChallenge,
    clearError,
  };
};

export const useDemoData = () => {
  const { loading, error, executeApiCall, clearError } = useApi();

  const initDemoData = useCallback(async () => {
    await executeApiCall(
      () => apiService.initDemoData(),
      'Demo data initialized successfully',
      'Failed to initialize demo data'
    );
  }, [executeApiCall]);

  const clearDemoData = useCallback(async () => {
    await executeApiCall(
      () => apiService.clearDemoData(),
      'Demo data cleared successfully',
      'Failed to clear demo data'
    );
  }, [executeApiCall]);

  return {
    loading,
    error,
    initDemoData,
    clearDemoData,
    clearError,
  };
};
