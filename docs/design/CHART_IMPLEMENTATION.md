# Chart Implementation Guide

## Quick Start

### Installation

```bash
# Install charting library
npm install recharts
# or
npm install victory
```

### Basic Line Chart

```tsx
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { oceanColors } from '@asset-tracker/design-system/tokens/colors-extended';

function PerformanceLineChart({ data, period }) {
  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={data}>
        <XAxis 
          dataKey="timestamp" 
          tickFormatter={(value) => formatDate(value, period)}
          stroke="#A3A3A3"
        />
        <YAxis 
          tickFormatter={(value) => formatCurrency(value)}
          stroke="#A3A3A3"
        />
        <Tooltip
          content={<CustomTooltip />}
          animationDuration={200}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke={oceanColors[500]}
          strokeWidth={2}
          dot={false}
          animationDuration={1000}
          animationEasing="ease-out"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
```

### Donut Chart

```tsx
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';

function PortfolioDonutChart({ data, totalValue }) {
  const colors = [
    oceanColors[500],
    goldColors[500],
    semanticColors.success[500],
    // ... more colors
  ];

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={400}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={120}
            outerRadius={180}
            paddingAngle={2}
            dataKey="value"
            animationDuration={600}
            animationEasing="ease-out"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Pie>
          <Legend />
        </PieChart>
      </ResponsiveContainer>
      
      {/* Center value */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
          <div className="text-sm text-gray-500">Total Value</div>
        </div>
      </div>
    </div>
  );
}
```

### Correlation Heatmap

```tsx
import { useMemo } from 'react';

function CorrelationHeatmap({ matrix, assets }) {
  const colorScale = useMemo(() => {
    return (value: number) => {
      if (value >= 0.7) return '#003366'; // Deep blue
      if (value >= 0.3) return '#66B2FF'; // Light blue
      if (value >= -0.3) return '#A3A3A3'; // Gray
      if (value >= -0.7) return '#FF9999'; // Light red
      return '#B91C1C'; // Deep red
    };
  }, []);

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr>
            <th></th>
            {assets.map(asset => (
              <th key={asset} className="p-2 text-xs">{asset}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {assets.map((asset1, i) => (
            <tr key={asset1}>
              <td className="p-2 text-xs font-medium">{asset1}</td>
              {assets.map((asset2, j) => {
                const value = matrix[i][j];
                return (
                  <td
                    key={asset2}
                    className="p-2 text-center text-xs"
                    style={{
                      backgroundColor: colorScale(value),
                      color: Math.abs(value) > 0.5 ? 'white' : 'black',
                    }}
                  >
                    {value.toFixed(2)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

## Data Preparation

### Using Aggregator

```tsx
import { TimeSeriesAggregator } from '@asset-tracker/charts';
import { useMemo } from 'react';

function ChartWithAggregation({ rawData, period, viewport }) {
  const aggregatedData = useMemo(() => {
    const aggregator = new TimeSeriesAggregator();
    return aggregator.aggregate(rawData, period, viewport);
  }, [rawData, period, viewport]);

  return <PerformanceLineChart data={aggregatedData} />;
}
```

### Using Sampler

```tsx
import { AdaptiveSampler } from '@asset-tracker/charts';

function ChartWithSampling({ data, viewportWidth }) {
  const sampledData = useMemo(() => {
    const sampler = new AdaptiveSampler();
    return sampler.sample(data, viewportWidth);
  }, [data, viewportWidth]);

  return <PerformanceLineChart data={sampledData} />;
}
```

## Animation Implementation

### Using Framer Motion

```tsx
import { motion } from 'framer-motion';

function AnimatedLineChart({ data }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <LineChart data={data}>
        <Line
          strokeDasharray="1000"
          strokeDashoffset={1000}
          animate={{ strokeDashoffset: 0 }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </LineChart>
    </motion.div>
  );
}
```

## Mobile Optimizations

### Responsive Container

```tsx
function ResponsiveChart({ data }) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const updateWidth = () => {
      setWidth(window.innerWidth);
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const isMobile = width < 768;
  const height = isMobile ? 250 : 400;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={isMobile ? { top: 10, right: 10, bottom: 30, left: 30 } : { top: 20, right: 20, bottom: 40, left: 40 }}>
        {/* Chart content */}
      </LineChart>
    </ResponsiveContainer>
  );
}
```

### Touch Interactions

```tsx
function TouchableChart({ data }) {
  const [selectedPoint, setSelectedPoint] = useState(null);

  return (
    <div
      onTouchStart={(e) => {
        // Handle touch
        const point = getPointFromTouch(e);
        setSelectedPoint(point);
      }}
    >
      <LineChart data={data}>
        {/* Chart content */}
      </LineChart>
      
      {selectedPoint && (
        <MobileTooltip point={selectedPoint} onClose={() => setSelectedPoint(null)} />
      )}
    </div>
  );
}
```

## Performance Tips

1. **Memoize Data**: Use `useMemo` for processed data
2. **Virtual Scrolling**: Only render visible data points
3. **Debounce Updates**: Debounce rapid data updates
4. **Web Workers**: Offload heavy calculations
5. **CSS Transforms**: Use transforms for animations (GPU acceleration)

## Summary

This implementation guide provides:

✅ **Chart Examples**: Recharts implementations  
✅ **Data Preparation**: Aggregation and sampling  
✅ **Animations**: Framer Motion examples  
✅ **Mobile Support**: Responsive and touch-friendly  
✅ **Performance**: Optimization strategies  
