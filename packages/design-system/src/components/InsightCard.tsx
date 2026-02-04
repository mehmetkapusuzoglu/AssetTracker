/**
 * InsightCard Component
 * Displays AI-generated insights with severity indicators
 */

import React from 'react';
import { InsightSeverity } from '../../../api/src/application/ai/types';

export interface InsightCardProps {
  type: 'info' | 'warning' | 'critical';
  title: string;
  description: string;
  confidence: number;
  sources?: Array<{ type: string; reference: string }>;
  onViewDetails?: () => void;
  onDismiss?: () => void;
  className?: string;
}

export const InsightCard: React.FC<InsightCardProps> = ({
  type,
  title,
  description,
  confidence,
  sources,
  onViewDetails,
  onDismiss,
  className,
}) => {
  const severityColors = {
    info: {
      accent: '#0080FF', // Ocean500
      bg: '#EFF6FF',     // Info50
      icon: '💡',
    },
    warning: {
      accent: '#FFC300', // Gold500
      bg: '#FFFBEB',     // Warning50
      icon: '⚠️',
    },
    critical: {
      accent: '#EF4444', // Loss500
      bg: '#FEF2F2',     // Loss50
      icon: '🔴',
    },
  };

  const colors = severityColors[type];

  return (
    <div
      className={`
        relative rounded-xl bg-white p-6 shadow-sm
        border-l-4
        ${className || ''}
      `}
      style={{
        borderLeftColor: colors.accent,
        backgroundColor: colors.bg,
      }}
    >
      {/* Header */}
      <div className="mb-3 flex items-start justify-between">
        <div className="flex items-start gap-3">
          <span className="text-2xl">{colors.icon}</span>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {title}
            </h3>
          </div>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Dismiss insight"
          >
            ×
          </button>
        )}
      </div>

      {/* Description */}
      <p className="mb-4 text-gray-700 leading-relaxed">
        {description}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Confidence Indicator */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Confidence:</span>
            <div className="h-2 w-24 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full transition-all duration-500 ease-out"
                style={{
                  width: `${confidence * 100}%`,
                  backgroundColor: colors.accent,
                }}
              />
            </div>
            <span className="text-xs font-medium text-gray-600">
              {Math.round(confidence * 100)}%
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {onViewDetails && (
            <button
              onClick={onViewDetails}
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-white/50"
            >
              View Details
            </button>
          )}
        </div>
      </div>

      {/* Sources (if provided) */}
      {sources && sources.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="text-xs text-gray-500">
            Sources: {sources.map(s => s.type).join(', ')}
          </div>
        </div>
      )}
    </div>
  );
};
