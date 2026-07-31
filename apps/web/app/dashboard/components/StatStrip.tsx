'use client';

interface StatItem {
  label: string;
  percent: number;
  insight?: string;
}

interface StatStripProps {
  items: StatItem[];
  loading?: boolean;
  loadingLabel: string;
}

export function StatStrip({ items, loading, loadingLabel }: StatStripProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
      {items.map((item) => {
        const positive = item.percent >= 0;
        return (
          <div
            key={item.label}
            className="group relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 backdrop-blur px-4 py-4 transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div
              className={`absolute left-0 top-0 bottom-0 w-1 ${
                positive ? 'bg-sky-500' : 'bg-rose-500'
              }`}
            />
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2 pl-2">
              {item.label}
            </div>
            <div
              className={`text-2xl font-bold pl-2 ${
                positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
              style={{ fontFamily: 'var(--font-mono), ui-monospace, monospace' }}
            >
              {loading ? loadingLabel : `${positive ? '+' : ''}${item.percent.toFixed(2)}%`}
            </div>
            {item.insight && !loading && (
              <p className="mt-1 pl-2 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {item.insight}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
