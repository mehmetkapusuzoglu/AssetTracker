'use client';

import { useEffect, useId, useRef, useState } from 'react';

export type FormSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
  hint?: string;
};

type FormSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: FormSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  /** Always-open scrollable list (gold/currency pickers) */
  variant?: 'dropdown' | 'panel';
  panelRows?: number;
  'aria-label'?: string;
};

export function FormSelect({
  value,
  onChange,
  options,
  placeholder = 'Seçin',
  disabled = false,
  required = false,
  className = '',
  variant = 'dropdown',
  panelRows = 8,
  'aria-label': ariaLabel,
}: FormSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value);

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

  const pick = (next: string) => {
    if (disabled) return;
    onChange(next);
    setOpen(false);
  };

  const visibleOptions = options.filter((opt) => {
    const value = String(opt.value ?? '').trim();
    const label = String(opt.label ?? '').trim();
    return Boolean(value && label);
  });

  if (variant === 'panel') {
    const maxH = Math.min(Math.max(panelRows, 4), 10) * 2.5;
    return (
      <div className={`form-select-panel ${className}`} ref={rootRef}>
        <div
          className="form-select-panel-list nice-scroll"
          style={{ maxHeight: `${maxH}rem` }}
          role="listbox"
          aria-label={ariaLabel}
          aria-required={required || undefined}
        >
          {visibleOptions.map((opt) => {
            const isActive = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isActive}
                disabled={opt.disabled || disabled}
                onClick={() => pick(opt.value)}
                className={`form-select-option ${isActive ? 'is-active' : ''}`}
              >
                <span className="form-select-option-label">{opt.label}</span>
                {opt.hint ? <span className="form-select-option-hint">{opt.hint}</span> : null}
                {isActive ? (
                  <svg className="form-select-check" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                    <path
                      fillRule="evenodd"
                      d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`form-select ${className}`} ref={rootRef}>
      <button
        type="button"
        className={`form-control form-select-trigger ${open ? 'is-open' : ''} ${!selected ? 'is-placeholder' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span className="truncate">{selected?.label || placeholder}</span>
        <svg
          className={`form-select-chevron ${open ? 'is-open' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div id={listId} className="form-select-menu nice-scroll animate-fade-in" role="listbox">
          {placeholder && !required ? (
            <button
              type="button"
              role="option"
              className="form-select-option is-muted"
              onClick={() => pick('')}
            >
              {placeholder}
            </button>
          ) : null}
          {visibleOptions.map((opt) => {
            const isActive = opt.value === value;
            return (
              <button
                key={opt.value || opt.label}
                type="button"
                role="option"
                aria-selected={isActive}
                disabled={opt.disabled}
                onClick={() => pick(opt.value)}
                className={`form-select-option ${isActive ? 'is-active' : ''}`}
              >
                <span className="form-select-option-label">{opt.label}</span>
                {opt.hint ? <span className="form-select-option-hint">{opt.hint}</span> : null}
                {isActive ? (
                  <svg className="form-select-check" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                    <path
                      fillRule="evenodd"
                      d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
