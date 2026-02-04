# Charting Strategy - Finance Application

## Overview

Comprehensive charting strategy for displaying financial data with focus on mobile-first design, high performance, smooth animations, and time-series optimization.

## Core Principles

1. **Mobile-First**: Touch-friendly, responsive, readable on small screens
2. **High Performance**: 60 FPS, efficient rendering, optimized data handling
3. **Smooth Transitions**: Elegant animations, no janky movements
4. **Time-Series Optimized**: Efficient handling of large datasets
5. **Accessibility**: Screen reader support, keyboard navigation

---

## Chart Type Recommendations

### 1. Daily/Weekly/Monthly Asset Performance

#### Primary: Line Chart with Area Fill

**Why Line Chart?**
- Best for showing trends over time
- Clear value progression
- Minimal visual clutter
- Works well on mobile

**Design Specifications**:
```typescript
interface PerformanceLineChart {
  type: 'line';
  data: TimeSeriesDataPoint[];
  showArea: boolean; // Subtle gradient fill
  showPoints: boolean; // Only on hover/tap
  smooth: boolean; // Bezier curves
  color: string; // Ocean500 for primary
  strokeWidth: number; // 2px for mobile, 3px for desktop
}
```

**Visual Design**:
- Line: Ocean500 (#0080FF), 2-3px stroke
- Area: Gradient from Ocean500 (opacity 0.3) to transparent
- Grid: Subtle gray200, minimal lines
- X-axis: Date labels, rotated on mobile
- Y-axis: Currency values, formatted compactly

**Mobile Optimizations**:
- Larger touch targets for interaction
- Simplified tooltip (full-screen on tap)
- Horizontal scroll for long time periods
- Pinch to zoom (optional)

#### Alternative: Candlestick Chart (Advanced Users)

**When to Use**:
- Daily view with high/low/open/close data
- Advanced traders
- Optional toggle in settings

**Design**:
- Green candles: Positive days
- Red candles: Negative days
- Minimal design, not overwhelming

---

### 2. Portfolio Distribution

#### Primary: Donut Chart

**Why Donut Chart?**
- Shows proportions clearly
- Center space for total value
- Less overwhelming than pie chart
- Works well on mobile

**Design Specifications**:
```typescript
interface PortfolioDonutChart {
  type: 'donut';
  data: AssetDistribution[];
  innerRadius: number; // 60% of outer radius
  showLabels: boolean; // Outside chart
  showPercentages: boolean; // In center or labels
  colors: string[]; // Distinct but harmonious
  animation: 'stagger' | 'simultaneous';
}
```

**Visual Design**:
- Center: Total portfolio value (large, bold)
- Segments: Distinct colors per asset category
- Labels: Outside chart, connected with lines
- Legend: Below chart on mobile, side on desktop
- Hover/Tap: Highlight segment, show details

**Color Strategy**:
- Stocks: Ocean500
- Gold: Gold500
- Cash: Gray400
- Currency: Teal500
- Silver: Silver500

#### Alternative: Horizontal Bar Chart

**When to Use**:
- Many assets (10+)
- Easier to read exact values
- Better for comparison

**Design**:
- Horizontal bars, sorted by value
- Percentage labels on bars
- Color-coded by category
- Stacked option for category view

---

### 3. Correlation Visualization

#### Primary: Correlation Heatmap

**Why Heatmap?**
- Shows all correlations at once
- Easy to spot patterns
- Color-coded intensity
- Compact on mobile

**Design Specifications**:
```typescript
interface CorrelationHeatmap {
  type: 'heatmap';
  data: CorrelationMatrix;
  colorScale: 'diverging'; // Blue (positive) to Red (negative)
  showValues: boolean; // Correlation coefficients
  cellSize: number; // Responsive
  labels: string[]; // Asset names
}
```

**Visual Design**:
- Color Scale:
  - Strong positive (0.7-1.0): Deep blue
  - Weak positive (0.3-0.7): Light blue
  - Neutral (-0.3 to 0.3): Gray
  - Weak negative (-0.7 to -0.3): Light red
  - Strong negative (-1.0 to -0.7): Deep red
- Diagonal: Always 1.0 (white or gray)
- Labels: Rotated 45° on mobile
- Tooltip: Shows correlation coefficient and p-value

**Mobile Optimizations**:
- Scrollable matrix
- Larger cells for touch
- Simplified labels
- Tap to highlight row/column

#### Alternative: Network Graph

**When to Use**:
- Fewer assets (< 10)
- Show relationships visually
- Interactive exploration

**Design**:
- Nodes: Assets (sized by value)
- Edges: Correlations (thickness = strength, color = direction)
- Layout: Force-directed or circular
- Interactive: Drag nodes, hover for details

---

## Data Aggregation Strategy

### Time-Series Data Aggregation

#### Problem
- Raw data: Thousands of data points
- Performance: Rendering all points is slow
- Mobile: Limited screen space
- User needs: Different granularity for different time periods

#### Solution: Multi-Level Aggregation

```typescript
interface AggregationStrategy {
  // Raw data stored at highest resolution
  rawData: TimeSeriesDataPoint[];
  
  // Pre-aggregated levels
  levels: {
    hourly: AggregatedDataPoint[];    // 1-hour buckets
    daily: AggregatedDataPoint[];     // 1-day buckets
    weekly: AggregatedDataPoint[];    // 1-week buckets
    monthly: AggregatedDataPoint[];   // 1-month buckets
    yearly: AggregatedDataPoint[];   // 1-year buckets
  };
  
  // Aggregation method
  method: 'average' | 'first' | 'last' | 'min' | 'max' | 'ohlc';
}
```

#### Aggregation Rules

**For Different Time Periods**:

1. **Last 24 Hours** (1D view):
   - Show: Raw data (if available) or hourly
   - Bucket size: 1 hour
   - Method: OHLC (Open, High, Low, Close)

2. **Last 7 Days** (1W view):
   - Show: Hourly or daily
   - Bucket size: 1 day
   - Method: OHLC or average

3. **Last 30 Days** (1M view):
   - Show: Daily aggregation
   - Bucket size: 1 day
   - Method: OHLC

4. **Last 90 Days** (3M view):
   - Show: Daily or weekly
   - Bucket size: 1 week
   - Method: Average or OHLC

5. **Last Year** (1Y view):
   - Show: Weekly or monthly
   - Bucket size: 1 month
   - Method: Average

6. **All Time** (All view):
   - Show: Monthly or yearly
   - Bucket size: 1 year (if > 5 years)
   - Method: Average

#### Implementation

```typescript
class TimeSeriesAggregator {
  /**
   * Aggregate data points based on time period
   */
  aggregate(
    data: TimeSeriesDataPoint[],
    period: TimePeriod,
    viewport: { start: Date; end: Date }
  ): AggregatedDataPoint[] {
    const bucketSize = this.getBucketSize(period, viewport);
    const method = this.getAggregationMethod(period);
    
    // Group data points into buckets
    const buckets = this.groupIntoBuckets(data, bucketSize);
    
    // Aggregate each bucket
    return buckets.map(bucket => this.aggregateBucket(bucket, method));
  }
  
  private getBucketSize(period: TimePeriod, viewport: Viewport): number {
    const days = (viewport.end.getTime() - viewport.start.getTime()) / (1000 * 60 * 60 * 24);
    
    if (days <= 1) return 60 * 60 * 1000; // 1 hour
    if (days <= 7) return 24 * 60 * 60 * 1000; // 1 day
    if (days <= 30) return 24 * 60 * 60 * 1000; // 1 day
    if (days <= 90) return 7 * 24 * 60 * 60 * 1000; // 1 week
    if (days <= 365) return 30 * 24 * 60 * 60 * 1000; // 1 month
    return 365 * 24 * 60 * 60 * 1000; // 1 year
  }
  
  private aggregateBucket(
    bucket: TimeSeriesDataPoint[],
    method: AggregationMethod
  ): AggregatedDataPoint {
    switch (method) {
      case 'ohlc':
        return {
          timestamp: bucket[0].timestamp,
          open: bucket[0].value,
          high: Math.max(...bucket.map(d => d.value)),
          low: Math.min(...bucket.map(d => d.value)),
          close: bucket[bucket.length - 1].value,
        };
      case 'average':
        return {
          timestamp: bucket[Math.floor(bucket.length / 2)].timestamp,
          value: bucket.reduce((sum, d) => sum + d.value, 0) / bucket.length,
        };
      // ... other methods
    }
  }
}
```

#### Data Sampling for Large Datasets

**Problem**: Even aggregated, datasets can be too large for smooth rendering.

**Solution**: Adaptive sampling based on viewport width.

```typescript
class AdaptiveSampler {
  /**
   * Sample data points based on screen width
   */
  sample(
    data: AggregatedDataPoint[],
    viewportWidth: number
  ): AggregatedDataPoint[] {
    // Target: ~2-3 pixels per data point for smooth rendering
    const targetPoints = Math.floor(viewportWidth / 2);
    
    if (data.length <= targetPoints) {
      return data; // No sampling needed
    }
    
    // Use LTTB (Largest-Triangle-Three-Buckets) algorithm
    return this.lttb(data, targetPoints);
  }
  
  /**
   * Largest-Triangle-Three-Buckets algorithm
   * Preserves visual shape while reducing points
   */
  private lttb(
    data: AggregatedDataPoint[],
    threshold: number
  ): AggregatedDataPoint[] {
    // Implementation of LTTB algorithm
    // Preserves peaks and valleys
  }
}
```

---

## Animation Principles

### 1. Chart Initial Load

#### Line Chart Animation

```typescript
const lineChartAnimation = {
  // Line draws from left to right
  pathLength: {
    from: 0,
    to: 1,
    duration: 1000, // 1 second
    easing: 'ease-out',
  },
  
  // Area fill fades in
  areaOpacity: {
    from: 0,
    to: 0.3,
    duration: 800,
    easing: 'ease-out',
    delay: 200, // Start after line begins
  },
  
  // Grid lines fade in
  gridOpacity: {
    from: 0,
    to: 1,
    duration: 400,
    easing: 'ease-in',
  },
};
```

#### Donut Chart Animation

```typescript
const donutChartAnimation = {
  // Segments appear with stagger
  stagger: {
    delay: 50, // 50ms between segments
    duration: 600, // 600ms per segment
    easing: 'ease-out',
  },
  
  // Scale from center
  scale: {
    from: 0,
    to: 1,
    duration: 600,
    easing: 'bounce-out', // Subtle bounce
  },
  
  // Opacity fade
  opacity: {
    from: 0,
    to: 1,
    duration: 400,
    easing: 'ease-out',
  },
};
```

#### Bar Chart Animation

```typescript
const barChartAnimation = {
  // Bars grow from bottom
  scaleY: {
    from: 0,
    to: 1,
    duration: 600,
    easing: 'ease-out',
  },
  
  // Staggered appearance
  stagger: {
    delay: 30, // 30ms between bars
  },
  
  // Fade in
  opacity: {
    from: 0,
    to: 1,
    duration: 400,
  },
};
```

### 2. Data Updates

#### Value Change Animation

```typescript
const valueUpdateAnimation = {
  // Fade out old value
  fadeOut: {
    opacity: [1, 0],
    duration: 200,
    easing: 'ease-in',
  },
  
  // Fade in new value
  fadeIn: {
    opacity: [0, 1],
    duration: 300,
    easing: 'ease-out',
    delay: 200,
  },
  
  // Subtle scale on positive change
  positivePulse: {
    scale: [1, 1.05, 1],
    duration: 400,
    easing: 'ease-in-out',
  },
};
```

#### Time Period Change

```typescript
const periodChangeAnimation = {
  // Fade out current chart
  fadeOut: {
    opacity: [1, 0],
    y: [0, -20],
    duration: 250,
    easing: 'ease-in',
  },
  
  // Fade in new chart
  fadeIn: {
    opacity: [0, 1],
    y: [20, 0],
    duration: 300,
    easing: 'ease-out',
    delay: 250,
  },
  
  // Smooth transition
  transition: {
    duration: 300,
    easing: 'ease-in-out',
  },
};
```

### 3. Interaction Animations

#### Hover/Tap on Data Point

```typescript
const dataPointInteraction = {
  // Scale up point
  scale: {
    from: 1,
    to: 1.5,
    duration: 200,
    easing: 'ease-out',
  },
  
  // Show tooltip
  tooltip: {
    opacity: [0, 1],
    y: [10, 0],
    duration: 200,
    easing: 'ease-out',
  },
  
  // Highlight line segment
  highlight: {
    strokeWidth: [2, 3],
    duration: 200,
    easing: 'ease-out',
  },
};
```

#### Donut Segment Interaction

```typescript
const donutSegmentInteraction = {
  // Pull out segment
  pullOut: {
    scale: [1, 1.1],
    duration: 300,
    easing: 'ease-out',
  },
  
  // Fade other segments
  fadeOthers: {
    opacity: [1, 0.3],
    duration: 300,
    easing: 'ease-out',
  },
  
  // Show details panel
  detailsPanel: {
    x: [20, 0],
    opacity: [0, 1],
    duration: 300,
    easing: 'ease-out',
  },
};
```

### 4. Performance Optimizations

#### Use CSS Transforms

```typescript
// ✅ Good: Uses GPU acceleration
transform: translateX(100px) scale(1.2);

// ❌ Bad: Triggers layout recalculation
left: 100px;
width: 120%;
```

#### Debounce Animations

```typescript
// Debounce rapid updates
const debouncedUpdate = debounce((newData) => {
  chart.update(newData);
}, 100); // Wait 100ms for updates to settle
```

#### Use requestAnimationFrame

```typescript
// Smooth animation loop
function animate() {
  requestAnimationFrame(() => {
    updateChart();
    animate();
  });
}
```

#### Virtual Scrolling for Long Lists

```typescript
// Only render visible chart elements
const visibleRange = calculateVisibleRange(viewport, data);
const visibleData = data.slice(visibleRange.start, visibleRange.end);
```

---

## Mobile-First Design

### Touch Interactions

#### Gestures

```typescript
const mobileGestures = {
  // Tap: Show tooltip/details
  tap: {
    threshold: 300, // ms
    action: 'showTooltip',
  },
  
  // Long press: Show context menu
  longPress: {
    threshold: 500, // ms
    action: 'showContextMenu',
  },
  
  // Swipe: Navigate time periods
  swipe: {
    threshold: 50, // px
    action: 'changePeriod',
  },
  
  // Pinch: Zoom in/out
  pinch: {
    minScale: 1,
    maxScale: 5,
    action: 'zoom',
  },
};
```

#### Responsive Sizing

```typescript
const responsiveChartSizing = {
  mobile: {
    height: 250, // px
    padding: { top: 20, right: 10, bottom: 40, left: 40 },
    fontSize: 12,
    strokeWidth: 2,
  },
  tablet: {
    height: 350,
    padding: { top: 30, right: 20, bottom: 50, left: 50 },
    fontSize: 14,
    strokeWidth: 2.5,
  },
  desktop: {
    height: 400,
    padding: { top: 40, right: 30, bottom: 60, left: 60 },
    fontSize: 14,
    strokeWidth: 3,
  },
};
```

#### Simplified Mobile Views

```typescript
// Mobile: Simplified tooltip
const mobileTooltip = {
  fullScreen: true, // Takes full screen on tap
  showCloseButton: true,
  swipeToDismiss: true,
};

// Desktop: Floating tooltip
const desktopTooltip = {
  floating: true,
  followCursor: true,
  showOnHover: true,
};
```

---

## Library Recommendations

### Primary: Recharts

**Why Recharts?**
- Built for React
- Responsive by default
- Good performance
- Customizable
- Active maintenance

**Usage**:
```typescript
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from 'recharts';

<ResponsiveContainer width="100%" height={400}>
  <LineChart data={data}>
    <XAxis dataKey="date" />
    <YAxis />
    <Line type="monotone" dataKey="value" stroke="#0080FF" />
  </LineChart>
</ResponsiveContainer>
```

### Alternative: Victory (for complex animations)

**Why Victory?**
- Excellent animations
- More control
- Good for custom charts

### Alternative: D3.js (for maximum control)

**When to Use**:
- Custom visualizations
- Complex interactions
- Maximum performance needs

---

## Performance Optimization

### 1. Data Preprocessing

```typescript
// Pre-aggregate on server/backend
const preAggregated = await fetchAggregatedData(period);

// Cache aggregated data
const cached = cache.get(`chart:${period}:${dateRange}`);
```

### 2. Memoization

```typescript
// Memoize chart component
const MemoizedChart = React.memo(Chart, (prev, next) => {
  return prev.data === next.data && prev.period === next.period;
});
```

### 3. Virtualization

```typescript
// Only render visible data points
const visibleData = useMemo(() => {
  return data.filter(point => isVisible(point, viewport));
}, [data, viewport]);
```

### 4. Web Workers

```typescript
// Offload heavy calculations
const worker = new Worker('chart-aggregator.worker.js');
worker.postMessage({ data, period });
worker.onmessage = (e) => {
  setAggregatedData(e.data);
};
```

---

## Accessibility

### Screen Reader Support

```typescript
// Add ARIA labels
<LineChart
  aria-label="Portfolio performance over time"
  aria-describedby="chart-description"
>
  {/* Chart content */}
</LineChart>

<div id="chart-description" className="sr-only">
  Line chart showing portfolio value from {startDate} to {endDate}.
  Current value: {currentValue}. Change: {change}%.
</div>
```

### Keyboard Navigation

```typescript
// Keyboard controls
const keyboardControls = {
  ArrowLeft: 'previousDataPoint',
  ArrowRight: 'nextDataPoint',
  ArrowUp: 'increaseZoom',
  ArrowDown: 'decreaseZoom',
  Enter: 'showDetails',
  Escape: 'closeTooltip',
};
```

### Color Contrast

- Ensure sufficient contrast for all colors
- Don't rely solely on color (use patterns/icons)
- Provide alternative text descriptions

---

## Summary

### Chart Types
- **Performance**: Line chart with area fill
- **Distribution**: Donut chart (or horizontal bar)
- **Correlation**: Heatmap (or network graph)

### Data Aggregation
- Multi-level aggregation (hourly/daily/weekly/monthly)
- Adaptive sampling based on viewport
- LTTB algorithm for large datasets

### Animations
- Smooth line draws
- Staggered reveals
- Fade transitions
- Performance-optimized (GPU acceleration)

### Mobile-First
- Touch-friendly interactions
- Responsive sizing
- Simplified views
- Gesture support

### Performance
- Pre-aggregation
- Memoization
- Virtualization
- Web Workers for heavy calculations
