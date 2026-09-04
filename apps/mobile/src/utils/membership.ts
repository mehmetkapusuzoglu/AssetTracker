import type {UserRole, MembershipPlanId, MembershipPlan} from '@/types';

export type {MembershipPlanId, MembershipPlan};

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

export function isMemberRole(
  role?: string | null,
): role is Exclude<UserRole, 'admin'> {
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

export function dailyValuationLimitFor(
  role?: string | null,
  options?: {isAdmin?: boolean; isPendingOrGuest?: boolean},
): number {
  if (options?.isAdmin) return Number.POSITIVE_INFINITY;
  if (options?.isPendingOrGuest) return 1;
  return planFromRole(role).dailyValuations;
}

export function maxAssetsFor(
  role?: string | null,
  options?: {
    isAdmin?: boolean;
    isPendingOrGuest?: boolean;
    pendingMax?: number;
  },
): number {
  if (options?.isAdmin) return Number.POSITIVE_INFINITY;
  if (options?.isPendingOrGuest) return options.pendingMax ?? 5;
  return planFromRole(role).maxAssets;
}

export function roleFromPlanId(
  planId: MembershipPlanId,
): Exclude<UserRole, 'admin'> {
  return MEMBERSHIP_PLANS[planId].role;
}

export function normalizeMemberRole(
  role?: string | null,
): Exclude<UserRole, 'admin'> {
  if (role === 'userEssentials' || role === 'userPremium') return role;
  return 'user';
}

/** Scheduled valuation reminders (Notifee + server value) — Premium & Admin only. */
export function canUseScheduledValuationReminder(
  role?: string | null,
  options?: {isAdmin?: boolean},
): boolean {
  if (options?.isAdmin || role === 'admin') return true;
  return role === 'userPremium';
}

export type MembershipVisualKey =
  | MembershipPlanId
  | 'admin'
  | 'pending'
  | 'guest';

export type MembershipVisual = {
  key: MembershipVisualKey;
  borderColor: string;
  badgeBg: string;
  icon: string;
  labelKey: string;
};

const MEMBERSHIP_VISUALS: Record<MembershipVisualKey, MembershipVisual> = {
  standard: {
    key: 'standard',
    borderColor: '#64748b',
    badgeBg: 'rgba(100, 116, 139, 0.18)',
    icon: 'shield',
    labelKey: 'plans.standard.name',
  },
  essentials: {
    key: 'essentials',
    borderColor: '#0284c7',
    badgeBg: 'rgba(2, 132, 199, 0.18)',
    icon: 'zap',
    labelKey: 'plans.essentials.name',
  },
  premium: {
    key: 'premium',
    borderColor: '#d97706',
    badgeBg: 'rgba(217, 119, 6, 0.18)',
    icon: 'award',
    labelKey: 'plans.premium.name',
  },
  admin: {
    key: 'admin',
    borderColor: '#7c3aed',
    badgeBg: 'rgba(124, 58, 237, 0.18)',
    icon: 'key',
    labelKey: 'admin.roleAdmin',
  },
  pending: {
    key: 'pending',
    borderColor: '#f59e0b',
    badgeBg: 'rgba(245, 158, 11, 0.18)',
    icon: 'clock',
    labelKey: 'settings.membershipPending',
  },
  guest: {
    key: 'guest',
    borderColor: '#94a3b8',
    badgeBg: 'rgba(148, 163, 184, 0.18)',
    icon: 'user',
    labelKey: 'settings.membershipGuest',
  },
};

export function membershipVisualFor(options: {
  role?: string | null;
  status?: string | null;
  isGuest?: boolean;
}): MembershipVisual {
  if (options.isGuest) return MEMBERSHIP_VISUALS.guest;
  if (options.role === 'admin') return MEMBERSHIP_VISUALS.admin;
  if (options.status === 'pending') return MEMBERSHIP_VISUALS.pending;
  return MEMBERSHIP_VISUALS[planIdFromRole(options.role)];
}
