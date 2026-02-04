# Component Specifications

## ValueDisplay Component

### Purpose
Display financial values with calm, non-anxiety-inducing change indicators.

### Props
```typescript
interface ValueDisplayProps {
  value: Money;
  change?: Money;
  changePercentage?: number;
  size?: 'display' | 'large' | 'medium' | 'small';
  showChange?: boolean;
  animated?: boolean;
}
```

### Design Rules
1. **Monospace Font**: Use JetBrains Mono for numbers
2. **Color Coding**: 
   - Gains: Calm green (#22C55E)
   - Losses: Muted red (#EF4444)
   - Neutral: Soft gray
3. **Animation**: 
   - Fade in on value change
   - Subtle pulse on positive change
   - Gentle shake on negative (optional, subtle)
4. **Layout**: 
   - Value: Large, prominent
   - Change: Smaller, below value
   - Always show currency code

### Usage Example
```tsx
<ValueDisplay
  value={Money.create(125450.00, Currency.create('USD'))}
  change={Money.create(2340.50, Currency.create('USD'))}
  changePercentage={1.9}
  size="display"
  animated
/>
```

---

## StatCard Component

### Purpose
Display a single statistic with optional trend indicator.

### Props
```typescript
interface StatCardProps {
  label: string;
  value: string | number;
  change?: number;
  icon?: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  onClick?: () => void;
}
```

### Design Rules
1. **Background**: White with subtle shadow
2. **Hover**: Lift animation (y: -4px)
3. **Border Radius**: 12px
4. **Spacing**: Comfortable padding (24px)
5. **Typography**: 
   - Label: Small, gray
   - Value: Large, bold
   - Change: Color-coded

### Usage Example
```tsx
<StatCard
  label="Today"
  value="+1.9%"
  change={1.9}
  trend="up"
  icon={<TrendUpIcon />}
/>
```

---

## InsightCard Component

### Purpose
Display AI-generated insights with severity indicators.

### Props
```typescript
interface InsightCardProps {
  type: 'info' | 'warning' | 'critical';
  title: string;
  description: string;
  confidence: number;
  sources?: DataSource[];
  onViewDetails?: () => void;
  onDismiss?: () => void;
}
```

### Design Rules
1. **Left Accent Bar**: Color-coded by severity
2. **Background**: Subtle tint matching severity
3. **Icon**: Meaningful, not overwhelming
4. **Confidence**: Progress bar indicator
5. **Actions**: Clear, accessible buttons

### Usage Example
```tsx
<InsightCard
  type="info"
  title="Gold offsets currency volatility"
  description="Based on historical data..."
  confidence={0.85}
  onViewDetails={() => navigate('/insights/123')}
/>
```

---

## Chart Components

### LineChart

**Purpose**: Display time-series data (portfolio value over time)

**Design Rules**:
- Smooth curves (bezier interpolation)
- Subtle grid lines (gray200)
- Elegant tooltip on hover
- Animated line draw on load
- Color: Ocean500 for primary line

**Animation**:
- Line draws from left to right
- Duration: 1000ms
- Easing: ease-out

### BarChart

**Purpose**: Display categorical data (asset breakdown)

**Design Rules**:
- Rounded top corners
- Distinct but harmonious colors
- Staggered reveal animation
- Interactive hover states

**Animation**:
- Bars scale from bottom
- Stagger: 50ms between bars
- Duration: 600ms per bar

---

## Navigation Components

### TopBar

**Layout**:
```
[Logo] [Nav Items]                    [User Menu]
```

**Design Rules**:
- Height: 64px
- Background: White (light) / Dark (dark mode)
- Border bottom: Subtle (gray200)
- Sticky: Yes

### Sidebar (Mobile/Tablet)

**Design Rules**:
- Slide in from left
- Overlay background
- Smooth animation
- Touch-friendly targets

---

## Form Components

### Input

**Design Rules**:
- Border: Subtle gray
- Focus: Ocean500 border
- Error: Loss500 border
- Padding: Comfortable (12px)
- Border radius: 8px

### Button

**Variants**:
- Primary: Ocean500 background
- Secondary: Transparent with border
- Ghost: Text only

**States**:
- Hover: Scale 1.02
- Active: Scale 0.98
- Disabled: Opacity 0.5

---

## Loading States

### Skeleton Loaders

**Design Rules**:
- Match content structure
- Subtle shimmer animation
- Use actual content dimensions
- Not too bright (gray200)

### Spinner

**Design Rules**:
- Ocean500 color
- Smooth rotation
- Size: Appropriate to context

---

## Empty States

### No Data

**Design Rules**:
- Friendly illustration
- Clear message
- Action button (if applicable)
- Not alarming or negative

### Error States

**Design Rules**:
- Calm error message
- Helpful guidance
- Retry action
- Not blaming user

---

## Responsive Breakpoints

### Mobile (< 768px)
- Stack cards vertically
- Full-width components
- Simplified navigation
- Touch-friendly targets (44px min)

### Tablet (768px - 1024px)
- 2-column layouts
- Sidebar navigation
- Medium-sized components

### Desktop (> 1024px)
- Multi-column layouts
- Top navigation
- Larger components
- Hover states active

---

## Accessibility Guidelines

### Color Contrast
- Text: WCAG AA minimum (4.5:1)
- Interactive: WCAG AA minimum
- Focus indicators: Clear, visible

### Keyboard Navigation
- All interactive elements accessible
- Logical tab order
- Clear focus indicators
- Skip links for main content

### Screen Readers
- Semantic HTML
- ARIA labels where needed
- Alt text for images
- Descriptive link text

### Motion
- Respect `prefers-reduced-motion`
- Provide reduced motion alternatives
- Essential animations only when reduced

---

## Implementation Notes

### CSS-in-JS (Styled Components / Emotion)
```typescript
const StyledValueDisplay = styled.div`
  font-family: 'JetBrains Mono', monospace;
  transition: all ${durations.normal}ms ${easing.standard};
`;
```

### Tailwind CSS
```html
<div class="font-mono text-4xl font-bold text-gray-900">
  $125,450.00
</div>
```

### Framer Motion
```typescript
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.3, ease: 'easeOut' }}
>
  {content}
</motion.div>
```

---

## Testing Guidelines

### Visual Regression
- Test all component states
- Test light/dark modes
- Test responsive breakpoints
- Test with real data

### Interaction Testing
- Test hover states
- Test click/tap interactions
- Test keyboard navigation
- Test animations

### Accessibility Testing
- Screen reader testing
- Keyboard navigation
- Color contrast checking
- Focus management
