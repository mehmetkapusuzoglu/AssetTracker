# Design System Guide

## Overview

Our design system is built on principles of modern elegance, visual appeal, and eye-friendly design. It uses color psychology to create a show-focused, visually striking interface that doesn't strain the eyes.

## Color Psychology

### Primary Colors (Deep Blues & Teals)
- **Purpose**: Convey trust, stability, and professionalism
- **Usage**: Primary actions, navigation, key UI elements
- **Psychology**: Blue is associated with trust, reliability, and financial stability

### Accent Colors (Gold/Amber)
- **Purpose**: Highlight value, wealth, and important information
- **Usage**: Positive values, gains, premium features
- **Psychology**: Gold represents wealth, success, and value

### Neutral Palette (Soft Grays)
- **Purpose**: Reduce eye strain, provide contrast
- **Usage**: Backgrounds, text, borders
- **Psychology**: Neutral colors reduce visual fatigue

## Design Principles

### 1. Visual Hierarchy
- Use size, color, and spacing to guide user attention
- Most important information should be most prominent
- Progressive disclosure for complex information

### 2. Micro-interactions
- Subtle animations provide feedback
- Smooth transitions between states
- Haptic feedback on mobile devices

### 3. Glassmorphism
- Subtle frosted glass effects for depth
- Modern, elegant aesthetic
- Use sparingly for emphasis

### 4. Accessibility
- WCAG 2.1 AA compliance
- Sufficient color contrast ratios
- Keyboard navigation support
- Screen reader compatibility

## Animation Guidelines

### Principles
- **Purposeful**: Every animation should have a reason
- **Subtle**: Don't distract from content
- **Smooth**: 60 FPS performance target
- **Fast**: Quick transitions (200-300ms)

### Common Animations
- **Fade**: 200ms ease-in-out
- **Slide**: 300ms ease-out
- **Scale**: 200ms spring animation
- **Color transitions**: 150ms ease-in-out

## Typography

### Font Stack
- **Primary**: Inter (modern, readable)
- **Monospace**: JetBrains Mono (for numbers, code)

### Hierarchy
- **Headings**: Bold, larger sizes
- **Body**: Regular weight, readable size
- **Labels**: Medium weight, smaller size

## Spacing System

8px base unit system:
- xs: 4px
- sm: 8px
- md: 16px
- lg: 24px
- xl: 32px
- 2xl: 48px
- 3xl: 64px
- 4xl: 96px

## Dark Mode

### OLED Optimization
- True black (#0a0a0a) for backgrounds
- Reduces power consumption on OLED screens
- Better contrast for dark environments

### Color Adjustments
- Lighter shades for better contrast
- Maintained color relationships
- Consistent visual hierarchy

## Component Guidelines

### Buttons
- Primary: Solid background, high contrast
- Secondary: Outlined, lower emphasis
- Ghost: Text only, minimal emphasis

### Cards
- Subtle shadows for depth
- Rounded corners (8-12px)
- Padding: md to lg spacing

### Forms
- Clear labels and placeholders
- Immediate validation feedback
- Accessible error messages

## Implementation

### Web (Tailwind CSS)
```typescript
import { colors, spacing } from '@asset-tracker/design-system';

// Use in Tailwind config
```

### Mobile (NativeWind)
```typescript
import { colors } from '@asset-tracker/design-system';

// Use with NativeWind classes
```

## Best Practices

1. **Consistency**: Use design tokens, not hardcoded values
2. **Accessibility**: Always check contrast ratios
3. **Performance**: Optimize animations for 60 FPS
4. **Responsiveness**: Test on multiple screen sizes
5. **Dark Mode**: Always design for both themes
