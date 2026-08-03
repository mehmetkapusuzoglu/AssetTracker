'use client';

import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { ComparableAsset, getTypeMeta, getAssetDisplayLabel, getAssetSecondaryLabel } from '../types';

interface AssetPairCompareProps {
  t: (key: string) => string;
  formatCurrency: (value: number, currency?: string) => string;
  assets: ComparableAsset[];
}

const TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    color: '#f8fafc',
  },
  itemStyle: { color: '#f8fafc', fontWeight: 600 },
  labelStyle: { color: '#e2e8f0', fontWeight: 700, marginBottom: 4 },
};

export function AssetPairCompare({ t, formatCurrency, assets }: AssetPairCompareProps) {
  const [leftId, setLeftId] = useState('');
  const [rightId, setRightId] = useState('');

  const left = useMemo(() => assets.find((a) => a.id === leftId) || null, [assets, leftId]);
  const right = useMemo(() => assets.find((a) => a.id === rightId) || null, [assets, rightId]);

  const pairInsight = useMemo(() => {
    if (!left || !right) return '';

    const fmtRet = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
    const fill = (key: string, map: Record<string, string>) =>
      Object.entries(map).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), t(key));

    const a = {
      symbol: getAssetDisplayLabel(left),
      cost: formatCurrency(left.purchaseValueTRY, 'TRY'),
      ret: fmtRet(left.gainPercent),
      gain: formatCurrency(left.gainInTRY, 'TRY'),
      gainNum: left.gainInTRY,
      retNum: left.gainPercent,
      costNum: left.purchaseValueTRY,
    };
    const b = {
      symbol: getAssetDisplayLabel(right),
      cost: formatCurrency(right.purchaseValueTRY, 'TRY'),
      ret: fmtRet(right.gainPercent),
      gain: formatCurrency(right.gainInTRY, 'TRY'),
      gainNum: right.gainInTRY,
      retNum: right.gainPercent,
      costNum: right.purchaseValueTRY,
    };

    // Both essentially flat
    if (Math.abs(a.gainNum) < 0.01 && Math.abs(b.gainNum) < 0.01) {
      return fill('dashboard.pairInsightBothFlat', {
        a: a.symbol,
        aCost: a.cost,
        b: b.symbol,
        bCost: b.cost,
      });
    }

    // Similar returns
    if (Math.abs(a.retNum - b.retNum) < 0.5) {
      return fill('dashboard.pairInsightSimilar', {
        a: a.symbol,
        aCost: a.cost,
        aRet: a.ret,
        b: b.symbol,
        bCost: b.cost,
        bRet: b.ret,
      });
    }

    const better = a.retNum >= b.retNum ? a : b;
    const worse = better === a ? b : a;

    // Both losing
    if (a.gainNum < -0.01 && b.gainNum < -0.01) {
      return fill('dashboard.pairInsightBothLoss', {
        better: better.symbol,
        betterCost: better.cost,
        betterRet: better.ret,
        betterGain: better.gain,
        worse: worse.symbol,
        worseCost: worse.cost,
        worseRet: worse.ret,
        worseGain: worse.gain,
      });
    }

    // Better is still a loss, worse is flat/profit — rare but handle
    if (better.gainNum < -0.01) {
      return fill('dashboard.pairInsightBothLoss', {
        better: better.symbol,
        betterCost: better.cost,
        betterRet: better.ret,
        betterGain: better.gain,
        worse: worse.symbol,
        worseCost: worse.cost,
        worseRet: worse.ret,
        worseGain: worse.gain,
      });
    }

    // Clear winner by return — compare purchase cost simply
    if (better.costNum <= worse.costNum) {
      return fill('dashboard.pairInsightBetterLowerCost', {
        better: better.symbol,
        betterCost: better.cost,
        betterRet: better.ret,
        betterGain: better.gain,
        worse: worse.symbol,
        worseCost: worse.cost,
        worseRet: worse.ret,
        worseGain: worse.gain,
      });
    }

    return fill('dashboard.pairInsightBetterHigherCost', {
      better: better.symbol,
      betterCost: better.cost,
      betterRet: better.ret,
      betterGain: better.gain,
      worse: worse.symbol,
      worseCost: worse.cost,
      worseRet: worse.ret,
      worseGain: worse.gain,
    });
  }, [left, right, t, formatCurrency]);

  const bothSelected = !!(left && right && left.id !== right.id);

  const leftLabel = left ? getAssetDisplayLabel(left) : '';
  const rightLabel = right ? getAssetDisplayLabel(right) : '';

  const chartData = useMemo(() => {
    if (!bothSelected || !left || !right) return [];
    const a = getAssetDisplayLabel(left);
    const b = getAssetDisplayLabel(right);
    return [
      {
        metric: t('dashboard.pairMetricReturn'),
        [a]: Number(left.gainPercent.toFixed(2)),
        [b]: Number(right.gainPercent.toFixed(2)),
        unit: '%',
      },
      {
        metric: t('dashboard.pairMetricDailyAvg'),
        [a]: Number(left.avgDailyReturnPercent.toFixed(3)),
        [b]: Number(right.avgDailyReturnPercent.toFixed(3)),
        unit: '%',
      },
      {
        metric: t('dashboard.pairMetricWeight'),
        [a]: Number(left.portfolioWeightPercent.toFixed(2)),
        [b]: Number(right.portfolioWeightPercent.toFixed(2)),
        unit: '%',
      },
    ];
  }, [bothSelected, left, right, t]);

  const valueChartData = useMemo(() => {
    if (!bothSelected || !left || !right) return [];
    const a = getAssetDisplayLabel(left);
    const b = getAssetDisplayLabel(right);
    return [
      {
        metric: t('dashboard.purchaseCost'),
        [a]: left.purchaseValueTRY,
        [b]: right.purchaseValueTRY,
      },
      {
        metric: t('dashboard.currentValueLabel'),
        [a]: left.currentValueTRY,
        [b]: right.currentValueTRY,
      },
      {
        metric: t('dashboard.pairMetricGain'),
        [a]: left.gainInTRY,
        [b]: right.gainInTRY,
      },
    ];
  }, [bothSelected, left, right, t]);

  if (assets.length < 2) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50/80 dark:bg-slate-800/40 px-6 py-10 text-center">
        <p className="font-medium text-slate-800 dark:text-slate-100 mb-1">
          {t('dashboard.pairNeedTwoTitle')}
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {t('dashboard.pairNeedTwoDesc')}
        </p>
      </div>
    );
  }

  const renderAssetCard = (asset: ComparableAsset | null, side: 'left' | 'right') => {
    if (!asset) {
      return (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('dashboard.pairSelectPrompt')}
        </div>
      );
    }
    const meta = getTypeMeta(asset.type);
    const winnerReturn =
      bothSelected && left && right
        ? side === 'left'
          ? left.gainPercent >= right.gainPercent
          : right.gainPercent > left.gainPercent
        : false;

    return (
      <div
        className={`rounded-xl border bg-white dark:bg-slate-800/70 p-5 ${
          winnerReturn ? 'border-amber-400 shadow-md shadow-amber-400/10' : 'border-slate-200 dark:border-slate-700'
        }`}
        style={{ borderTopWidth: 3, borderTopColor: meta.color }}
      >
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span>{meta.icon}</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {getAssetDisplayLabel(asset)}
              </span>
            </div>
            {getAssetSecondaryLabel(asset) ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {getAssetSecondaryLabel(asset)}
              </div>
            ) : null}
            <div className="text-xs text-slate-400 mt-1">{t(meta.labelKey) || asset.type}</div>
          </div>
          {winnerReturn && (
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 px-2 py-1">
              {t('dashboard.pairBetterReturn')}
            </span>
          )}
        </div>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">{t('dashboard.returnLabel')}</dt>
            <dd
              className={`font-mono font-semibold ${
                asset.gainPercent >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {asset.gainPercent >= 0 ? '+' : ''}
              {asset.gainPercent.toFixed(2)}%
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">{t('dashboard.pairMetricDailyAvg')}</dt>
            <dd
              className={`font-mono font-semibold ${
                asset.avgDailyReturnPercent >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {asset.avgDailyReturnPercent >= 0 ? '+' : ''}
              {asset.avgDailyReturnPercent.toFixed(3)}%
              <span className="ml-1 text-[10px] font-normal text-slate-400">
                /{asset.holdingDays}
                {t('dashboard.daysShort')}
              </span>
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">{t('dashboard.pairMetricGain')}</dt>
            <dd
              className={`font-mono ${
                asset.gainInTRY >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {asset.gainInTRY >= 0 ? '+' : ''}
              {formatCurrency(asset.gainInTRY, 'TRY')}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">{t('dashboard.purchaseCost')}</dt>
            <dd className="font-mono text-slate-900 dark:text-white">
              {formatCurrency(asset.purchaseValueTRY, 'TRY')}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">{t('dashboard.currentValueLabel')}</dt>
            <dd className="font-mono text-slate-900 dark:text-white">
              {formatCurrency(asset.currentValueTRY, 'TRY')}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">{t('dashboard.pairMetricWeight')}</dt>
            <dd className="font-mono text-slate-900 dark:text-white">
              {asset.portfolioWeightPercent.toFixed(1)}%
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">{t('portfolio.quantity')}</dt>
            <dd className="font-mono text-slate-900 dark:text-white">
              {asset.quantity.toLocaleString('tr-TR')}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">{t('portfolio.purchaseDate')}</dt>
            <dd className="font-mono text-slate-900 dark:text-white text-xs">
              {asset.purchaseDate || '—'}
            </dd>
          </div>
        </dl>
      </div>
    );
  };

  const leftMeta = left ? getTypeMeta(left.type) : null;
  const rightMeta = right ? getTypeMeta(right.type) : null;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
          {t('dashboard.pairCompareTitle')}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
          {t('dashboard.pairCompareDesc')}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <label className="block">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5 block">
              {t('dashboard.pairAssetA')}
            </span>
            <select
              value={leftId}
              onChange={(e) => setLeftId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            >
              <option value="">{t('dashboard.pairSelectPlaceholder')}</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id} disabled={a.id === rightId}>
                  {getAssetDisplayLabel(a)}
                </option>
              ))}
            </select>
          </label>

          <div className="hidden md:flex items-center justify-center pb-2 text-xs font-black tracking-widest text-amber-600 dark:text-amber-400">
            VS
          </div>

          <label className="block">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5 block">
              {t('dashboard.pairAssetB')}
            </span>
            <select
              value={rightId}
              onChange={(e) => setRightId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            >
              <option value="">{t('dashboard.pairSelectPlaceholder')}</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id} disabled={a.id === leftId}>
                  {getAssetDisplayLabel(a)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {(leftId || rightId) && (
          <button
            type="button"
            onClick={() => {
              setLeftId('');
              setRightId('');
            }}
            className="mt-3 text-xs font-medium text-slate-500 hover:text-sky-700 dark:hover:text-sky-300 underline"
          >
            {t('dashboard.pairClear')}
          </button>
        )}
      </div>

      {leftId && rightId && leftId === rightId && (
        <p className="text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 rounded-lg px-3 py-2">
          {t('dashboard.pairSameAsset')}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderAssetCard(left, 'left')}
        {renderAssetCard(right, 'right')}
      </div>

      {bothSelected && left && right && (
        <div className="space-y-4 animate-fade-in">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-sky-50/80 dark:bg-sky-950/30 px-4 py-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            {pairInsight}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-4 h-64">
              <p className="text-xs font-medium text-slate-500 mb-2">
                {t('dashboard.pairChartPercent')}
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.35} />
                  <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v) => `${v}%`} />
                  <Tooltip
                    {...TOOLTIP_STYLE}
                    formatter={(value) => [`${Number(value).toFixed(2)}%`, '']}
                  />
                  <Legend />
                  <Bar dataKey={leftLabel} fill={leftMeta?.color || '#0284c7'} radius={[4, 4, 0, 0]} />
                  <Bar dataKey={rightLabel} fill={rightMeta?.color || '#d97706'} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-4 h-64">
              <p className="text-xs font-medium text-slate-500 mb-2">
                {t('dashboard.pairChartValue')}
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={valueChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.35} />
                  <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    stroke="#94a3b8"
                    tickFormatter={(v) => `${(Number(v) / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    {...TOOLTIP_STYLE}
                    formatter={(value) => [formatCurrency(Number(value ?? 0), 'TRY'), '']}
                  />
                  <Legend />
                  <Bar dataKey={leftLabel} fill={leftMeta?.color || '#0284c7'} radius={[4, 4, 0, 0]} />
                  <Bar dataKey={rightLabel} fill={rightMeta?.color || '#d97706'} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
