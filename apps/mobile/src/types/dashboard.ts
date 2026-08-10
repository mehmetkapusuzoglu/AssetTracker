/**
 * Ported from apps/web/app/dashboard/types.ts + buildAiInsight inputs
 */
import type {Asset} from './asset';

export interface AssetCalc {
  asset: Asset;
  currentValueTRY: number;
  purchaseValueTRY: number;
}

export interface WhatIfScenario {
  type: string;
  hypotheticalValue: number;
  actualValue: number;
  difference: number;
  returnPercent: number;
}

export interface RankedAsset {
  id: string;
  symbol: string;
  name: string;
  type: string;
  gainPercent: number;
  gainInTRY: number;
}

export interface TypeDuel {
  leftType: string;
  rightType: string;
  leftReturn: number;
  rightReturn: number;
  winner: 'left' | 'right' | 'tie';
}

export interface CostVsCurrentRow {
  type: string;
  purchase: number;
  current: number;
  gain: number;
}

export interface ConcentrationInfo {
  largestAsset: {
    symbol: string;
    name: string;
    type: string;
    percent: number;
    value: number;
  } | null;
  largestType: {type: string; percent: number; value: number} | null;
  level: 'high' | 'moderate' | 'balanced';
}

export interface AgeBucket {
  count: number;
  purchase: number;
  current: number;
  returnPercent: number;
}

export interface ComparableAsset {
  id: string;
  symbol: string;
  name: string;
  type: string;
  quantity: number;
  purchasePrice: number;
  currentPrice: number;
  purchaseDate: string;
  purchaseValueTRY: number;
  currentValueTRY: number;
  gainInTRY: number;
  gainPercent: number;
  avgDailyReturnPercent: number;
  holdingDays: number;
  portfolioWeightPercent: number;
}

export interface PortfolioAiInsight {
  title: string;
  body: string;
  confidence: number;
}

export type InsightAssetInput = {
  type: string;
  symbol: string;
  name: string;
  purchaseDate: string;
  currentValueTRY: number;
  purchaseValueTRY: number;
  gainPercent: number;
  gainInTRY: number;
};

export const DUEL_PAIRS: Array<[string, string]> = [
  ['gold', 'currency'],
  ['stock', 'fund'],
  ['crypto', 'silver'],
  ['gold', 'stock'],
  ['crypto', 'stock'],
];

export function getHoldingDays(
  purchaseDate: string,
  now: Date = new Date(),
): number {
  if (!purchaseDate) return 1;
  const raw = /^\d{4}-\d{2}-\d{2}$/.test(purchaseDate)
    ? `${purchaseDate}T00:00:00`
    : purchaseDate;
  const start = new Date(raw);
  if (Number.isNaN(start.getTime())) return 1;
  const ms = now.getTime() - start.getTime();
  if (ms < 0) return 1;
  return Math.max(1, Math.floor(ms / 86_400_000) + 1);
}

export function getAvgDailyReturnPercent(
  gainPercent: number,
  purchaseDate: string,
): number {
  return gainPercent / getHoldingDays(purchaseDate);
}
