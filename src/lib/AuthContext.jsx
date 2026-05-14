import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';

const AuthContext = createContext(null);

/* Default shape — every field always defined so UI never crashes on undefined */
const PROFILE_DEFAULTS = {
  id: null,
  first_name: '',
  last_name: '',
  phone: '',
  avatar_url: null,
  created_at: null,
  is_admin: false,
  date_of_birth: '',
  address: '',
  city: '',
  postcode: '',
};

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const sessionCountRef = useRef(0);
  
  // Track live user state for closures (like the auth listener) without triggering re-renders
  const userRef = useRef(user);
  useEffect(() => { userRef.current = user; }, [user]);

  /* ── fetchProfile ──────────────────────────────────────────────────────────
     Fetches the public.profiles row for userId.
     authUser is the full Supabase auth user object (optional) — used as a
     fallback source for is_admin if the DB query returns nothing (RLS block,
     missing row, network error, timeout).
     ─────────────────────────────────────────────────────────────────────── */
  const fetchProfile = async (userId, authUser = null) => {
    // app_metadata.is_admin is set by the service role (create-admin-user.mjs)
    // and cannot be faked by users. Check both app_metadata and user_metadata.
    const metaIsAdmin =
      authUser?.app_metadata?.is_admin === true ||
      authUser?.user_metadata?.is_admin === true;

    try {
      const { data, error } = await Promise.race([
        supabase
          .from('profiles')
          .select('id, first_name, last_name, phone, avatar_url, created_at, is_admin, date_of_birth, address, city, postcode')
          .eq('id', userId)
          .single(),
        new Promise((res) =>
          setTimeout(() => res({ data: null, error: { message: 'Profile fetch timed out after 6s' } }), 6000)
        ),
      ]);

      // ── Debug log: remove once confirmed working ──
      console.log('[fetchProfile] userId:', userId);
      console.log('[fetchProfile] DB data:', data);
      console.log('[fetchProfile] DB error:', error);
      console.log('[fetchProfile] meta is_admin:', metaIsAdmin);

      if (data) {
        // DB row returned — trust DB is_admin (coerced to strict boolean)
        const merged = {
          ...PROFILE_DEFAULTS,
          ...data,
          is_admin: data.is_admin === true,
        };
        console.log('[fetchProfile] resolved is_admin →', merged.is_admin, '(from DB)');
        setProfile(merged);
        return merged;
      }

      // DB returned nothing (RLS blocked read, row missing, or timed out).
      // Fall back to JWT user_metadata so admin login still works.
      console.warn('[fetchProfile] DB returned no data. Error:', error?.message, '— falling back to user_metadata');
      const stub = {
        ...PROFILE_DEFAULTS,
        id: userId,
        first_name: authUser?.user_metadata?.first_name || '',
        last_name:  authUser?.user_metadata?.last_name  || '',
        is_admin: metaIsAdmin,   // ← JWT-based fallback
      };
      console.log('[fetchProfile] stub is_admin →', stub.is_admin, '(from JWT metadata)');
      setProfile(stub);
      return stub;

    } catch (err) {
      console.error('[fetchProfile] caught error:', err?.message);
      const stub = {
        ...PROFILE_DEFAULTS,
        id: userId,
        is_admin: metaIsAdmin,   // ← JWT-based fallback
      };
      setProfile(stub);
      return stub;
    }
  };

  useEffect(() => {
    let mounted = true;

    /* ── 1. Load the initial session once ── */
    (async () => {
      try {
        const result = await Promise.race([
          supabase.auth.getSession(),
          new Promise((res) => setTimeout(() => res({ data: { session: null } }), 8000)),
        ]);
        const session = result?.data?.session;
        if (!mounted) return;

        setUser(session?.user ?? null);
        if (session?.user) {
          await fetchProfile(session.user.id, session.user);
        } else {
          setProfile(null);
        }
      } catch (_e) {
        if (!mounted) return;
        setUser(null);
        setProfile(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    /* ── 2. React to future auth changes ──
       Skip INITIAL_SESSION — getSession() above already handles it. */
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'INITIAL_SESSION') return;

        if (!session?.user) {
          setUser(null);
          setProfile(null);
          setLoading(false);
          return;
        }

        // SIGNED_IN / TOKEN_REFRESHED / USER_UPDATED
        // Supabase sometimes fires SIGNED_IN on tab-focus.
        // We use userRef to check if we ALREADY have a session. If so, this is a background refresh.
        const isBackgroundRefresh = !!userRef.current;

        if (event === 'SIGNED_IN' && !isBackgroundRefresh) {
          setLoading(true);
        }
        
        try {
          setUser(session.user);
          // Pass the full auth user so fetchProfile can use user_metadata fallback
          await fetchProfile(session.user.id, session.user);
        } finally {
          if (mounted && event === 'SIGNED_IN' && !isBackgroundRefresh) {
            setLoading(false);
          }
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── 3. Real-time profile sync (unique channel name per session) ── */
  useEffect(() => {
    if (!user?.id) return undefined;

    sessionCountRef.current += 1;
    const channelName = `profile-live-${user.id}-${sessionCountRef.current}`;

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
        async (payload) => {
          if (payload.eventType === 'DELETE') {
            setUser(null);
            setProfile(null);
            await supabase.auth.signOut();
            return;
          }
          await fetchProfile(user.id, user);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  /* signIn — 12-second timeout so a hung request shows an error, not a forever spinner */
  const signIn = async (email, password) => {
    try {
      const result = await Promise.race([
        supabase.auth.signInWithPassword({ email, password }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Sign-in timed out. Please check your connection and try again.')), 12000)
        ),
      ]);
      return { data: result.data, error: result.error };
    } catch (e) {
      return { data: null, error: { message: e.message } };
    }
  };

  /* signOut — clear state first so UI reacts instantly */
  const signOut = async () => {
    setUser(null);
    setProfile(null);
    setLoading(false);
    await supabase.auth.signOut();
  };

  const signUp = async (email, password, metadata = {}) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata },
    });
    return { data, error };
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, signOut, signUp }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
