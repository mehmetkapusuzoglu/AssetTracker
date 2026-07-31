'use client';

import {
  PieChart,
  Pie,
  Cell as PieCell,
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
import { getTypeMeta } from '../types';

const CHART_TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    color: '#f8fafc',
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.35)',
  },
  itemStyle: {
    color: '#f8fafc',
    fontWeight: 600,
  },
  labelStyle: {
    color: '#e2e8f0',
    fontWeight: 700,
    marginBottom: 4,
  },
};

interface OverviewChartsProps {
  t: (key: string) => string;
  formatCurrency: (value: number, currency?: string) => string;
  loading: boolean;
  assetBreakdown: Record<string, { value: number; percent: number }>;
  returnChartData: Array<{ name: string; type: string; return: number }>;
}

export function OverviewCharts({
  t,
  formatCurrency,
  loading,
  assetBreakdown,
  returnChartData,
}: OverviewChartsProps) {
  const types = Object.keys(assetBreakdown);

  return (
    <section className="mb-12 space-y-8">
      {/* Breakdown strip with type identity */}
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
          {t('dashboard.assetBreakdown')}
        </h2>
        {loading ? (
          <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        ) : types.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(assetBreakdown).map(([type, data]) => {
              const meta = getTypeMeta(type);
              return (
                <div
                  key={type}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-4"
                  style={{ borderTopWidth: 3, borderTopColor: meta.color }}
                >
                  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-2">
                    <span>{meta.icon}</span>
                    {t(`assetType.${type}`) || type}
                  </div>
                  <div
                    className="text-2xl font-bold text-slate-900 dark:text-white"
                    style={{ fontFamily: 'var(--font-mono), monospace' }}
                  >
                    {data.percent.toFixed(1)}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {formatCurrency(data.value, 'TRY')}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-500">{t('dashboard.noAssetsYet')}</p>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-5">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            {t('dashboard.assetDistribution')}
          </h2>
          {loading ? (
            <div className="h-72 bg-slate-100 dark:bg-slate-700 rounded-lg animate-pulse" />
          ) : types.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={types.map((type) => ({
                      name: t(`assetType.${type}`) || type,
                      value: assetBreakdown[type].value,
                      type,
                    }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(props) => {
                      const percent = props.percent ?? 0;
                      return `${props.name}: ${(percent * 100).toFixed(0)}%`;
                    }}
                    outerRadius={100}
                    dataKey="value"
                  >
                    {types.map((type) => (
                      <PieCell key={type} fill={getTypeMeta(type).color} />
                    ))}
                  </Pie>
                  <Tooltip
                    {...CHART_TOOLTIP_STYLE}
                    formatter={(value) => [
                      formatCurrency(Number(value), 'TRY'),
                      t('dashboard.value'),
                    ]}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center text-slate-400 text-sm">
              {t('dashboard.chartPlaceholder')}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-5">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
            {t('dashboard.returnComparison')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
            {t('dashboard.returnComparisonInsight')}
          </p>
          {loading ? (
            <div className="h-72 bg-slate-100 dark:bg-slate-700 rounded-lg animate-pulse" />
          ) : returnChartData.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={returnChartData} margin={{ top: 16, right: 16, left: 8, bottom: 8 }}>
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
                    tickFormatter={(value) => `${value.toFixed(0)}%`}
                  />
                  <Tooltip
                    {...CHART_TOOLTIP_STYLE}
                    formatter={(value) => {
                      const num = Number(value ?? 0);
                      return [
                        `${num >= 0 ? '+' : ''}${num.toFixed(2)}%`,
                        t('common.return'),
                      ];
                    }}
                    labelFormatter={(_, payload) => {
                      const type = payload?.[0]?.payload?.type;
                      return type ? t(`assetType.${type}`) : '';
                    }}
                  />
                  <Bar dataKey="return" radius={[8, 8, 0, 0]}>
                    {returnChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.return >= 0
                            ? getTypeMeta(entry.type).color
                            : '#ef4444'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center text-slate-400 text-sm">
              {t('dashboard.chartPlaceholder')}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
