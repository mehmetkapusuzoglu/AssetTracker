import React from 'react';
import {StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import {CONTENT_MAX_WIDTH, isTabletDevice} from '@/utils/layout';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Constrains main content width on iPad; full width on iPhone. */
export function ContentWidth({children, style}: Props) {
  const isTablet = isTabletDevice();

  return (
    <View style={[styles.base, isTablet && styles.tablet, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    width: '100%',
  },
  tablet: {
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
});
