# UI/UX Design System - Premium Finance Application

## Design Philosophy

### Core Principles

1. **Premium & Calm**: Sophisticated, non-anxiety-inducing interface
2. **Color Psychology**: Strategic use of colors to convey trust and stability
3. **Emotional Intelligence**: Handle gains/losses with empathy and calm
4. **Micro-interactions**: Delightful, purposeful animations
5. **Information Hierarchy**: Clear visual hierarchy for financial data

### Design Goals

- Create a sense of financial security and control
- Reduce anxiety around market volatility
- Make complex financial data accessible
- Provide delightful, premium user experience
- Build trust through transparency and clarity

---

## Color Palette

### Primary Palette - Deep Ocean Blues

**Rationale**: Blue conveys trust, stability, and professionalism. Deep ocean tones feel premium and calming.

```typescript
const primaryColors = {
  // Deep Ocean - Primary actions, key UI elements
  ocean50: '#E6F2FF',   // Lightest - backgrounds, subtle highlights
  ocean100: '#CCE5FF',
  ocean200: '#99CCFF',
  ocean300: '#66B2FF',
  ocean400: '#3399FF',
  ocean500: '#0080FF',  // Primary brand color
  ocean600: '#0066CC',  // Hover states
  ocean700: '#004C99',  // Active states
  ocean800: '#003366',  // Text on light
  ocean900: '#001933',  // Darkest
};
```

### Accent Palette - Warm Gold

**Rationale**: Gold represents value and success. Warm tones feel positive without being aggressive.

```typescript
const accentColors = {
  // Warm Gold - Positive values, highlights
  gold50: '#FFF9E6',
  gold100: '#FFF3CC',
  gold200: '#FFE799',
  gold300: '#FFDB66',
  gold400: '#FFCF33',
  gold500: '#FFC300',  // Primary accent
  gold600: '#CC9C00',
  gold700: '#997500',
  gold800: '#664E00',
  gold900: '#332700',
};
```

### Neutral Palette - Soft Grays

**Rationale**: Soft, warm grays reduce eye strain and create calm. Avoid harsh blacks.

```typescript
const neutralColors = {
  // Soft Grays - Text, backgrounds, borders
  gray50: '#FAFAFA',   // Lightest background
  gray100: '#F5F5F5',  // Card backgrounds
  gray200: '#E8E8E8',  // Borders, dividers
  gray300: '#D4D4D4',
  gray400: '#A3A3A3',  // Placeholder text
  gray500: '#737373',  // Secondary text
  gray600: '#525252',  // Body text
  gray700: '#404040',
  gray800: '#262626',  // Headings
  gray900: '#171717',  // Darkest text
};
```

### Semantic Colors - Emotional Intelligence

**Rationale**: Handle gains/losses with calm, non-anxiety-inducing colors.

```typescript
const semanticColors = {
  // Success - Gains (calm green, not bright)
  success: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    500: '#22C55E',   // Gains - calm green
    600: '#16A34A',
    700: '#15803D',
  },
  
  // Loss - Subtle, not alarming
  loss: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    500: '#EF4444',   // Losses - muted red
    600: '#DC2626',
    700: '#B91C1C',
  },
  
  // Warning - Gentle amber
  warning: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    500: '#F59E0B',
    600: '#D97706',
  },
  
  // Info - Soft blue
  info: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    500: '#3B82F6',
    600: '#2563EB',
  },
};
```

### Dark Mode Palette

**Rationale**: True dark with OLED optimization, maintaining calm premium feel.

```typescript
const darkModeColors = {
  background: {
    primary: '#0A0A0A',    // True black (OLED)
    secondary: '#141414',   // Cards
    tertiary: '#1F1F1F',    // Elevated elements
  },
  text: {
    primary: '#FAFAFA',     // Primary text
    secondary: '#D4D4D4',   // Secondary text
    tertiary: '#A3A3A3',   // Tertiary text
  },
  borders: {
    default: '#2A2A2A',
    subtle: '#1F1F1F',
  },
};
```

### Color Usage Guidelines

#### Gains/Losses Display

**Gains**:
- Use calm green (`success.500`) - not bright/lime
- Add subtle gold accent for emphasis
- Never use alarming bright green
- Include gentle upward arrow animation

**Losses**:
- Use muted red (`loss.500`) - not bright/crimson
- Soften with gray undertones
- Never use alarming bright red
- Include gentle downward arrow animation
- Always show in context (percentage, not just color)

**Neutral/Zero**:
- Use soft gray (`gray.400`)
- No emotional color association
- Calm, factual presentation

---

## Typography

### Font Families

```typescript
const typography = {
  // Primary - Modern, readable sans-serif
  fontFamily: {
    primary: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    // Inter: Clean, professional, excellent readability
    
    // Secondary - For numbers and financial data
    mono: 'JetBrains Mono, "SF Mono", Monaco, monospace',
    // JetBrains Mono: Clear numbers, good for financial data
  },
};
```

### Type Scale

```typescript
const typeScale = {
  // Display - Hero numbers, total values
  display: {
    size: '4rem',      // 64px
    lineHeight: 1.1,
    weight: 700,
    letterSpacing: '-0.02em',
  },
  
  // H1 - Main headings
  h1: {
    size: '2.5rem',    // 40px
    lineHeight: 1.2,
    weight: 700,
    letterSpacing: '-0.01em',
  },
  
  // H2 - Section headings
  h2: {
    size: '2rem',      // 32px
    lineHeight: 1.3,
    weight: 600,
  },
  
  // H3 - Subsection headings
  h3: {
    size: '1.5rem',    // 24px
    lineHeight: 1.4,
    weight: 600,
  },
  
  // Body Large - Important text
  bodyLarge: {
    size: '1.125rem',  // 18px
    lineHeight: 1.6,
    weight: 400,
  },
  
  // Body - Default text
  body: {
    size: '1rem',      // 16px
    lineHeight: 1.6,
    weight: 400,
  },
  
  // Body Small - Secondary text
  bodySmall: {
    size: '0.875rem',  // 14px
    lineHeight: 1.5,
    weight: 400,
  },
  
  // Caption - Labels, metadata
  caption: {
    size: '0.75rem',   // 12px
    lineHeight: 1.4,
    weight: 400,
  },
};
```

### Typography Usage

**Financial Numbers**:
- Use monospace font for alignment
- Display numbers: `display` or `h1` size
- Emphasize with weight, not size
- Always include currency symbol

**Headings**:
- Use `h1` for page titles
- Use `h2` for major sections
- Use `h3` for subsections
- Maintain clear hierarchy

**Body Text**:
- Use `body` for default text
- Use `bodyLarge` for emphasis
- Use `bodySmall` for secondary info
- Maintain comfortable line height (1.6)

---

## Motion & Animation

### Animation Principles

1. **Purposeful**: Every animation has a reason
2. **Subtle**: Don't distract from content
3. **Smooth**: 60 FPS performance
4. **Fast**: Quick transitions (200-300ms)
5. **Natural**: Ease-in-out curves

### Timing Functions

```typescript
const easing = {
  // Standard transitions
  standard: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
  
  // Entrances (ease-out)
  enter: 'cubic-bezier(0.0, 0.0, 0.2, 1)',
  
  // Exits (ease-in)
  exit: 'cubic-bezier(0.4, 0.0, 1, 1)',
  
  // Bounce (for positive feedback)
  bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  
  // Smooth (for value changes)
  smooth: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
};
```

### Duration Guidelines

```typescript
const durations = {
  instant: 0,
  fast: 150,      // Micro-interactions
  normal: 250,    // Standard transitions
  slow: 350,      // Complex animations
  slower: 500,    // Page transitions
};
```

### Micro-interactions

#### Value Changes

```typescript
// Portfolio value update
const valueChangeAnimation = {
  // Fade in new value
  fadeIn: {
    duration: 300,
    easing: 'ease-out',
  },
  
  // Subtle scale on positive change
  positivePulse: {
    scale: 1.02,
    duration: 200,
    easing: 'ease-out',
  },
  
  // Gentle shake on negative (subtle)
  negativeShake: {
    translateX: [-2, 2, -2, 2, 0],
    duration: 400,
    easing: 'ease-in-out',
  },
};
```

#### Button Interactions

```typescript
const buttonAnimations = {
  hover: {
    scale: 1.02,
    duration: 150,
    easing: 'ease-out',
  },
  active: {
    scale: 0.98,
    duration: 100,
    easing: 'ease-in',
  },
  ripple: {
    scale: 2,
    opacity: [0.3, 0],
    duration: 400,
    easing: 'ease-out',
  },
};
```

#### Card Interactions

```typescript
const cardAnimations = {
  hover: {
    y: -4,
    shadow: '0 12px 24px rgba(0,0,0,0.1)',
    duration: 200,
    easing: 'ease-out',
  },
  tap: {
    scale: 0.98,
    duration: 100,
    easing: 'ease-in',
  },
};
```

### Page Transitions

```typescript
const pageTransitions = {
  // Fade transition
  fade: {
    opacity: [0, 1],
    duration: 250,
    easing: 'ease-in-out',
  },
  
  // Slide transition
  slide: {
    x: [20, 0],
    opacity: [0, 1],
    duration: 300,
    easing: 'ease-out',
  },
};
```

### Chart Animations

```typescript
const chartAnimations = {
  // Line chart draw
  lineDraw: {
    pathLength: [0, 1],
    duration: 1000,
    easing: 'ease-out',
  },
  
  // Bar chart reveal
  barReveal: {
    scaleY: [0, 1],
    duration: 600,
    easing: 'ease-out',
    stagger: 50, // Delay between bars
  },
  
  // Value update
  valueUpdate: {
    opacity: [0.5, 1],
    scale: [0.95, 1],
    duration: 300,
    easing: 'ease-out',
  },
};
```

---

## Component Hierarchy

### Layout Structure

```
App
├── Navigation (Top Bar)
│   ├── Logo
│   ├── Navigation Items
│   └── User Menu
│
├── Main Content Area
│   ├── Dashboard
│   │   ├── Hero Section (Total Value)
│   │   ├── Quick Stats
│   │   ├── Asset Breakdown
│   │   └── Recent Activity
│   │
│   ├── Assets View
│   │   ├── Asset List
│   │   ├── Asset Details
│   │   └── Add Asset
│   │
│   ├── Performance
│   │   ├── Time Period Selector
│   │   ├── Performance Chart
│   │   └── Performance Metrics
│   │
│   └── AI Insights
│       ├── Insights List
│       ├── Insight Detail
│       └── Correlation View
│
└── Footer (Optional)
```

### Component Priority

1. **Hero Components**: Total value, key metrics
2. **Primary Actions**: Add asset, view details
3. **Secondary Information**: Historical data, trends
4. **Tertiary Information**: Metadata, settings

---

## Screen Designs

### 1. Dashboard Screen

#### Layout

```
┌─────────────────────────────────────────────────────────┐
│  Logo              Navigation              User Menu   │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Total Portfolio Value                            │   │
│  │  $125,450.00                                      │   │
│  │  +$2,340.50 (+1.9%) today  ↗                      │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐│
│  │ Today    │  │ Week     │  │ Month    │  │ Year     ││
│  │ +1.9%    │  │ +5.2%    │  │ +12.4%   │  │ +28.7%   ││
│  │ ↗        │  │ ↗        │  │ ↗        │  │ ↗        ││
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘│
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Asset Breakdown                                  │   │
│  │  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐         │   │
│  │  │Stock │  │Gold  │  │Cash  │  │Curr. │         │   │
│  │  │45%   │  │30%   │  │15%   │  │10%   │         │   │
│  │  └──────┘  └──────┘  └──────┘  └──────┘         │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Performance Chart (7 days)                        │   │
│  │  [Line Chart]                                       │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  AI Insights Preview                              │   │
│  │  "Gold offsets currency volatility"               │   │
│  │  View All Insights →                              │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

#### Design Specifications

**Hero Section**:
- Background: Subtle gradient (ocean50 to white)
- Total Value: Display size, monospace font
- Change Indicator: Calm green/gold for gains, muted red for losses
- Animation: Gentle fade-in, subtle pulse on positive change

**Quick Stats Cards**:
- Background: White with subtle shadow
- Border radius: 12px
- Hover: Lift animation (y: -4px)
- Icons: Subtle, not overwhelming

**Asset Breakdown**:
- Visual: Donut chart or horizontal bars
- Colors: Distinct but harmonious
- Animation: Staggered reveal

---

### 2. Asset Breakdown Screen

#### Layout

```
┌─────────────────────────────────────────────────────────┐
│  ← Back    Asset Breakdown                               │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Filter: [All] [Stocks] [Gold] [Cash] [Currency]│   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  AAPL - Apple Inc.                    $45,200.00  │   │
│  │  100 shares @ $452.00                +$2,100.00 │   │
│  │  ────────────────────────────────────────────────│   │
│  │  [Chart] [Details] [Edit]                         │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  GOLD - Gold                        $37,500.00   │   │
│  │  30 oz @ $1,250.00                 +$450.00     │   │
│  │  ────────────────────────────────────────────────│   │
│  │  [Chart] [Details] [Edit]                         │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  USD - US Dollar                    $18,750.00   │   │
│  │  $18,750.00                         +$0.00       │   │
│  │  ────────────────────────────────────────────────│   │
│  │  [Chart] [Details] [Edit]                         │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  [+ Add Asset]                                           │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

#### Design Specifications

**Asset Cards**:
- Background: White
- Border: Subtle (gray200)
- Hover: Lift + shadow increase
- Spacing: Comfortable (24px between cards)

**Value Display**:
- Primary value: Large, monospace
- Change: Smaller, color-coded
- Alignment: Right-aligned for numbers

**Actions**:
- Buttons: Subtle, icon + text
- Hover: Gentle scale
- Active: Press feedback

---

### 3. Historical Performance Screen

#### Layout

```
┌─────────────────────────────────────────────────────────┐
│  ← Back    Performance                                  │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  [1D] [1W] [1M] [3M] [1Y] [All]                  │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │                                                   │   │
│  │         [Line Chart - Interactive]                │   │
│  │                                                   │   │
│  │  $125,450                                         │   │
│  │  +28.7% from start                                │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐│
│  │ Best Day │  │ Worst Day│  │ Avg Daily│  │ Volatility││
│  │ +5.2%    │  │ -2.1%    │  │ +0.3%    │  │ 12.4%    ││
│  │ ↗        │  │ ↘        │  │ ↗        │  │          ││
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘│
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Performance by Asset                            │   │
│  │  [Bar Chart]                                     │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

#### Design Specifications

**Time Period Selector**:
- Active: Ocean500 background
- Inactive: Transparent with border
- Hover: Subtle background change
- Animation: Smooth transition

**Chart**:
- Line color: Ocean500
- Grid: Subtle gray200
- Tooltip: Elegant, non-intrusive
- Animation: Smooth line draw

**Metrics Cards**:
- Consistent with dashboard cards
- Color-coded values
- Icons: Subtle, meaningful

---

### 4. AI Insights Panel

#### Layout

```
┌─────────────────────────────────────────────────────────┐
│  ← Back    AI Insights                                   │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  💡 "Gold offsets your currency volatility"      │   │
│  │                                                   │   │
│  │  Based on historical data over the past 6 months, │   │
│  │  gold appears to move in the opposite direction  │   │
│  │  of USD in your portfolio...                      │   │
│  │                                                   │   │
│  │  Confidence: 85%                                 │   │
│  │  [View Details] [Dismiss]                        │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  ⚠️  "Portfolio concentration in tech stocks"     │   │
│  │                                                   │   │
│  │  Your portfolio shows significant concentration  │   │
│  │  in technology stocks, representing approximately│   │
│  │  60% of total value...                           │   │
│  │                                                   │   │
│  │  Confidence: 92%                                 │   │
│  │  [View Details] [Dismiss]                        │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
│  ┌─────────────────────────────────────────────────┐   │
│  │  📊 Correlation Analysis                          │   │
│  │  [Correlation Matrix Visualization]              │   │
│  └─────────────────────────────────────────────────┘   │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

#### Design Specifications

**Insight Cards**:
- Background: Subtle tint based on severity
- Border: Left accent bar (color-coded)
- Icon: Meaningful, not overwhelming
- Text: Clear, readable, not dense

**Severity Indicators**:
- Info: Ocean500 accent
- Warning: Gold500 accent
- Critical: Loss500 accent (muted)

**Confidence Indicator**:
- Progress bar: Subtle
- Percentage: Clear but not prominent
- Color: Based on confidence level

---

## Component Specifications

### Value Display Component

```typescript
interface ValueDisplayProps {
  value: Money;
  change?: Money;
  changePercentage?: number;
  size?: 'display' | 'large' | 'medium';
  showChange?: boolean;
  animated?: boolean;
}

// Design:
// - Monospace font for numbers
// - Right-aligned for consistency
// - Color-coded change (calm green/muted red)
// - Subtle animation on update
// - Currency symbol always visible
```

### Stat Card Component

```typescript
interface StatCardProps {
  label: string;
  value: string | number;
  change?: number;
  icon?: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
}

// Design:
// - White background
// - Subtle shadow
// - Rounded corners (12px)
// - Hover: Lift animation
// - Icon: Subtle, left-aligned
```

### Chart Component

```typescript
interface ChartProps {
  data: ChartData[];
  type: 'line' | 'bar' | 'area';
  color?: string;
  animated?: boolean;
}

// Design:
// - Smooth curves
// - Subtle grid
// - Elegant tooltip
// - Animated on load
// - Interactive hover states
```

### Insight Card Component

```typescript
interface InsightCardProps {
  type: 'info' | 'warning' | 'critical';
  title: string;
  description: string;
  confidence: number;
  sources?: DataSource[];
}

// Design:
// - Left accent bar (color-coded)
// - Icon + title
// - Clear description
// - Confidence indicator
// - Action buttons
```

---

## Accessibility

### Color Contrast

- Text on background: WCAG AA minimum (4.5:1)
- Interactive elements: WCAG AA minimum
- Focus indicators: Clear, visible

### Motion Preferences

- Respect `prefers-reduced-motion`
- Provide reduced motion alternatives
- Essential animations only when reduced

### Keyboard Navigation

- All interactive elements keyboard accessible
- Clear focus indicators
- Logical tab order

---

## Responsive Design

### Breakpoints

```typescript
const breakpoints = {
  mobile: '0px',
  tablet: '768px',
  desktop: '1024px',
  wide: '1440px',
};
```

### Mobile Adaptations

- Stack cards vertically
- Simplified navigation
- Touch-friendly targets (44px minimum)
- Swipe gestures for charts

---

## Summary

This design system provides:

✅ **Premium Feel**: Sophisticated, calm interface  
✅ **Color Psychology**: Trust-building, non-anxiety colors  
✅ **Emotional Intelligence**: Calm handling of gains/losses  
✅ **Micro-interactions**: Delightful, purposeful animations  
✅ **Clear Hierarchy**: Easy to scan and understand  
✅ **Accessibility**: WCAG compliant, inclusive design  
