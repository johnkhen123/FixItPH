import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { logAudit } from '../services/audit';
import { fetchAccountActive } from '../services/users';
import { GUEST_PROFILE, ROLES } from '../utils/constants';

const AuthContext = createContext(null);
const STORAGE_KEY = 'fixitph.session';
const PUBLIC_FIELDS = 'id, full_name, email, role';

// Tanging Staff at Admin lang ang may "session". Ang lahat ng iba ay Guest (Community Reporter).
const isPortalRole = (role) => role === ROLES.STAFF || role === ROLES.ADMIN;

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.id && isPortalRole(parsed.role)) return parsed;
    localStorage.removeItem(STORAGE_KEY); // lumang / hindi valid na session
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStored); // Staff / Admin lang
  const [initializing, setInitializing] = useState(() => !!readStored());

  // Sa pag-refresh: i-verify ang naka-save na Staff/Admin session sa database
  useEffect(() => {
    const stored = readStored();
    if (!stored) {
      setInitializing(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.from('users').select(PUBLIC_FIELDS).eq('id', stored.id).maybeSingle();
      if (cancelled) return;
      // Deactivated accounts (users.is_active = false) lose their session too.
      const active = data && isPortalRole(data.role) ? await fetchAccountActive(data.id) : null;
      if (cancelled) return;
      if (!error && (!data || !isPortalRole(data.role) || active === false)) {
        localStorage.removeItem(STORAGE_KEY); // nabura ang account, nagbago ang role, o deactivated
        setSession(null);
      } else if (data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        setSession(data);
      } // kapag may network error, gamitin muna ang naka-cache na session
      setInitializing(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Staff / Admin login. Ang password check ay nasa database function na fixitph_login.
  const login = useCallback(async (email, password) => {
    const { data, error } = await supabase.rpc('fixitph_login', {
      p_email: email.trim(),
      p_password: password,
    });
    if (error) throw new Error(error.message);
    const profile = Array.isArray(data) ? data[0] : data;
    // Dito lang dapat pumasok ang Staff at Admin — hindi ang Community Reporter account.
    if (!profile || !isPortalRole(profile.role)) {
      throw new Error('Invalid email or password. This login is for Maintenance Staff and Administrators only.');
    }
    // A deactivated account keeps its history but cannot sign in.
    if ((await fetchAccountActive(profile.id)) === false) {
      throw new Error('This account is deactivated. Ask an administrator to activate it again.');
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    setSession(profile);
    logAudit({ userId: profile.id, action: 'auth.login', entityType: 'user', entityId: profile.id });
    return profile;
  }, []);

  const logout = useCallback(() => {
    if (session) logAudit({ userId: session.id, action: 'auth.logout', entityType: 'user', entityId: session.id });
    localStorage.removeItem(STORAGE_KEY);
    setSession(null); // balik sa Guest / Community Reporter
  }, [session]);

  const value = useMemo(
    () => ({ user: session ?? GUEST_PROFILE, isGuest: !session, initializing, login, logout }),
    [session, initializing, login, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
