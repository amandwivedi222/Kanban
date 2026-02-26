export interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'user';
  tenantId: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}