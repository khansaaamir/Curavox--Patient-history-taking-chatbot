import { User } from './types';

// Mock users for demo
const DEMO_USERS: User[] = [
  {
    id: '1',
    email: 'receptionist@curavox.com',
    role: 'receptionist',
    name: 'Sarah Johnson'
  },
  {
    id: '2',
    email: 'doctor@curavox.com',
    role: 'doctor',
    name: 'Dr. Michael Chen'
  },
  {
    id: '3',
    email: 'admin@curavox.com',
    role: 'admin',
    name: 'Admin User'
  }
];

export const login = (email: string, password: string): User | null => {
  // Simple demo authentication - password is always 'demo123'
  if (password !== 'demo123') return null;
  
  const user = DEMO_USERS.find(u => u.email === email);
  if (user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
    return user;
  }
  return null;
};

export const logout = (): void => {
  localStorage.removeItem('currentUser');
};

export const getCurrentUser = (): User | null => {
  const userStr = localStorage.getItem('currentUser');
  return userStr ? JSON.parse(userStr) : null;
};

export const isAuthenticated = (): boolean => {
  return getCurrentUser() !== null;
};

export const hasRole = (role: string): boolean => {
  const user = getCurrentUser();
  return user?.role === role;
};