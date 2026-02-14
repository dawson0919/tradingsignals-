import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { fetchUserTier } from '../lib/tradingService';
import type { Tier } from '../types/trading';

const ADMIN_EMAIL = 'nbamoment@gmail.com';

interface Profile {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  is_admin: boolean;
  points: number;
  last_login_date: string | null;
  login_streak: number;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  userTier: Tier;
  canClaimDailyReward: boolean;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  claimDailyReward: () => Promise<{ success: boolean; message: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [userTier, setUserTier] = useState<Tier>('basic');
  const [canClaimDailyReward, setCanClaimDailyReward] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id, session.user.email);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadProfile(session.user.id, session.user.email);
        } else {
          setProfile(null);
          setUserTier('basic');
          setLoading(false);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string, email?: string | null) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;

      // Auto-set admin for nbamoment@gmail.com
      const isAdminEmail = (email || data?.email || '').toLowerCase() === ADMIN_EMAIL;
      if (data && isAdminEmail && !data.is_admin) {
        await supabase
          .from('profiles')
          .update({ is_admin: true })
          .eq('id', userId);
        data.is_admin = true;
      }

      setProfile(data);

      if (data) {
        const today = new Date().toISOString().split('T')[0];
        const lastLogin = data.last_login_date;
        setCanClaimDailyReward(!lastLogin || lastLogin !== today);
      }

      try {
        const tier = await fetchUserTier(userId);
        setUserTier(tier);
      } catch {
        setUserTier('basic');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;

    if (data.user) {
      const isAdmin = email.toLowerCase() === ADMIN_EMAIL;
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: data.user.id,
          email: data.user.email!,
          display_name: displayName,
          is_admin: isAdmin,
        });

      if (profileError) throw profileError;
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user.id, user.email);
    }
  };

  const claimDailyReward = async (): Promise<{ success: boolean; message: string }> => {
    if (!user) {
      return { success: false, message: '請先登入' };
    }

    try {
      const { data, error } = await supabase.rpc('claim_daily_reward', {
        p_user_id: user.id,
      });

      if (error) throw error;

      const result = data as {
        success: boolean;
        error?: string;
        points_earned?: number;
        new_balance?: number;
        login_streak?: number;
      };

      if (!result.success) {
        return { success: false, message: result.error || '領取失敗' };
      }

      await refreshProfile();
      setCanClaimDailyReward(false);

      return {
        success: true,
        message: `成功領取 ${result.points_earned} 點數！連續登入 ${result.login_streak} 天`,
      };
    } catch (error: any) {
      console.error('Error claiming daily reward:', error);
      return { success: false, message: error.message || '領取失敗，請重試' };
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, session, loading, userTier, canClaimDailyReward, signUp, signIn, signOut, refreshProfile, claimDailyReward }}>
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
