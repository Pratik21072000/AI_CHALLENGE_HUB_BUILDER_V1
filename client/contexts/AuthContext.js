import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService } from '../services/api.js';

// User role constants
export const USER_ROLES = {
  EMPLOYEE: 'Employee',
  MANAGEMENT: 'Management'
};

const AuthContext = createContext(undefined);

// Mock user credentials for demo
const MOCK_USERS = {
  'employee01': {
    password: 'pass123',
    role: USER_ROLES.EMPLOYEE,
    displayName: 'John Doe',
    department: 'Engineering'
  },
  'employee02': {
    password: 'pass234',
    role: USER_ROLES.EMPLOYEE,
    displayName: 'Lisa Thompson',
    department: 'Design'
  },
  'employee03': {
    password: 'pass345',
    role: USER_ROLES.EMPLOYEE,
    displayName: 'Mike Chen',
    department: 'Product'
  },
  'manager01': {
    password: 'admin456',
    role: USER_ROLES.MANAGEMENT,
    displayName: 'Sarah Wilson',
    department: 'Management'
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing session on app load
  useEffect(() => {
    const storedUser = localStorage.getItem('challengeHub_user');
    console.log('🔍 AuthContext: Checking stored user:', storedUser ? 'Found' : 'Not found');
    if (storedUser) {
      try {
        const userData = JSON.parse(storedUser);
        setUser(userData);
        console.log('✅ AuthContext: User restored:', userData.username, userData.role);
      } catch (error) {
        console.error('❌ AuthContext: Failed to parse stored user:', error);
        localStorage.removeItem('challengeHub_user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (username, password) => {
    setIsLoading(true);
    
    try {
      // For demo purposes, use mock authentication
      // In production, this would call the backend API
      const mockUser = MOCK_USERS[username];
      
      if (mockUser && mockUser.password === password) {
        const userData = {
          username,
          role: mockUser.role,
          displayName: mockUser.displayName,
          department: mockUser.department
        };
        
        // Create or update user in backend
        try {
          await apiService.createUser({
            username,
            name: mockUser.displayName,
            email: `${username}@company.com`,
            department: mockUser.department
          });
        } catch (error) {
          console.warn('Failed to sync user with backend:', error);
        }
        
        setUser(userData);
        localStorage.setItem('challengeHub_user', JSON.stringify(userData));
        setIsLoading(false);
        return true;
      }
      
      setIsLoading(false);
      return false;
    } catch (error) {
      console.error('Login error:', error);
      setIsLoading(false);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('challengeHub_user');
  };

  const hasAccess = (requiredRole) => {
    if (!user) return false;
    if (!requiredRole) return true;
    
    // Management has access to everything, Employee has limited access
    if (user.role === USER_ROLES.MANAGEMENT) return true;
    return user.role === requiredRole;
  };

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    hasAccess
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
