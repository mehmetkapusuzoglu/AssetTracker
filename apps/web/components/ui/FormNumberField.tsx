'use client';

type FormNumberFieldProps = {
  value: string;
  onChange: (value: string) => void;
  step?: number | 'any';
  min?: number;
  max?: number;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  warn?: boolean;
  'aria-label'?: string;
};

function stepDecimals(step: number): number {
  const raw = String(step);
  if (!raw.includes('.')) return 0;
  return raw.split('.')[1]?.replace(/0+$/, '').length || 0;
}

function resolveStep(step: number | 'any'): number {
  if (step === 'any') return 1;
  return Number.isFinite(step) && step > 0 ? step : 1;
}

function nudge(
  value: string,
  step: number | 'any',
  direction: 1 | -1,
  min?: number,
  max?: number
): string {
  const delta = resolveStep(step);
  const current = parseFloat(value);
  const base = Number.isFinite(current) ? current : 0;
  let next = base + direction * delta;
  if (typeof min === 'number') next = Math.max(min, next);
  if (typeof max === 'number') next = Math.min(max, next);
  return next.toFixed(stepDecimals(delta));
}

export function FormNumberField({
  value,
  onChange,
  step = 0.0001,
  min,
  max,
  placeholder = '0.0000',
  required = false,
  disabled = false,
  className = '',
  warn = false,
  'aria-label': ariaLabel,
}: FormNumberFieldProps) {
  return (
    <div
      className={`form-number form-control ${warn ? 'is-warn' : ''} ${disabled ? 'is-disabled' : ''} ${className}`}
    >
      <input
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="form-number-input"
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-label={ariaLabel}
      />
      <div className="form-number-spinners" aria-hidden={disabled || undefined}>
        <button
          type="button"
          className="form-number-spinner"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Increase"
          onClick={() => onChange(nudge(value, step, 1, min, max))}
        >
          <svg viewBox="0 0 20 20" fill="none" aria-hidden>
            <path
              d="M5 12.5L10 7.5L15 12.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          className="form-number-spinner"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Decrease"
          onClick={() => onChange(nudge(value, step, -1, min, max))}
        >
          <svg viewBox="0 0 20 20" fill="none" aria-hidden>
            <path
              d="M5 7.5L10 12.5L15 7.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
