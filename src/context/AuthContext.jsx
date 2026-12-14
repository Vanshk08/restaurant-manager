import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { RESTAURANT_INFO } from '../data/initialData';

const AuthContext = createContext(null);

function buildFallbackProfile(user) {
  const meta = user?.user_metadata || {};
  return {
    managerName: meta.full_name || user?.email?.split('@')[0] || 'Manager',
    name: meta.restaurant_name || RESTAURANT_INFO.name,
    subtitle: RESTAURANT_INFO.subtitle,
    address: '',
    phone: '',
    gstin: '',
    fssai: '',
  };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [restaurantProfile, setRestaurantProfile] = useState(RESTAURANT_INFO);

  const loadRestaurantProfile = useCallback(async (authUser) => {
    if (!supabase || !authUser) {
      setRestaurantProfile(RESTAURANT_INFO);
      return;
    }

    const fallback = buildFallbackProfile(authUser);

    try {
      const { data, error } = await supabase
        .from('restaurant_profiles')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (error) {
        setRestaurantProfile(fallback);
        return;
      }

      if (data) {
        setRestaurantProfile({
          managerName: data.manager_name || fallback.managerName,
          name: data.restaurant_name || fallback.name,
          subtitle: data.subtitle || fallback.subtitle,
          address: data.address || '',
          phone: data.phone || '',
          gstin: data.gstin || '',
          fssai: data.fssai || '',
        });
      } else {
        // First sign-in: seed profile row from auth metadata
        const { error: upsertErr } = await supabase.from('restaurant_profiles').upsert({
          user_id: authUser.id,
          manager_name: fallback.managerName,
          restaurant_name: fallback.name,
          subtitle: fallback.subtitle,
        });
        if (upsertErr) {
          console.warn('Could not initialize restaurant_profiles row:', upsertErr.message);
        }
        setRestaurantProfile(fallback);
      }
    } catch {
      setRestaurantProfile(fallback);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const nextSession = data?.session || null;
      setSession(nextSession);
      setUser(nextSession?.user || null);
      if (nextSession?.user) {
        loadRestaurantProfile(nextSession.user);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession || null);
      setUser(nextSession?.user || null);
      if (nextSession?.user) {
        loadRestaurantProfile(nextSession.user);
      } else {
        setRestaurantProfile(RESTAURANT_INFO);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadRestaurantProfile]);

  const signIn = useCallback(async (email, password) => {
    if (!supabase) {
      return { error: new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.') };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return { data, error };
  }, []);

  const signUp = useCallback(async ({ email, password, fullName, restaurantName }) => {
    if (!supabase) {
      return { error: new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.') };
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim() || 'Manager',
          restaurant_name: restaurantName.trim() || 'BiteFlow',
        },
      },
    });
    return { data, error };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  const updateRestaurantProfile = useCallback(
    async (updates) => {
      if (!supabase || !user) return { error: new Error('Not authenticated') };
      const merged = {
        ...restaurantProfile,
        ...updates,
      };
      const { error } = await supabase.from('restaurant_profiles').upsert({
        user_id: user.id,
        manager_name: merged.managerName || 'Manager',
        restaurant_name: merged.name || 'BiteFlow',
        subtitle: merged.subtitle || '',
        address: merged.address || '',
        phone: merged.phone || '',
        gstin: merged.gstin || '',
        fssai: merged.fssai || '',
        updated_at: new Date().toISOString(),
      });
      if (!error) {
        setRestaurantProfile(merged);
      }
      return { error };
    },
    [user, restaurantProfile]
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        isConfigured: isSupabaseConfigured,
        restaurantProfile,
        signIn,
        signUp,
        signOut,
        updateRestaurantProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
