import type { UserRole } from '@/lib/firebase/types';

export type MembershipPlanId = 'standard' | 'essentials' | 'premium';

export type MembershipPlan = {
  id: MembershipPlanId;
  role: Exclude<UserRole, 'admin'>;
  priceUsdMonth: number;
  maxAssets: number;
  dailyValuations: number;
  dbSync: boolean;
};

/** `user` = Standart; plan roles map to paid tiers. */
export const MEMBERSHIP_PLANS: Record<MembershipPlanId, MembershipPlan> = {
  standard: {
    id: 'standard',
    role: 'user',
    priceUsdMonth: 1,
    maxAssets: 20,
    dailyValuations: 5,
    dbSync: true,
  },
  essentials: {
    id: 'essentials',
    role: 'userEssentials',
    priceUsdMonth: 2,
    maxAssets: 50,
    dailyValuations: 15,
    dbSync: true,
  },
  premium: {
    id: 'premium',
    role: 'userPremium',
    priceUsdMonth: 3.5,
    maxAssets: 100,
    dailyValuations: 20,
    dbSync: true,
  },
};

export const MEMBERSHIP_PLAN_LIST: MembershipPlan[] = [
  MEMBERSHIP_PLANS.standard,
  MEMBERSHIP_PLANS.essentials,
  MEMBERSHIP_PLANS.premium,
];

export const MEMBER_ROLES: ReadonlyArray<Exclude<UserRole, 'admin'>> = [
  'user',
  'userEssentials',
  'userPremium',
];

export function isMemberRole(role?: string | null): role is Exclude<UserRole, 'admin'> {
  return role === 'user' || role === 'userEssentials' || role === 'userPremium';
}

export function isValidUserRole(role?: string | null): role is UserRole {
  return role === 'admin' || isMemberRole(role);
}

export function planIdFromRole(role?: string | null): MembershipPlanId {
  if (role === 'userEssentials') return 'essentials';
  if (role === 'userPremium') return 'premium';
  return 'standard';
}

export function planFromRole(role?: string | null): MembershipPlan {
  return MEMBERSHIP_PLANS[planIdFromRole(role)];
}

/** Pending / guest accounts: 1 valuation per day. Admins: unlimited. */
export function dailyValuationLimitFor(
  role?: string | null,
  options?: { isAdmin?: boolean; isPendingOrGuest?: boolean }
): number {
  if (options?.isAdmin) return Number.POSITIVE_INFINITY;
  if (options?.isPendingOrGuest) return 1;
  return planFromRole(role).dailyValuations;
}

export function maxAssetsFor(
  role?: string | null,
  options?: { isAdmin?: boolean; isPendingOrGuest?: boolean; pendingMax?: number }
): number {
  if (options?.isAdmin) return Number.POSITIVE_INFINITY;
  if (options?.isPendingOrGuest) return options.pendingMax ?? 5;
  return planFromRole(role).maxAssets;
}

export function roleFromPlanId(planId: MembershipPlanId): Exclude<UserRole, 'admin'> {
  return MEMBERSHIP_PLANS[planId].role;
}

export function normalizeMemberRole(role?: string | null): Exclude<UserRole, 'admin'> {
  if (role === 'userEssentials' || role === 'userPremium') return role;
  return 'user';
}

/** Scheduled valuation reminders — Premium & Admin only. */
export function canUseScheduledValuationReminder(
  role?: string | null,
  options?: { isAdmin?: boolean }
): boolean {
  if (options?.isAdmin || role === 'admin') return true;
  return role === 'userPremium';
}
