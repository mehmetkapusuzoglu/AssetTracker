import type {TextStyle} from 'react-native';

/**
 * App typography scale (system font).
 * Use these roles instead of one-off fontSize/fontWeight in screens.
 *
 * - display — hero numbers (portfolio total)
 * - title   — screen headings
 * - metric  — secondary figures (P&L, rates)
 * - caption — quiet labels / meta
 */
export const typography = {
  display: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.7,
    lineHeight: 38,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  metric: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.2,
    lineHeight: 16,
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyRole = keyof typeof typography;

/** Supporting text for body copy (subtitle, paragraphs). */
export const bodyText: TextStyle = {
  fontSize: 14,
  fontWeight: '400',
  letterSpacing: 0,
  lineHeight: 20,
};

/** Quieter than caption — meta labels under heroes / form hints. */
export const quietLabel: TextStyle = {
  fontSize: 11,
  fontWeight: '500',
  letterSpacing: 0.25,
  lineHeight: 14,
};
