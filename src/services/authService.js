import { delay } from '@/lib/utils';
import { demoUser } from '@/data/mock';

/**
 * Mock auth service. Mirrors the Supabase Auth surface we will use
 * (signInWithPassword, signUp, signInWithOAuth, signOut, resetPasswordForEmail)
 * so swapping to `supabase.auth.*` later is a one-file change.
 */
const SESSION_KEY = 'cp-session';

function persist(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
}

export const authService = {
  getSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  },

  async signIn({ email, password }) {
    await delay(700);
    if (!email || !password) throw new Error('Email and password are required.');
    if (password.length < 6) throw new Error('Invalid email or password.');
    const existing = this.getSession();
    if (existing?.email === email) return persist(existing);
    return persist({ ...demoUser, email });
  },

  async signUp({ fullName, email, password }) {
    await delay(900);
    if (password.length < 8) throw new Error('Password must be at least 8 characters.');
    return persist({
      ...demoUser,
      id: `u_${Date.now()}`,
      fullName,
      email,
      headline: '',
      summary: '',
      skills: [],
      onboardingCompleted: false,
      createdAt: new Date().toISOString(),
    });
  },

  async signInWithProvider(provider) {
    await delay(800);
    return persist({ ...demoUser, authProvider: provider });
  },

  async resetPassword(email) {
    await delay(800);
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address.');
    return true;
  },

  async updateUser(patch) {
    await delay(300);
    const next = { ...this.getSession(), ...patch };
    return persist(next);
  },

  async signOut() {
    await delay(200);
    localStorage.removeItem(SESSION_KEY);
  },
};
