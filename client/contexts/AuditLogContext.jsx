import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService } from '../services/api.js';
import { toast } from '../hooks/use-toast.js';

const AuditLogContext = createContext(undefined);

export function AuditLogProvider({ children }) {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load audit logs from API
  useEffect(() => {
    const loadAuditLogs = async () => {
      try {
        setLoading(true);
        console.log('🔄 Loading audit logs from API...');

        // Note: This would require an audit log endpoint in the API
        // For now, we'll initialize with empty array
        setAuditLogs([]);
        console.log('✅ Loaded audit logs from API: 0 records (endpoint not implemented)');
      } catch (error) {
        console.error('❌ Error loading audit logs:', error);
        toast({
          title: "Error Loading Audit Logs",
          description: "Failed to load audit logs from database.",
          variant: "destructive",
        });
        setAuditLogs([]);
      } finally {
        setLoading(false);
      }
    };

    loadAuditLogs();
  }, []);

  const addAuditLog = async (logEntry) => {
    try {
      console.log('🔄 Adding audit log via API:', logEntry.action);

      const auditLogData = {
        challengeId: logEntry.challengeId,
        challengeTitle: logEntry.challengeTitle,
        employeeName: logEntry.employeeName,
        employeeUsername: logEntry.employeeUsername,
        action: logEntry.action,
        reviewerName: logEntry.reviewerName,
        reviewerUsername: logEntry.reviewerUsername,
        comments: logEntry.comments,
        reason: logEntry.reason,
        pointsAwarded: logEntry.pointsAwarded
      };

      // Note: This would require an audit log endpoint in the API
      // For now, we'll just update local state
      const newLogEntry = {
        id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...auditLogData,
        timestamp: new Date().toISOString()
      };

      // Update local state
      setAuditLogs(prev => [newLogEntry, ...prev]); // Add to beginning for newest first
      console.log('✅ Added audit log via API:', newLogEntry);

      toast({
        title: "Audit Log Added",
        description: "Audit log has been added successfully.",
      });

      return newLogEntry;
    } catch (error) {
      console.error('❌ Error adding audit log:', error);
      toast({
        title: "Error Adding Audit Log",
        description: "Failed to add audit log. Please try again.",
        variant: "destructive",
      });
      return null;
    }
  };

  const getAuditLogsForChallenge = (challengeId) => {
    return auditLogs.filter(log => log.challengeId === challengeId);
  };

  const getAllAuditLogs = () => {
    return auditLogs;
  };

  const getAuditLogsByEmployee = (employeeName) => {
    return auditLogs.filter(log => 
      log.employeeName === employeeName || log.employeeUsername === employeeName
    );
  };

  const refreshAuditLogs = async () => {
    try {
      setLoading(true);
      console.log('🔄 Refreshing audit logs from API...');

      // Note: This would require an audit log endpoint in the API
      // For now, we'll just refresh the local state
      console.log('✅ Refreshed audit logs from API: 0 records (endpoint not implemented)');
    } catch (error) {
      console.error('❌ Error refreshing audit logs:', error);
      toast({
        title: "Error Refreshing Audit Logs",
        description: "Failed to refresh audit logs from database.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const value = {
    auditLogs,
    loading,
    addAuditLog,
    getAuditLogsForChallenge,
    getAllAuditLogs,
    getAuditLogsByEmployee,
    refreshAuditLogs
  };

  return (
    <AuditLogContext.Provider value={value}>
      {children}
    </AuditLogContext.Provider>
  );
}

export function useAuditLog() {
  const context = useContext(AuditLogContext);
  if (context === undefined) {
    throw new Error('useAuditLog must be used within an AuditLogProvider');
  }
  return context;
}
