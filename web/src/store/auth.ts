import { create } from 'zustand';
import { AuthUser } from '../api/types';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setAuth: (token: string, user: AuthUser) => void;
  logout: () => void;
  hasPermission: (code: string) => boolean;
}

function loadUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem('mdm_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export const useAuth = create<AuthState>((set, get) => ({
  token: localStorage.getItem('mdm_token'),
  user: loadUser(),
  setAuth: (token, user) => {
    localStorage.setItem('mdm_token', token);
    localStorage.setItem('mdm_user', JSON.stringify(user));
    set({ token, user });
  },
  logout: () => {
    localStorage.removeItem('mdm_token');
    localStorage.removeItem('mdm_user');
    set({ token: null, user: null });
  },
  hasPermission: (code) => {
    const u = get().user;
    if (!u) return false;
    if (u.role === 'SUPER_ADMIN') return true;
    return u.permissions.includes(code);
  },
}));
