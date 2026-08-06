'use client';

import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
  USERS_COLLECTION,
} from './firebase/client';
import type { UserProfile, UserRole, UserStatus } from './firebase/types';
import { isSameCalendarDay } from './firebase/types';
import type { MembershipPlanId } from './membership';
import { roleFromPlanId } from './membership';

type AuthContextValue = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  isAdmin: boolean;
  isApproved: boolean;
  isPending: boolean;
  isRejected: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
    planId?: MembershipPlanId
  ) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  markPriceRefreshed: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const CONFIG_ERROR =
  'Firebase yapılandırılmamış. apps/web/.env.local dosyasını doldurup sunucuyu yeniden başlatın. (FIREBASE_SETUP.md)';

function mapProfile(uid: string, data: Record<string, unknown>): UserProfile {
  return {
    uid,
    email: String(data.email || ''),
    displayName: String(data.displayName || ''),
    role: (data.role as UserRole) || 'user',
    status: (data.status as UserStatus) || 'pending',
    createdAt: data.createdAt
      ? typeof data.createdAt === 'string'
        ? data.createdAt
        : (data.createdAt as { toDate?: () => Date })?.toDate?.()?.toISOString?.()
      : undefined,
    updatedAt: data.updatedAt
      ? typeof data.updatedAt === 'string'
        ? data.updatedAt
        : (data.updatedAt as { toDate?: () => Date })?.toDate?.()?.toISOString?.()
      : undefined,
    lastPriceRefreshAt:
      typeof data.lastPriceRefreshAt === 'string'
        ? data.lastPriceRefreshAt
        : data.lastPriceRefreshAt
          ? (data.lastPriceRefreshAt as { toDate?: () => Date })?.toDate?.()?.toISOString?.() ?? null
          : null,
    priceRefreshCount:
      typeof data.priceRefreshCount === 'number' && Number.isFinite(data.priceRefreshCount)
        ? data.priceRefreshCount
        : null,
  };
}

async function loadProfileViaApi(user: User): Promise<{ profile: UserProfile; exists: boolean } | null> {
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/auth/profile', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.profile) return null;
    return {
      profile: data.profile as UserProfile,
      exists: data.exists !== false,
    };
  } catch {
    return null;
  }
}

async function upsertProfileViaApi(
  user: User,
  displayName?: string,
  role?: UserRole
): Promise<UserProfile | null> {
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/auth/profile', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        displayName: displayName || user.displayName || '',
        ...(role && role !== 'admin' ? { role } : {}),
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.profile as UserProfile) || null;
  } catch {
    return null;
  }
}

async function buildFallbackProfile(user: User): Promise<UserProfile> {
  let isAdminClaim = false;
  try {
    const token = await user.getIdTokenResult();
    isAdminClaim = token.claims.admin === true;
  } catch {
    isAdminClaim = false;
  }
  return {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || '',
    role: isAdminClaim ? 'admin' : 'user',
    status: isAdminClaim ? 'approved' : 'pending',
    lastPriceRefreshAt: null,
  };
}

/** Set during signup so onAuthStateChanged race does not create a default `user` role first. */
let pendingSignupRole: UserRole | null = null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    let unsubProfile: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      unsubProfile?.();
      unsubProfile = undefined;
      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const signupRole = pendingSignupRole;
        let nextProfile: UserProfile | null = null;

        if (signupRole) {
          // Registration: always persist chosen plan role (wins against race)
          nextProfile = await upsertProfileViaApi(
            nextUser,
            nextUser.displayName || '',
            signupRole
          );
        } else {
          const loaded = await loadProfileViaApi(nextUser);
          if (loaded?.exists) {
            nextProfile = loaded.profile;
          } else {
            // Returning session / first login without a doc: create default member profile
            nextProfile = await upsertProfileViaApi(nextUser);
          }
        }

        nextProfile =
          nextProfile ||
          (await loadProfileViaApi(nextUser))?.profile ||
          (await buildFallbackProfile(nextUser));
        setProfile(nextProfile);
        setLoading(false);

        // Optional live updates when client rules allow
        try {
          const db = getFirebaseDb();
          const ref = doc(db, USERS_COLLECTION, nextUser.uid);
          unsubProfile = onSnapshot(
            ref,
            (snap) => {
              if (snap.exists()) {
                setProfile(mapProfile(nextUser.uid, snap.data() as Record<string, unknown>));
              }
            },
            () => {
              // Ignore permission errors; API profile already set
            }
          );
        } catch {
          // ignore
        }
      } catch (error) {
        console.error('Auth profile sync failed:', error);
        setProfile(await buildFallbackProfile(nextUser));
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      unsubProfile?.();
    };
  }, [configured]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isFirebaseConfigured()) throw new Error(CONFIG_ERROR);
    await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string, planId: MembershipPlanId = 'standard') => {
      if (!isFirebaseConfigured()) throw new Error(CONFIG_ERROR);
      const auth = getFirebaseAuth();
      const role = roleFromPlanId(planId);
      pendingSignupRole = role;
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const name = displayName.trim();
        if (name) {
          await updateProfile(cred.user, { displayName: name });
        }
        const profile = await upsertProfileViaApi(cred.user, name, role);
        if (!profile) {
          throw new Error('Failed to save user profile');
        }
        setProfile(profile);
      } finally {
        pendingSignupRole = null;
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!isFirebaseConfigured()) return;
    await firebaseSignOut(getFirebaseAuth());
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user || !isFirebaseConfigured()) return;
    const apiProfile = await loadProfileViaApi(user);
    if (apiProfile) setProfile(apiProfile);
  }, [user]);

  const markPriceRefreshed = useCallback(async () => {
    if (!user || !isFirebaseConfigured()) return;
    const now = new Date().toISOString();
    const sameDay = isSameCalendarDay(profile?.lastPriceRefreshAt);
    const nextCount = sameDay ? (profile?.priceRefreshCount ?? 0) + 1 : 1;
    try {
      await updateDoc(doc(getFirebaseDb(), USERS_COLLECTION, user.uid), {
        lastPriceRefreshAt: now,
        priceRefreshCount: nextCount,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) =>
        prev
          ? { ...prev, lastPriceRefreshAt: now, priceRefreshCount: nextCount }
          : prev
      );
      return;
    } catch {
      // Client rules may deny; persist via admin API merge
      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/auth/profile', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            displayName: user.displayName || '',
            lastPriceRefreshAt: now,
            priceRefreshCount: nextCount,
          }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.profile) {
            setProfile(data.profile as UserProfile);
            return;
          }
        }
      } catch {
        // ignore
      }
    }
    await refreshProfile();
  }, [user, profile, refreshProfile]);

  const getIdToken = useCallback(async () => {
    if (!user) return null;
    return user.getIdToken();
  }, [user]);

  const value = useMemo<AuthContextValue>(() => {
    const role = profile?.role;
    const status = profile?.status;
    const isAdmin = role === 'admin';
    return {
      user,
      profile,
      loading,
      configured,
      isAdmin,
      isApproved: isAdmin || status === 'approved',
      isPending: !isAdmin && status === 'pending',
      isRejected: !isAdmin && status === 'rejected',
      signIn,
      signUp,
      signOut,
      refreshProfile,
      markPriceRefreshed,
      getIdToken,
    };
  }, [
    user,
    profile,
    loading,
    configured,
    signIn,
    signUp,
    signOut,
    refreshProfile,
    markPriceRefreshed,
    getIdToken,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
