# UI/UX Implementation Guide

## Getting Started

### Design Tokens

All design tokens are available in `packages/design-system`:

```typescript
import { oceanColors, goldColors, semanticColors } from '@asset-tracker/design-system/tokens/colors-extended';
import { easing, durations } from '@asset-tracker/design-system/tokens/motion';
```

### Components

Pre-built components available:

```typescript
import { ValueDisplay, StatCard, InsightCard } from '@asset-tracker/design-system/components';
```

---

## Screen Implementation

### Dashboard Screen

```tsx
import { ValueDisplay, StatCard } from '@asset-tracker/design-system';

function DashboardScreen() {
  const portfolio = usePortfolio();
  const valuation = useValuation();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-ocean-50 to-white py-12">
        <div className="container mx-auto px-4">
          <ValueDisplay
            value={valuation.totalValue}
            change={valuation.dailyChange}
            changePercentage={valuation.dailyChangePercentage}
            size="display"
            animated
          />
        </div>
      </section>

      {/* Quick Stats */}
      <section className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatCard
            label="Today"
            value={`+${valuation.dailyChangePercentage.toFixed(1)}%`}
            change={valuation.dailyChangePercentage}
            trend="up"
          />
          <StatCard
            label="This Week"
            value={`+${valuation.weeklyChangePercentage.toFixed(1)}%`}
            change={valuation.weeklyChangePercentage}
            trend="up"
          />
          <StatCard
            label="This Month"
            value={`+${valuation.monthlyChangePercentage.toFixed(1)}%`}
            change={valuation.monthlyChangePercentage}
            trend="up"
          />
          <StatCard
            label="This Year"
            value={`+${valuation.yearlyChangePercentage.toFixed(1)}%`}
            change={valuation.yearlyChangePercentage}
            trend="up"
          />
        </div>
      </section>

      {/* Asset Breakdown */}
      <section className="container mx-auto px-4 py-8">
        <AssetBreakdownChart assets={portfolio.assets} />
      </section>

      {/* Performance Chart */}
      <section className="container mx-auto px-4 py-8">
        <PerformanceChart data={valuation.history} />
      </section>

      {/* AI Insights Preview */}
      <section className="container mx-auto px-4 py-8">
        <InsightsPreview insights={insights.slice(0, 2)} />
      </section>
    </div>
  );
}
```

### Asset Breakdown Screen

```tsx
function AssetBreakdownScreen() {
  const assets = useAssets();
  const [filter, setFilter] = useState<AssetType | 'all'>('all');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Filter */}
        <div className="mb-6 flex gap-2">
          {['all', 'stock', 'gold', 'cash', 'currency'].map((type) => (
            <button
              key={type}
              onClick={() => setFilter(type as any)}
              className={`
                rounded-lg px-4 py-2 text-sm font-medium transition-all
                ${filter === type
                  ? 'bg-ocean-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
                }
              `}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>

        {/* Asset List */}
        <div className="space-y-4">
          {assets
            .filter(asset => filter === 'all' || asset.type === filter)
            .map(asset => (
              <AssetCard key={asset.id} asset={asset} />
            ))}
        </div>
      </div>
    </div>
  );
}
```

### Performance Screen

```tsx
function PerformanceScreen() {
  const [period, setPeriod] = useState<TimePeriod>('1M');
  const performance = usePerformance(period);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Time Period Selector */}
        <div className="mb-8 flex gap-2">
          {['1D', '1W', '1M', '3M', '1Y', 'All'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p as TimePeriod)}
              className={`
                rounded-lg px-4 py-2 text-sm font-medium transition-all
                ${period === p
                  ? 'bg-ocean-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
                }
              `}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Chart */}
        <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <PerformanceLineChart data={performance.chartData} />
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatCard
            label="Best Day"
            value={`+${performance.bestDay.toFixed(1)}%`}
            change={performance.bestDay}
            trend="up"
          />
          <StatCard
            label="Worst Day"
            value={`${performance.worstDay.toFixed(1)}%`}
            change={performance.worstDay}
            trend="down"
          />
          <StatCard
            label="Avg Daily"
            value={`+${performance.avgDaily.toFixed(1)}%`}
            change={performance.avgDaily}
            trend="up"
          />
          <StatCard
            label="Volatility"
            value={`${performance.volatility.toFixed(1)}%`}
          />
        </div>
      </div>
    </div>
  );
}
```

### AI Insights Screen

```tsx
function AIInsightsScreen() {
  const insights = useAIInsights();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="mb-8 text-3xl font-bold text-gray-900">
          AI Insights
        </h1>

        {/* Insights List */}
        <div className="space-y-6">
          {insights.map(insight => (
            <InsightCard
              key={insight.id}
              type={insight.severity === 'critical' ? 'critical' : insight.severity === 'warning' ? 'warning' : 'info'}
              title={insight.title}
              description={insight.text}
              confidence={insight.confidence}
              sources={insight.sources}
              onViewDetails={() => navigate(`/insights/${insight.id}`)}
            />
          ))}
        </div>

        {/* Correlation Analysis */}
        <section className="mt-12">
          <h2 className="mb-6 text-2xl font-bold text-gray-900">
            Correlation Analysis
          </h2>
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <CorrelationMatrix data={insights.correlations} />
          </div>
        </section>
      </div>
    </div>
  );
}
```

---

## Animation Implementation

### Using Framer Motion

```tsx
import { motion } from 'framer-motion';
import { pageTransitions, cardAnimations } from '@asset-tracker/design-system/tokens/motion';

function AnimatedCard({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: pageTransitions.fade.duration / 1000,
        ease: pageTransitions.fade.easing,
      }}
      whileHover={{
        y: cardAnimations.hover.y,
        boxShadow: cardAnimations.hover.shadow,
      }}
    >
      {children}
    </motion.div>
  );
}
```

### Value Change Animation

```tsx
import { motion, AnimatePresence } from 'framer-motion';
import { valueChangeAnimations } from '@asset-tracker/design-system/tokens/motion';

function AnimatedValue({ value, previousValue }) {
  const isPositive = value > previousValue;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={value}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{
          duration: valueChangeAnimations.fadeIn.duration / 1000,
          ease: valueChangeAnimations.fadeIn.easing,
        }}
        whileHover={isPositive ? {
          scale: valueChangeAnimations.positivePulse.scale,
        } : {}}
      >
        {value}
      </motion.div>
    </AnimatePresence>
  );
}
```

---

## Chart Implementation

### Using Recharts

```tsx
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { oceanColors } from '@asset-tracker/design-system/tokens/colors-extended';

function PerformanceLineChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={data}>
        <XAxis dataKey="date" stroke="#A3A3A3" />
        <YAxis stroke="#A3A3A3" />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #E8E8E8',
            borderRadius: '8px',
          }}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke={oceanColors[500]}
          strokeWidth={2}
          dot={false}
          animationDuration={1000}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
```

---

## Dark Mode Implementation

```tsx
import { darkModeColors } from '@asset-tracker/design-system/tokens/colors-extended';

function ThemedComponent({ theme }) {
  const colors = theme === 'dark' ? darkModeColors : lightColors;

  return (
    <div style={{ backgroundColor: colors.background.primary }}>
      {/* Content */}
    </div>
  );
}
```

---

## Best Practices

### 1. Color Usage
- Always use design tokens, not hardcoded colors
- Test color contrast ratios
- Support both light and dark modes

### 2. Typography
- Use semantic font sizes
- Maintain consistent line heights
- Use monospace for financial numbers

### 3. Animations
- Keep animations subtle and purposeful
- Respect `prefers-reduced-motion`
- Test performance (60 FPS target)

### 4. Responsive Design
- Mobile-first approach
- Test on multiple screen sizes
- Touch-friendly targets (44px minimum)

### 5. Accessibility
- Semantic HTML
- ARIA labels where needed
- Keyboard navigation
- Screen reader support

---

## Testing

### Visual Regression
```bash
npm run test:visual
```

### Component Testing
```bash
npm run test:components
```

### Accessibility Testing
```bash
npm run test:a11y
```

---

## Summary

This implementation guide provides:

✅ **Component Examples**: Real-world usage  
✅ **Animation Patterns**: Framer Motion examples  
✅ **Chart Integration**: Recharts setup  
✅ **Dark Mode**: Theme implementation  
✅ **Best Practices**: Development guidelines  
