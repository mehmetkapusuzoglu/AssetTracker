/**
 * Chart types and data structures
 */

export enum ChartType {
  LINE = 'line',
  AREA = 'area',
  BAR = 'bar',
  DONUT = 'donut',
  HEATMAP = 'heatmap',
  NETWORK = 'network',
}

export enum TimePeriod {
  DAY = '1D',
  WEEK = '1W',
  MONTH = '1M',
  THREE_MONTHS = '3M',
  YEAR = '1Y',
  ALL = 'All',
}

export interface TimeSeriesDataPoint {
  timestamp: Date;
  value: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
}

export interface AggregatedDataPoint {
  timestamp: Date;
  value: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  count?: number; // Number of points aggregated
}

export interface ChartData {
  type: ChartType;
  data: TimeSeriesDataPoint[] | AggregatedDataPoint[];
  period: TimePeriod;
  metadata: ChartMetadata;
}

export interface ChartMetadata {
  minValue: number;
  maxValue: number;
  averageValue: number;
  dataPointCount: number;
  aggregationLevel: string;
  lastUpdated: Date;
}

export interface AssetDistribution {
  assetId: string;
  identifier: string;
  category: string;
  value: number;
  percentage: number;
  color?: string;
}

export interface CorrelationMatrix {
  assets: string[];
  matrix: number[][]; // Correlation coefficients
  pValues?: number[][]; // Statistical significance
}

export interface ChartConfig {
  width?: number;
  height: number;
  responsive: boolean;
  animation: boolean;
  animationDuration: number;
  colors: string[];
  showGrid: boolean;
  showLegend: boolean;
  showTooltip: boolean;
  mobileOptimized: boolean;
}

export interface ChartViewport {
  start: Date;
  end: Date;
  width: number;
  height: number;
}
