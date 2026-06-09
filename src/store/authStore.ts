import { create } from 'zustand';
import { User, onAuthStateChanged, Unsubscribe } from 'firebase/auth';
import { auth } from '../config/firebase';

interface AuthState {
  user: User | null;
  initialized: boolean;

  listenToAuthState: () => Unsubscribe;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  initialized: false,

  listenToAuthState: () => {
    return onAuthStateChanged(auth, (user) => {
      set({ user, initialized: true });
    });
  },

  setUser: (user) => set({ user }),
}));
