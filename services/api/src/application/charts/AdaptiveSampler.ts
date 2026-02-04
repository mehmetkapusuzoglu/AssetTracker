import { AggregatedDataPoint } from './types';

/**
 * Adaptive sampling for large datasets
 * Uses LTTB (Largest-Triangle-Three-Buckets) algorithm
 */
export class AdaptiveSampler {
  /**
   * Sample data points based on viewport width
   * Target: ~2-3 pixels per data point for smooth rendering
   */
  sample(
    data: AggregatedDataPoint[],
    viewportWidth: number
  ): AggregatedDataPoint[] {
    // Target: 2-3 pixels per data point
    const targetPoints = Math.floor(viewportWidth / 2.5);
    
    if (data.length <= targetPoints) {
      return data; // No sampling needed
    }
    
    // Use LTTB algorithm for optimal downsampling
    return this.lttb(data, targetPoints);
  }

  /**
   * Largest-Triangle-Three-Buckets algorithm
   * Preserves visual shape while reducing points
   * 
   * Reference: https://github.com/sveinn-steinarsson/flot-downsample
   */
  private lttb(
    data: AggregatedDataPoint[],
    threshold: number
  ): AggregatedDataPoint[] {
    if (data.length <= threshold) {
      return data;
    }

    const sampled: AggregatedDataPoint[] = [];
    const bucketSize = (data.length - 2) / (threshold - 2);

    // Always include first point
    sampled.push(data[0]);

    let a = 0;
    let nextA = 0;

    for (let i = 0; i < threshold - 2; i++) {
      const rangeStart = Math.floor((i + 1) * bucketSize) + 1;
      const rangeEnd = Math.floor((i + 2) * bucketSize) + 1;
      const rangeEndClamped = Math.min(rangeEnd, data.length);

      let avgX = 0;
      let avgY = 0;
      let avgRangeStart = rangeStart;

      // Calculate average point in range
      for (let j = rangeStart; j < rangeEndClamped; j++) {
        avgX += data[j].timestamp.getTime();
        avgY += data[j].value;
      }
      avgX /= (rangeEndClamped - rangeStart);
      avgY /= (rangeEndClamped - rangeStart);

      // Find point with largest triangle area
      let maxArea = -1;
      let maxAreaIndex = rangeStart;

      for (let j = rangeStart; j < rangeEndClamped; j++) {
        const area = Math.abs(
          (data[a].timestamp.getTime() - avgX) * (data[j].value - data[a].value) -
          (data[a].timestamp.getTime() - data[j].timestamp.getTime()) * (avgY - data[a].value)
        );

        if (area > maxArea) {
          maxArea = area;
          maxAreaIndex = j;
        }
      }

      sampled.push(data[maxAreaIndex]);
      a = maxAreaIndex;
    }

    // Always include last point
    sampled.push(data[data.length - 1]);

    return sampled;
  }

  /**
   * Simple uniform sampling (fallback)
   */
  uniformSample(
    data: AggregatedDataPoint[],
    targetPoints: number
  ): AggregatedDataPoint[] {
    if (data.length <= targetPoints) {
      return data;
    }

    const step = data.length / targetPoints;
    const sampled: AggregatedDataPoint[] = [];

    for (let i = 0; i < targetPoints; i++) {
      const index = Math.floor(i * step);
      sampled.push(data[index]);
    }

    // Always include last point
    if (sampled[sampled.length - 1].timestamp.getTime() !== 
        data[data.length - 1].timestamp.getTime()) {
      sampled.push(data[data.length - 1]);
    }

    return sampled;
  }
}
