import React, {useEffect} from 'react';
import {ActivityIndicator, StatusBar, StyleSheet} from 'react-native';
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
import {Screen} from '@/components/ui';

function NavigationRoot() {
  const {theme, colors} = useTheme();
  const {loading: authLoading} = useAuth();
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
    let unsubscribe: (() => void) | undefined;
    initValuationReminders()
      .then(fn => {
        unsubscribe = fn;
        openPortfolioIfReady();
      })
      .catch(err => console.warn('[valuation-reminder] init failed', err));
    return () => unsubscribe?.();
  }, []);

  useEffect(() => {
    if (authLoading) return;
    void recordAppOpenOnce();
  }, [authLoading]);

  return (
    <>
      <StatusBar
        barStyle={dim ? 'light-content' : 'dark-content'}
        backgroundColor={statusBarBg}
      />
      {authLoading ? (
        <Screen style={styles.boot}>
          <ActivityIndicator color={colors.primary} size="large" />
        </Screen>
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
  boot: {flex: 1, alignItems: 'center', justifyContent: 'center'},
});
