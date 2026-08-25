import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Image,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useI18n} from '@/store/I18nProvider';
import {gold} from '@/theme/colors';

const BRAND_GOLD = gold[500];
const ICON_SIZE = 88;
const ICON_FADE_MS = 350;
const TITLE_PAINT_MS = 1400;
const HOLD_MS = 320;

const launchIcon = require('@/assets/images/launch-icon.png');

type Props = {
  onFinish?: () => void;
};

/** Centered brand title with gold paint reveal, icon below. */
export function SplashScreen({onFinish}: Props) {
  const {t} = useI18n();
  const title = t('brand.name');
  const fill = useRef(new Animated.Value(0)).current;
  const iconOpacity = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.94)).current;
  const [textSize, setTextSize] = useState({width: 0, height: 0});
  const finishedRef = useRef(false);

  const onTitleLayout = (event: LayoutChangeEvent) => {
    const {width, height} = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setTextSize({width, height});
    }
  };

  useEffect(() => {
    if (textSize.width === 0) return;

    const iconAnim = Animated.parallel([
      Animated.timing(iconOpacity, {
        toValue: 1,
        duration: ICON_FADE_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(iconScale, {
        toValue: 1,
        duration: ICON_FADE_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    const paintAnim = Animated.timing(fill, {
      toValue: textSize.width,
      duration: TITLE_PAINT_MS,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    });

    const sequence = Animated.sequence([iconAnim, paintAnim]);

    sequence.start(({finished}) => {
      if (!finished || finishedRef.current) return;
      finishedRef.current = true;
      setTimeout(() => onFinish?.(), HOLD_MS);
    });

    return () => sequence.stop();
  }, [fill, iconOpacity, iconScale, onFinish, textSize.width]);

  const titleStyle = styles.title;

  return (
    <View style={styles.root}>
      <View style={styles.brandStack}>
        <View style={styles.titleBlock}>
          <Text
            style={[titleStyle, styles.titleBase]}
            onLayout={onTitleLayout}>
            {title}
          </Text>

          {textSize.width > 0 ? (
            <View
              style={[
                styles.fillHost,
                {width: textSize.width, height: textSize.height},
              ]}
              pointerEvents="none">
              <Animated.View
                style={[
                  styles.fillClip,
                  {width: fill, height: textSize.height},
                ]}>
                <Text
                  style={[
                    titleStyle,
                    styles.titleGold,
                    {width: textSize.width},
                  ]}>
                  {title}
                </Text>
              </Animated.View>
            </View>
          ) : null}
        </View>

        <Animated.View
          style={{
            opacity: iconOpacity,
            transform: [{scale: iconScale}],
          }}>
          <Image
            source={launchIcon}
            style={styles.icon}
            accessibilityIgnoresInvertColors
            accessibilityLabel={title}
          />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#061018',
    paddingHorizontal: 24,
  },
  brandStack: {
    alignItems: 'center',
  },
  titleBlock: {
    position: 'relative',
    alignSelf: 'center',
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  titleBase: {
    color: 'rgba(255, 255, 255, 0.28)',
  },
  titleGold: {
    color: BRAND_GOLD,
  },
  fillHost: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  fillClip: {
    overflow: 'hidden',
  },
  icon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    marginTop: 24,
  },
});
