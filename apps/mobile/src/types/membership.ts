import type {UserRole} from './user';

/** Ported from apps/web/lib/membership.ts (types only) */

export type MembershipPlanId = 'standard' | 'essentials' | 'premium';

export type MembershipPlan = {
  id: MembershipPlanId;
  role: Exclude<UserRole, 'admin'>;
  priceUsdMonth: number;
  maxAssets: number;
  dailyValuations: number;
  dbSync: boolean;
};
