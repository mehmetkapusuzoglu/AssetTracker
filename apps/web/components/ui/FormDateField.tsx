'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

type FormDateFieldProps = {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  locale?: string;
};

const WEEKDAYS_TR = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
const WEEKDAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function parseYmd(value: string): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, delta: number) {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

export function FormDateField({
  value,
  onChange,
  required = false,
  disabled = false,
  className = '',
  locale = 'tr-TR',
}: FormDateFieldProps) {
  const selected = parseYmd(value);
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(selected || new Date()));
  const rootRef = useRef<HTMLDivElement>(null);
  const isTr = locale.toLowerCase().startsWith('tr');
  const weekdays = isTr ? WEEKDAYS_TR : WEEKDAYS_EN;

  useEffect(() => {
    if (selected) setViewMonth(startOfMonth(selected));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const display = useMemo(() => {
    if (!selected) return isTr ? 'Tarih seçin' : 'Pick a date';
    return selected.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [selected, locale, isTr]);

  const cells = useMemo(() => {
    const first = startOfMonth(viewMonth);
    // Monday-first grid
    const jsDay = first.getDay(); // 0 Sun
    const mondayOffset = (jsDay + 6) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - mondayOffset);

    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [viewMonth]);

  const monthLabel = viewMonth.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const todayYmd = toYmd(new Date());

  const pick = (d: Date) => {
    onChange(toYmd(d));
    setOpen(false);
  };

  return (
    <div className={`form-date ${className}`} ref={rootRef}>
      <button
        type="button"
        className={`form-control form-date-trigger ${open ? 'is-open' : ''}`}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-required={required || undefined}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span className="form-date-icon" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="3" y="5" width="18" height="16" rx="2.5" />
            <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
          </svg>
        </span>
        <span className={`truncate ${!selected ? 'is-placeholder' : ''}`}>{display}</span>
        <svg className={`form-select-chevron ${open ? 'is-open' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden>
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div className="form-date-popover animate-fade-in" role="dialog" aria-label={isTr ? 'Takvim' : 'Calendar'}>
          <div className="form-date-header">
            <button
              type="button"
              className="form-date-nav"
              aria-label={isTr ? 'Önceki ay' : 'Previous month'}
              onClick={() => setViewMonth((m) => addMonths(m, -1))}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                <path
                  fillRule="evenodd"
                  d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <div className="form-date-month">{monthLabel}</div>
            <button
              type="button"
              className="form-date-nav"
              aria-label={isTr ? 'Sonraki ay' : 'Next month'}
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                <path
                  fillRule="evenodd"
                  d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>

          <div className="form-date-weekdays">
            {weekdays.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="form-date-grid">
            {cells.map((d) => {
              const ymd = toYmd(d);
              const inMonth = d.getMonth() === viewMonth.getMonth();
              const isSelected = value === ymd;
              const isToday = ymd === todayYmd;
              return (
                <button
                  key={ymd + String(inMonth)}
                  type="button"
                  onClick={() => pick(d)}
                  className={[
                    'form-date-day',
                    inMonth ? '' : 'is-outside',
                    isSelected ? 'is-selected' : '',
                    isToday ? 'is-today' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="form-date-footer">
            <button type="button" className="form-date-today-btn" onClick={() => pick(new Date())}>
              {isTr ? 'Bugün' : 'Today'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
