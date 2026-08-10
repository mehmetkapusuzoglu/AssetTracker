import React, {useId, useMemo} from 'react';
import {StyleSheet, useWindowDimensions, View} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {useTheme} from '@/store/ThemeProvider';
import {getCanvasGradient} from '@/theme';

/** Absolute full-bleed canvas gradient behind screen content. */
export function ScreenBackground() {
  const {theme, colors} = useTheme();
  const {width, height} = useWindowDimensions();
  const reactId = useId().replace(/:/g, '');
  const gradientId = `screenCanvas-${reactId}`;
  const [top, mid, bottom] = useMemo(
    () => getCanvasGradient(theme),
    [theme],
  );

  return (
    <View
      pointerEvents="none"
      style={[styles.fill, {backgroundColor: colors.background}]}>
      <Svg width={width} height={height} style={styles.fill}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0.15" y2="1">
            <Stop offset="0" stopColor={top} stopOpacity="1" />
            <Stop offset="0.48" stopColor={mid} stopOpacity="1" />
            <Stop offset="1" stopColor={bottom} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect
          x={0}
          y={0}
          width={width}
          height={height}
          fill={`url(#${gradientId})`}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject,
  },
});
