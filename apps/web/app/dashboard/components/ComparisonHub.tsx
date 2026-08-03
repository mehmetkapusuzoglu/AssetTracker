'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  WhatIfScenario,
  RankedAsset,
  TypeDuel,
  CostVsCurrentRow,
  ConcentrationInfo,
  AgeBucket,
  ComparableAsset,
  getTypeMeta,
  getAssetDisplayLabel,
  getAssetSecondaryLabel,
} from '../types';
import { AssetPairCompare } from './AssetPairCompare';

type TabId = 'scenarios' | 'performance' | 'risk' | 'pair';

interface ComparisonHubProps {
  t: (key: string) => string;
  formatCurrency: (value: number, currency?: string) => string;
  loading: boolean;
  hasAssets: boolean;
  totalValue: number;
  whatIfScenarios: WhatIfScenario[];
  topWinners: RankedAsset[];
  topLosers: RankedAsset[];
  typeDuels: TypeDuel[];
  costVsCurrent: CostVsCurrentRow[];
  concentration: ConcentrationInfo | null;
  newThisMonth: AgeBucket | null;
  olderHoldings: AgeBucket | null;
  bestTypeInsight: string;
  comparableAssets: ComparableAsset[];
}

function EmptyCompare({ title, desc, cta }: { title: string; desc: string; cta: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50/80 dark:bg-slate-800/40 px-6 py-10 text-center">
      <p className="font-medium text-slate-800 dark:text-slate-100 mb-1">{title}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 max-w-md mx-auto">{desc}</p>
      <Link
        href="/portfolio"
        className="inline-flex items-center gap-2 text-sm font-medium text-sky-700 dark:text-sky-300 hover:underline"
      >
        {cta} →
      </Link>
    </div>
  );
}

export function ComparisonHub({
  t,
  formatCurrency,
  loading,
  hasAssets,
  totalValue,
  whatIfScenarios,
  topWinners,
  topLosers,
  typeDuels,
  costVsCurrent,
  concentration,
  newThisMonth,
  olderHoldings,
  bestTypeInsight,
  comparableAssets,
}: ComparisonHubProps) {
  const [tab, setTab] = useState<TabId>('scenarios');

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'scenarios', label: t('dashboard.tabScenarios') },
    { id: 'performance', label: t('dashboard.tabPerformance') },
    { id: 'risk', label: t('dashboard.tabRisk') },
    { id: 'pair', label: t('dashboard.tabPair') },
  ];

  if (!loading && !hasAssets) {
    return (
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white mb-4">
          {t('dashboard.comparisons')}
        </h2>
        <EmptyCompare
          title={t('dashboard.compareEmptyTitle')}
          desc={t('dashboard.compareEmptyDesc')}
          cta={t('dashboard.compareEmptyCta')}
        />
      </section>
    );
  }

  return (
    <section className="mb-12">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
            {t('dashboard.comparisons')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('dashboard.comparisonsSubtitle')}
          </p>
        </div>
        <div className="inline-flex flex-wrap rounded-full bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 sm:px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : (
        <div className="animate-fade-in">
          {tab === 'scenarios' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">{t('dashboard.whatIfDesc')}</p>
              {whatIfScenarios.length === 0 ? (
                <EmptyCompare
                  title={t('dashboard.compareNeedTypesTitle')}
                  desc={t('dashboard.compareNeedTypesDesc')}
                  cta={t('dashboard.compareEmptyCta')}
                />
              ) : (
                <>
                  <div className="flex items-center justify-between rounded-xl bg-sky-600 text-white px-5 py-4 shadow-md shadow-sky-600/20">
                    <span className="font-medium">{t('dashboard.whatIfActual')}</span>
                    <span className="font-mono font-semibold text-lg">
                      {formatCurrency(totalValue, 'TRY')}
                    </span>
                  </div>
                  <div className="grid gap-3">
                    {whatIfScenarios.map((scenario, index) => {
                      const meta = getTypeMeta(scenario.type);
                      return (
                        <div
                          key={scenario.type}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-4 py-3 animate-slide-up"
                          style={{
                            borderLeftWidth: 4,
                            borderLeftColor: meta.color,
                            animationDelay: `${index * 60}ms`,
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="flex h-10 w-10 items-center justify-center rounded-lg text-lg"
                              style={{ backgroundColor: meta.soft }}
                            >
                              {meta.icon}
                            </span>
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 dark:text-white">
                                {t('dashboard.whatIfOnly').replace(
                                  '{type}',
                                  t(meta.labelKey) || scenario.type
                                )}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {t('dashboard.returnLabel')}:{' '}
                                {scenario.returnPercent >= 0 ? '+' : ''}
                                {scenario.returnPercent.toFixed(2)}%
                                {index === 0 ? ` · ${bestTypeInsight}` : ''}
                              </div>
                            </div>
                          </div>
                          <div className="text-right sm:pl-4">
                            <div className="font-mono font-semibold text-slate-900 dark:text-white">
                              {formatCurrency(scenario.hypotheticalValue, 'TRY')}
                            </div>
                            <div
                              className={`text-xs font-medium ${
                                scenario.difference >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {t('dashboard.whatIfDiff')}: {scenario.difference >= 0 ? '+' : ''}
                              {formatCurrency(scenario.difference, 'TRY')}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'performance' && (
            <div className="space-y-10">
              {/* Winners / Losers */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                  {t('dashboard.winnersLosersTitle')}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                  {t('dashboard.winnersLosersInsight')}
                </p>
                {topWinners.length === 0 && topLosers.length === 0 ? (
                  <EmptyCompare
                    title={t('dashboard.noWinnersLosers')}
                    desc={t('dashboard.compareNeedAssetsDesc')}
                    cta={t('dashboard.compareEmptyCta')}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        {t('dashboard.winners')}
                      </h4>
                      {topWinners.length === 0 ? (
                        <p className="text-sm text-slate-400">—</p>
                      ) : (
                        topWinners.map((asset, idx) => {
                          const meta = getTypeMeta(asset.type);
                          return (
                            <div
                              key={asset.id}
                              className="flex items-center justify-between rounded-xl px-3 py-2.5 animate-slide-up"
                              style={{ backgroundColor: meta.soft, animationDelay: `${idx * 70}ms` }}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 w-5">
                                  #{idx + 1}
                                </span>
                                <span>{meta.icon}</span>
                                <div className="min-w-0">
                                  <div className="font-medium text-slate-900 dark:text-white truncate">
                                    {getAssetDisplayLabel(asset)}
                                  </div>
                                  {getAssetSecondaryLabel(asset) ? (
                                    <div className="text-xs text-slate-500 truncate">{getAssetSecondaryLabel(asset)}</div>
                                  ) : null}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  +{asset.gainPercent.toFixed(2)}%
                                </div>
                                <div className="text-xs text-emerald-600/80">
                                  +{formatCurrency(asset.gainInTRY, 'TRY')}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                        {t('dashboard.losers')}
                      </h4>
                      {topLosers.length === 0 ? (
                        <p className="text-sm text-slate-400">—</p>
                      ) : (
                        topLosers.map((asset, idx) => {
                          const meta = getTypeMeta(asset.type);
                          return (
                            <div
                              key={asset.id}
                              className="flex items-center justify-between rounded-xl bg-rose-50 dark:bg-rose-950/30 px-3 py-2.5 animate-slide-up"
                              style={{ animationDelay: `${idx * 70}ms` }}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-xs font-bold text-rose-700 dark:text-rose-400 w-5">
                                  #{idx + 1}
                                </span>
                                <span>{meta.icon}</span>
                                <div className="min-w-0">
                                  <div className="font-medium text-slate-900 dark:text-white truncate">
                                    {getAssetDisplayLabel(asset)}
                                  </div>
                                  {getAssetSecondaryLabel(asset) ? (
                                    <div className="text-xs text-slate-500 truncate">{getAssetSecondaryLabel(asset)}</div>
                                  ) : null}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-semibold text-rose-700 dark:text-rose-400">
                                  {asset.gainPercent.toFixed(2)}%
                                </div>
                                <div className="text-xs text-rose-600/80">
                                  {formatCurrency(asset.gainInTRY, 'TRY')}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Duels - theatrical full-bleed style */}
              <div className="relative -mx-2 md:mx-0 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 opacity-[0.97]" />
                <div className="relative p-6 md:p-8">
                  <h3 className="text-lg font-semibold text-white mb-1">
                    {t('dashboard.typeDuelsTitle')}
                  </h3>
                  <p className="text-sm text-slate-300 mb-6">{t('dashboard.typeDuelsDesc')}</p>
                  {typeDuels.length === 0 ? (
                    <p className="text-sm text-slate-400">{t('dashboard.noDuels')}</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {typeDuels.map((duel) => {
                        const left = getTypeMeta(duel.leftType);
                        const right = getTypeMeta(duel.rightType);
                        return (
                          <div
                            key={`${duel.leftType}-${duel.rightType}`}
                            className="rounded-xl bg-white/5 border border-white/10 p-4 backdrop-blur"
                          >
                            <div className="grid grid-cols-3 items-center gap-2">
                              <div
                                className={`text-center rounded-lg p-3 transition-shadow ${
                                  duel.winner === 'left' ? 'ring-2 ring-amber-400 shadow-lg shadow-amber-400/20' : ''
                                }`}
                                style={{ backgroundColor: left.soft }}
                              >
                                <div className="text-lg mb-1">{left.icon}</div>
                                <div className="text-xs text-slate-200 mb-1">
                                  {t(left.labelKey) || duel.leftType}
                                </div>
                                <div
                                  className={`text-lg font-bold font-mono ${
                                    duel.leftReturn >= 0 ? 'text-emerald-300' : 'text-rose-300'
                                  }`}
                                >
                                  {duel.leftReturn >= 0 ? '+' : ''}
                                  {duel.leftReturn.toFixed(1)}%
                                </div>
                              </div>
                              <div className="text-center text-xs font-black tracking-widest text-amber-300">
                                VS
                              </div>
                              <div
                                className={`text-center rounded-lg p-3 transition-shadow ${
                                  duel.winner === 'right' ? 'ring-2 ring-amber-400 shadow-lg shadow-amber-400/20' : ''
                                }`}
                                style={{ backgroundColor: right.soft }}
                              >
                                <div className="text-lg mb-1">{right.icon}</div>
                                <div className="text-xs text-slate-200 mb-1">
                                  {t(right.labelKey) || duel.rightType}
                                </div>
                                <div
                                  className={`text-lg font-bold font-mono ${
                                    duel.rightReturn >= 0 ? 'text-emerald-300' : 'text-rose-300'
                                  }`}
                                >
                                  {duel.rightReturn >= 0 ? '+' : ''}
                                  {duel.rightReturn.toFixed(1)}%
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 text-center text-xs font-medium text-slate-300">
                              {duel.winner === 'tie'
                                ? t('dashboard.duelTie')
                                : `${t('dashboard.duelWinner')}: ${
                                    t(
                                      getTypeMeta(
                                        duel.winner === 'left' ? duel.leftType : duel.rightType
                                      ).labelKey
                                    )
                                  }`}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Cost vs current */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                  {t('dashboard.costVsCurrentTitle')}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                  {t('dashboard.costVsCurrentInsight')}
                </p>
                {costVsCurrent.length === 0 ? (
                  <EmptyCompare
                    title={t('dashboard.chartPlaceholder')}
                    desc={t('dashboard.compareEmptyDesc')}
                    cta={t('dashboard.compareEmptyCta')}
                  />
                ) : (
                  <div className="h-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={costVsCurrent} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.35} />
                        <XAxis
                          dataKey="type"
                          stroke="#94a3b8"
                          tick={{ fill: '#94a3b8', fontSize: 12 }}
                          tickFormatter={(value) => t(`assetType.${value}`) || value}
                        />
                        <YAxis
                          stroke="#94a3b8"
                          tick={{ fill: '#94a3b8', fontSize: 12 }}
                          tickFormatter={(value) => `${(Number(value) / 1000).toFixed(0)}k`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid #334155',
                            borderRadius: '8px',
                            color: '#f8fafc',
                            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.35)',
                          }}
                          itemStyle={{ color: '#f8fafc', fontWeight: 600 }}
                          labelStyle={{ color: '#e2e8f0', fontWeight: 700, marginBottom: 4 }}
                          formatter={(value, name) => [
                            formatCurrency(Number(value ?? 0), 'TRY'),
                            name === 'purchase'
                              ? t('dashboard.purchaseCost')
                              : t('dashboard.currentValueLabel'),
                          ]}
                          labelFormatter={(label) => t(`assetType.${label}`) || String(label)}
                        />
                        <Legend
                          formatter={(value) =>
                            value === 'purchase'
                              ? t('dashboard.purchaseCost')
                              : t('dashboard.currentValueLabel')
                          }
                        />
                        <Bar dataKey="purchase" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="current" radius={[4, 4, 0, 0]}>
                          {costVsCurrent.map((entry) => (
                            <Cell key={entry.type} fill={getTypeMeta(entry.type).color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'risk' && (
            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                  {t('dashboard.concentrationTitle')}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                  {t('dashboard.concentrationInsight')}
                </p>
                {concentration?.largestAsset && concentration?.largestType ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        {
                          title: t('dashboard.largestAsset'),
                          name: getAssetDisplayLabel(concentration.largestAsset),
                          sub: t(`assetType.${concentration.largestAsset.type}`) || concentration.largestAsset.type,
                          percent: concentration.largestAsset.percent,
                          value: concentration.largestAsset.value,
                          color: getTypeMeta(concentration.largestAsset.type).color,
                          icon: getTypeMeta(concentration.largestAsset.type).icon,
                        },
                        {
                          title: t('dashboard.largestType'),
                          name: t(`assetType.${concentration.largestType.type}`) || concentration.largestType.type,
                          sub: t('dashboard.ofPortfolio'),
                          percent: concentration.largestType.percent,
                          value: concentration.largestType.value,
                          color: getTypeMeta(concentration.largestType.type).color,
                          icon: getTypeMeta(concentration.largestType.type).icon,
                        },
                      ].map((card) => (
                        <div
                          key={card.title}
                          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-5"
                        >
                          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-500 mb-2">
                            <span>{card.icon}</span>
                            {card.title}
                          </div>
                          <div className="font-semibold text-slate-900 dark:text-white">{card.name}</div>
                          <div className="text-xs text-slate-500 mb-3">{card.sub}</div>
                          <div className="flex items-end justify-between gap-3 mb-3">
                            <div
                              className="text-3xl font-bold text-slate-900 dark:text-white"
                              style={{ fontFamily: 'var(--font-mono), monospace' }}
                            >
                              {card.percent.toFixed(1)}%
                            </div>
                            <div className="text-sm text-slate-500">
                              {formatCurrency(card.value, 'TRY')}
                            </div>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full rounded-full animate-bar-fill origin-left"
                              style={{
                                width: `${Math.min(card.percent, 100)}%`,
                                backgroundColor: card.color,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div
                      className={`rounded-xl px-4 py-3 text-sm font-medium ${
                        concentration.level === 'high'
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                          : concentration.level === 'moderate'
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                            : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {concentration.level === 'high'
                        ? t('dashboard.highConcentration')
                        : concentration.level === 'moderate'
                          ? t('dashboard.moderateConcentration')
                          : t('dashboard.balancedConcentration')}
                    </div>
                  </div>
                ) : (
                  <EmptyCompare
                    title={t('dashboard.chartPlaceholder')}
                    desc={t('dashboard.compareEmptyDesc')}
                    cta={t('dashboard.compareEmptyCta')}
                  />
                )}
              </div>

              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                  {t('dashboard.ageCompareTitle')}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                  {t('dashboard.ageCompareInsight')}
                </p>
                {!newThisMonth || !olderHoldings || (newThisMonth.count === 0 && olderHoldings.count === 0) ? (
                  <EmptyCompare
                    title={t('dashboard.noAgeData')}
                    desc={t('dashboard.compareEmptyDesc')}
                    cta={t('dashboard.compareEmptyCta')}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      {
                        key: 'new',
                        title: t('dashboard.newThisMonth'),
                        data: newThisMonth,
                        accent: '#0284c7',
                      },
                      {
                        key: 'old',
                        title: t('dashboard.olderHoldings'),
                        data: olderHoldings,
                        accent: '#d97706',
                      },
                    ].map((col) => (
                      <div
                        key={col.key}
                        className="rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-5"
                        style={{ borderTopWidth: 3, borderTopColor: col.accent }}
                      >
                        <div className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                          {col.title}
                        </div>
                        <div className="text-xs text-slate-500 mb-4">
                          {t('dashboard.assetsCount').replace('{count}', String(col.data.count))}
                        </div>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-500">{t('dashboard.purchaseCost')}</span>
                            <span className="font-mono text-slate-900 dark:text-white">
                              {formatCurrency(col.data.purchase, 'TRY')}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">{t('dashboard.currentValueLabel')}</span>
                            <span className="font-mono text-slate-900 dark:text-white">
                              {formatCurrency(col.data.current, 'TRY')}
                            </span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-600">
                            <span className="text-slate-500">{t('dashboard.returnLabel')}</span>
                            <span
                              className={`font-semibold ${
                                col.data.returnPercent >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {col.data.count === 0
                                ? '—'
                                : `${col.data.returnPercent >= 0 ? '+' : ''}${col.data.returnPercent.toFixed(2)}%`}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'pair' && (
            <AssetPairCompare
              t={t}
              formatCurrency={formatCurrency}
              assets={comparableAssets}
            />
          )}
        </div>
      )}
    </section>
  );
}
