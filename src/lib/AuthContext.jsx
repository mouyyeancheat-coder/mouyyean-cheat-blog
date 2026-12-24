import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getCurrentProfile } from './api';
import { isSupabaseConfigured, supabase } from './supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error('Failed to restore session:', error.message);
          setSession(null);
        } else {
          setSession(data?.session || null);
        }
        setAuthLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error('Session lookup error:', err);
        setSession(null);
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession || null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id || null;

  useEffect(() => {
    let active = true;

    if (!userId) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    getCurrentProfile(userId)
      .then((data) => {
        if (!active) return;
        setProfile(data || null);
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to load profile:', err.message);
        setProfile(null);
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const signIn = useCallback(async (email, password) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
      );
    }

    const cleanEmail = String(email || '').trim();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) {
      throw new Error(error.message || 'Invalid email or password.');
    }

    const nextProfile = await getCurrentProfile(data.user?.id);
    setSession(data.session);
    setProfile(nextProfile);
    return { user: data.user, profile: nextProfile };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message || 'Failed to sign out.');
    }
    setSession(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null);
      return null;
    }
    const nextProfile = await getCurrentProfile(userId);
    setProfile(nextProfile);
    return nextProfile;
  }, [userId]);

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      profile,
      isAdmin: Boolean(profile?.is_admin),
      loading: authLoading || profileLoading,
      signIn,
      signOut,
      refreshProfile,
    }),
    [session, profile, authLoading, profileLoading, signIn, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
