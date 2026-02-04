import {
  TimeSeriesDataPoint,
  AggregatedDataPoint,
  TimePeriod,
  ChartViewport,
} from './types';

export type AggregationMethod = 'average' | 'first' | 'last' | 'min' | 'max' | 'ohlc';

/**
 * Aggregates time-series data for efficient chart rendering
 */
export class TimeSeriesAggregator {
  /**
   * Aggregate data points based on time period and viewport
   */
  aggregate(
    data: TimeSeriesDataPoint[],
    period: TimePeriod,
    viewport: ChartViewport
  ): AggregatedDataPoint[] {
    if (data.length === 0) {
      return [];
    }

    const bucketSize = this.getBucketSize(period, viewport);
    const method = this.getAggregationMethod(period);
    
    // Filter data to viewport
    const filteredData = data.filter(
      point => point.timestamp >= viewport.start && point.timestamp <= viewport.end
    );

    if (filteredData.length === 0) {
      return [];
    }

    // Group data points into buckets
    const buckets = this.groupIntoBuckets(filteredData, bucketSize);
    
    // Aggregate each bucket
    return buckets.map(bucket => this.aggregateBucket(bucket, method));
  }

  /**
   * Get bucket size in milliseconds based on period and viewport
   */
  private getBucketSize(period: TimePeriod, viewport: ChartViewport): number {
    const days = (viewport.end.getTime() - viewport.start.getTime()) / (1000 * 60 * 60 * 24);
    
    // Adjust bucket size based on viewport duration
    if (days <= 1) {
      return 60 * 60 * 1000; // 1 hour
    } else if (days <= 7) {
      return 24 * 60 * 60 * 1000; // 1 day
    } else if (days <= 30) {
      return 24 * 60 * 60 * 1000; // 1 day
    } else if (days <= 90) {
      return 7 * 24 * 60 * 60 * 1000; // 1 week
    } else if (days <= 365) {
      return 30 * 24 * 60 * 60 * 1000; // 1 month
    } else {
      return 365 * 24 * 60 * 60 * 1000; // 1 year
    }
  }

  /**
   * Get aggregation method based on period
   */
  private getAggregationMethod(period: TimePeriod): AggregationMethod {
    switch (period) {
      case TimePeriod.DAY:
        return 'ohlc'; // Show open, high, low, close for intraday
      case TimePeriod.WEEK:
      case TimePeriod.MONTH:
        return 'ohlc'; // OHLC for daily/weekly views
      case TimePeriod.THREE_MONTHS:
      case TimePeriod.YEAR:
        return 'average'; // Average for longer periods
      case TimePeriod.ALL:
        return 'average'; // Average for all-time
      default:
        return 'average';
    }
  }

  /**
   * Group data points into time buckets
   */
  private groupIntoBuckets(
    data: TimeSeriesDataPoint[],
    bucketSize: number
  ): TimeSeriesDataPoint[][] {
    const buckets: Map<number, TimeSeriesDataPoint[]> = new Map();

    for (const point of data) {
      const bucketKey = Math.floor(point.timestamp.getTime() / bucketSize) * bucketSize;
      
      if (!buckets.has(bucketKey)) {
        buckets.set(bucketKey, []);
      }
      
      buckets.get(bucketKey)!.push(point);
    }

    // Sort buckets by timestamp
    const sortedBuckets = Array.from(buckets.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([_, points]) => points);

    return sortedBuckets;
  }

  /**
   * Aggregate a bucket of data points
   */
  private aggregateBucket(
    bucket: TimeSeriesDataPoint[],
    method: AggregationMethod
  ): AggregatedDataPoint {
    if (bucket.length === 0) {
      throw new Error('Cannot aggregate empty bucket');
    }

    // Sort by timestamp
    const sorted = bucket.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    const midpoint = Math.floor(sorted.length / 2);

    switch (method) {
      case 'ohlc':
        return {
          timestamp: new Date(sorted[midpoint].timestamp),
          open: sorted[0].value,
          high: Math.max(...sorted.map(d => d.value)),
          low: Math.min(...sorted.map(d => d.value)),
          close: sorted[sorted.length - 1].value,
          value: sorted[sorted.length - 1].value, // Use close as primary value
          count: sorted.length,
        };

      case 'average':
        return {
          timestamp: new Date(sorted[midpoint].timestamp),
          value: sorted.reduce((sum, d) => sum + d.value, 0) / sorted.length,
          count: sorted.length,
        };

      case 'first':
        return {
          timestamp: new Date(sorted[0].timestamp),
          value: sorted[0].value,
          count: sorted.length,
        };

      case 'last':
        return {
          timestamp: new Date(sorted[sorted.length - 1].timestamp),
          value: sorted[sorted.length - 1].value,
          count: sorted.length,
        };

      case 'min':
        return {
          timestamp: new Date(sorted[midpoint].timestamp),
          value: Math.min(...sorted.map(d => d.value)),
          count: sorted.length,
        };

      case 'max':
        return {
          timestamp: new Date(sorted[midpoint].timestamp),
          value: Math.max(...sorted.map(d => d.value)),
          count: sorted.length,
        };

      default:
        return {
          timestamp: new Date(sorted[midpoint].timestamp),
          value: sorted[sorted.length - 1].value,
          count: sorted.length,
        };
    }
  }
}
