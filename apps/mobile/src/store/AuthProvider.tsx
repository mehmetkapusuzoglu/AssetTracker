import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {doc, onSnapshot, serverTimestamp, updateDoc} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
  USERS_COLLECTION,
} from '@/services/firebase';
import {loadProfileViaApi, upsertProfileViaApi, deleteAccountViaApi} from '@/services/auth-api';
import {setAuthTokenGetter} from '@/services/client';
import {STORAGE_KEYS} from '@/config';
import type {UserProfile, UserRole, UserStatus} from '@/types';
import {isSameCalendarDay} from '@/types';
import type {MembershipPlanId} from '@/utils/membership';
import {roleFromPlanId} from '@/utils/membership';
import {hydrateValuationReminderFromProfile, syncValuationReminderFromProfile} from '@/services/valuation-reminder';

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
    planId?: MembershipPlanId,
  ) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  markPriceRefreshed: (count?: number) => Promise<void>;
  getIdToken: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const CONFIG_ERROR =
  'Firebase yapılandırılmamış. apps/mobile/src/config.ts dosyasını doldurun.';

function mapProfile(uid: string, data: Record<string, unknown>): UserProfile {
  return {
    uid,
    email: String(data.email || ''),
    displayName: String(data.displayName || ''),
    role: (data.role as UserRole) || 'user',
    status: (data.status as UserStatus) || 'pending',
    createdAt:
      typeof data.createdAt === 'string'
        ? data.createdAt
        : (data.createdAt as {toDate?: () => Date})?.toDate?.()?.toISOString?.(),
    updatedAt:
      typeof data.updatedAt === 'string'
        ? data.updatedAt
        : (data.updatedAt as {toDate?: () => Date})?.toDate?.()?.toISOString?.(),
    lastPriceRefreshAt:
      typeof data.lastPriceRefreshAt === 'string'
        ? data.lastPriceRefreshAt
        : data.lastPriceRefreshAt
          ? (data.lastPriceRefreshAt as {toDate?: () => Date})
              ?.toDate?.()
              ?.toISOString?.() ?? null
          : null,
    priceRefreshCount:
      typeof data.priceRefreshCount === 'number' &&
      Number.isFinite(data.priceRefreshCount)
        ? data.priceRefreshCount
        : null,
  };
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

let pendingSignupRole: UserRole | null = null;

export function AuthProvider({children}: {children: React.ReactNode}) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(configured);

  const getIdToken = useCallback(async () => {
    if (user) {
      return user.getIdToken();
    }
    if (!isFirebaseConfigured()) return null;
    const current = getFirebaseAuth().currentUser;
    if (current) {
      return current.getIdToken();
    }
    return AsyncStorage.getItem(STORAGE_KEYS.authToken);
  }, [user]);

  useEffect(() => {
    setAuthTokenGetter(async () => {
      if (user) {
        const token = await user.getIdToken();
        await AsyncStorage.setItem(STORAGE_KEYS.authToken, token);
        return token;
      }
      return AsyncStorage.getItem(STORAGE_KEYS.authToken);
    });
    return () => setAuthTokenGetter(null);
  }, [user]);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    let unsubProfile: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async nextUser => {
      unsubProfile?.();
      unsubProfile = undefined;
      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        await AsyncStorage.removeItem(STORAGE_KEYS.authToken);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const token = await nextUser.getIdToken();
        await AsyncStorage.setItem(STORAGE_KEYS.authToken, token);

        const signupRole = pendingSignupRole;
        let nextProfile: UserProfile | null = null;

        if (signupRole) {
          nextProfile = await upsertProfileViaApi(token, {
            displayName: nextUser.displayName || '',
            role: signupRole,
          });
        } else {
          const loaded = await loadProfileViaApi(token);
          if (loaded?.exists) {
            nextProfile = loaded.profile;
          } else {
            nextProfile = await upsertProfileViaApi(token, {
              displayName: nextUser.displayName || '',
            });
          }
        }

        nextProfile =
          nextProfile ||
          (await loadProfileViaApi(token))?.profile ||
          (await buildFallbackProfile(nextUser));
        setProfile(nextProfile);
        setLoading(false);
        void syncValuationReminderFromProfile(nextProfile.lastPriceRefreshAt);
        void hydrateValuationReminderFromProfile(nextProfile.valuationReminder);

        try {
          const ref = doc(getFirebaseDb(), USERS_COLLECTION, nextUser.uid);
          unsubProfile = onSnapshot(
            ref,
            snap => {
              if (snap.exists()) {
                const mapped = mapProfile(
                  nextUser.uid,
                  snap.data() as Record<string, unknown>,
                );
                setProfile(mapped);
                void syncValuationReminderFromProfile(mapped.lastPriceRefreshAt);
                void hydrateValuationReminderFromProfile(mapped.valuationReminder);
              }
            },
            () => undefined,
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
    async (
      email: string,
      password: string,
      displayName: string,
      planId: MembershipPlanId = 'standard',
    ) => {
      if (!isFirebaseConfigured()) throw new Error(CONFIG_ERROR);
      const auth = getFirebaseAuth();
      const role = roleFromPlanId(planId);
      pendingSignupRole = role;
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        const name = displayName.trim();
        if (name) {
          await updateProfile(cred.user, {displayName: name});
        }
        const token = await cred.user.getIdToken();
        const nextProfile = await upsertProfileViaApi(token, {
          displayName: name,
          role,
        });
        if (!nextProfile) {
          throw new Error('Failed to save user profile');
        }
        setProfile(nextProfile);
      } finally {
        pendingSignupRole = null;
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (!isFirebaseConfigured()) return;
    await firebaseSignOut(getFirebaseAuth());
    setProfile(null);
    await AsyncStorage.removeItem(STORAGE_KEYS.authToken);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!isFirebaseConfigured()) throw new Error(CONFIG_ERROR);
    const auth = getFirebaseAuth();
    const current = auth.currentUser;
    if (!current) throw new Error('Not signed in');

    const token = await current.getIdToken();
    const ok = await deleteAccountViaApi(token);
    if (!ok) {
      throw new Error('Failed to delete account');
    }

    setProfile(null);
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.authToken,
      STORAGE_KEYS.portfolioAssets,
      STORAGE_KEYS.activityLog,
      STORAGE_KEYS.guestPriceRefresh,
      STORAGE_KEYS.lastValuationDate,
    ]);

    try {
      await firebaseSignOut(auth);
    } catch {
      // Auth user may already be deleted server-side
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user || !isFirebaseConfigured()) return;
    const token = await user.getIdToken();
    const apiProfile = await loadProfileViaApi(token);
    if (apiProfile) setProfile(apiProfile.profile);
  }, [user]);

  const markPriceRefreshed = useCallback(
    async (count = 1) => {
      if (!user || !isFirebaseConfigured()) return;
      const increment = Math.max(1, Math.floor(count));
      const now = new Date().toISOString();
      const sameDay = isSameCalendarDay(profile?.lastPriceRefreshAt);
      const nextCount = sameDay
        ? (profile?.priceRefreshCount ?? 0) + increment
        : increment;
      try {
        await updateDoc(doc(getFirebaseDb(), USERS_COLLECTION, user.uid), {
          lastPriceRefreshAt: now,
          priceRefreshCount: nextCount,
          updatedAt: serverTimestamp(),
        });
        setProfile(prev =>
          prev
            ? {...prev, lastPriceRefreshAt: now, priceRefreshCount: nextCount}
            : prev,
        );
      } catch {
        const token = await user.getIdToken();
        await upsertProfileViaApi(token, {
          displayName: user.displayName || '',
          lastPriceRefreshAt: now,
          priceRefreshCount: nextCount,
        });
        await refreshProfile();
      }
    },
    [user, profile, refreshProfile],
  );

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
      deleteAccount,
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
    deleteAccount,
    refreshProfile,
    markPriceRefreshed,
    getIdToken,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
