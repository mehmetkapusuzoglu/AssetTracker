/**
 * ValueDisplay Component
 * Displays financial values with change indicators
 * Designed to be calm and non-anxiety-inducing
 */

import React from 'react';
import { Money } from '../../../shared/src/types/asset';
import { getValueChangeColor, getValueChangeBackground } from '../tokens/colors-extended';
import { valueChangeAnimations } from '../tokens/motion';

export interface ValueDisplayProps {
  value: Money;
  change?: Money;
  changePercentage?: number;
  size?: 'display' | 'large' | 'medium' | 'small';
  showChange?: boolean;
  animated?: boolean;
  className?: string;
}

export const ValueDisplay: React.FC<ValueDisplayProps> = ({
  value,
  change,
  changePercentage,
  size = 'large',
  showChange = true,
  animated = true,
  className,
}) => {
  const sizeClasses = {
    display: 'text-6xl font-bold',
    large: 'text-4xl font-semibold',
    medium: 'text-2xl font-semibold',
    small: 'text-lg font-medium',
  };

  const changeValue = change?.amount ?? 0;
  const changePct = changePercentage ?? (change ? (change.amount / value.amount) * 100 : 0);
  const isPositive = changeValue > 0;
  const isNegative = changeValue < 0;
  const isNeutral = changeValue === 0;

  const changeColor = getValueChangeColor(changeValue);
  const changeBg = getValueChangeBackground(changeValue);

  return (
    <div className={className}>
      {/* Main Value */}
      <div
        className={`${sizeClasses[size]} font-mono text-gray-900`}
        style={{
          fontFamily: 'JetBrains Mono, monospace',
        }}
      >
        {value.currency.code} {value.amount.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </div>

      {/* Change Indicator */}
      {showChange && (isPositive || isNegative || isNeutral) && (
        <div
          className="mt-2 flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium"
          style={{
            backgroundColor: changeBg,
            color: changeColor,
            transition: animated ? `all ${valueChangeAnimations.fadeIn.duration}ms ${valueChangeAnimations.fadeIn.easing}` : 'none',
          }}
        >
          {isPositive && (
            <span className="text-lg">↗</span>
          )}
          {isNegative && (
            <span className="text-lg">↘</span>
          )}
          {isNeutral && (
            <span className="text-lg">—</span>
          )}
          <span>
            {isPositive ? '+' : ''}
            {change?.currency.code} {Math.abs(changeValue).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
          {changePct !== 0 && (
            <span className="opacity-80">
              ({isPositive ? '+' : ''}{changePct.toFixed(2)}%)
            </span>
          )}
        </div>
      )}
    </div>
  );
};
