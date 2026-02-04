/**
 * StatCard Component
 * Displays a statistic with optional change indicator
 */

import React from 'react';
import { cardAnimations } from '../tokens/motion';
import { getValueChangeColor } from '../tokens/colors-extended';

export interface StatCardProps {
  label: string;
  value: string | number;
  change?: number;
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  change,
  icon,
  trend,
  onClick,
  className,
}) => {
  const changeColor = change !== undefined ? getValueChangeColor(change) : undefined;
  const trendIcon = trend === 'up' ? '↗' : trend === 'down' ? '↘' : '—';

  return (
    <div
      className={`
        relative rounded-xl bg-white p-6 shadow-sm
        transition-all duration-200 ease-out
        ${onClick ? 'cursor-pointer hover:shadow-md' : ''}
        ${className || ''}
      `}
      style={{
        transform: 'translateY(0)',
        transition: `all ${cardAnimations.hover.duration}ms ${cardAnimations.hover.easing}`,
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = `translateY(${-cardAnimations.hover.y}px)`;
          e.currentTarget.style.boxShadow = cardAnimations.hover.shadow;
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '';
      }}
      onClick={onClick}
    >
      {/* Icon */}
      {icon && (
        <div className="mb-3 text-gray-400">
          {icon}
        </div>
      )}

      {/* Label */}
      <div className="mb-2 text-sm font-medium text-gray-600">
        {label}
      </div>

      {/* Value */}
      <div className="mb-1 text-2xl font-bold text-gray-900">
        {typeof value === 'number' 
          ? value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          : value
        }
      </div>

      {/* Change */}
      {change !== undefined && (
        <div
          className="flex items-center gap-1 text-sm font-medium"
          style={{ color: changeColor }}
        >
          <span>{trendIcon}</span>
          <span>
            {change > 0 ? '+' : ''}
            {change.toFixed(2)}%
          </span>
        </div>
      )}
    </div>
  );
};
