import React, {useCallback, useEffect, useState} from 'react';
import {StatusBar, StyleSheet} from 'react-native';
import {SplashScreen} from '@/components/SplashScreen';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {NavigationContainer, DefaultTheme, DarkTheme} from '@react-navigation/native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {AppProviders} from '@/store/AppProviders';
import {RootNavigator} from '@/navigation/RootNavigator';
import {
  navigationRef,
  openPortfolioIfReady,
} from '@/navigation/navigationRef';
import {useTheme} from '@/store/ThemeProvider';
import {useAuth} from '@/store/AuthProvider';
import {isDimThemeMode, getCanvasGradient} from '@/theme';
import {initValuationReminders} from '@/services/valuation-reminder';
import {recordAppOpenOnce} from '@/services/analytics-api';

/** Splash stays up until auth is ready and the title paint animation finishes. */
function NavigationRoot() {
  const {theme, colors} = useTheme();
  const {loading: authLoading} = useAuth();
  const [animDone, setAnimDone] = useState(false);
  const showSplash = authLoading || !animDone;
  const dim = isDimThemeMode(theme);
  const statusBarBg = getCanvasGradient(theme)[0];
  const navTheme = {
    ...(dim ? DarkTheme : DefaultTheme),
    colors: {
      ...(dim ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      card: colors.card,
      text: colors.textPrimary,
      border: colors.border,
      primary: colors.primary,
    },
  };

  useEffect(() => {
    if (authLoading) return;
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    initValuationReminders()
      .then(fn => {
        if (cancelled) {
          fn();
          return;
        }
        unsubscribe = fn;
        openPortfolioIfReady();
      })
      .catch(err => console.warn('[valuation-reminder] init failed', err));
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [authLoading]);

  const handleSplashFinish = useCallback(() => setAnimDone(true), []);

  useEffect(() => {
    if (showSplash) return;
    void recordAppOpenOnce();
  }, [showSplash]);

  return (
    <>
      <StatusBar
        barStyle={showSplash ? 'light-content' : dim ? 'light-content' : 'dark-content'}
        backgroundColor={showSplash ? '#061018' : statusBarBg}
      />
      {showSplash ? (
        <SplashScreen onFinish={handleSplashFinish} />
      ) : (
        <NavigationContainer
          ref={navigationRef}
          theme={navTheme}
          onReady={openPortfolioIfReady}>
          <RootNavigator />
        </NavigationContainer>
      )}
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppProviders>
          <NavigationRoot />
        </AppProviders>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
});
