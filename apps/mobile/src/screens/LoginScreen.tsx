import React, {useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {CommonActions} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {Banner, Button, Input, Screen, Subtitle, Title} from '@/components/ui';
import {useAuth} from '@/store/AuthProvider';
import {useAlert} from '@/store/AlertProvider';
import {useToast} from '@/store/ToastProvider';
import {usePortfolio} from '@/store/PortfolioProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {getAuthErrorMessage} from '@/utils/auth-errors';
import type {AuthStackParamList} from '@/navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({navigation}: Props) {
  const {signIn, configured} = useAuth();
  const {syncCloud} = usePortfolio();
  const {showAlert} = useAlert();
  const {show: showToast} = useToast();
  const {t} = useI18n();
  const {colors} = useTheme();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const dismissAuth = () => {
    const rootNavigation = navigation.getParent();
    if (rootNavigation?.canGoBack()) {
      rootNavigation.goBack();
      return;
    }
    rootNavigation?.dispatch(
      CommonActions.navigate({
        name: 'MainTabs',
        params: {screen: 'Portfolio'},
      }),
    );
  };

  const goToPortfolio = () => {
    const rootNavigation = navigation.getParent();
    rootNavigation?.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: 'MainTabs', params: {screen: 'Portfolio'}}],
      }),
    );
  };

  const promptCloudSync = async () => {
    const pressed = await showAlert({
      title: t('auth.syncPromptTitle'),
      message: t('auth.syncPromptMessage'),
      tone: 'info',
      buttons: [
        {text: t('auth.syncNo'), style: 'cancel'},
        {text: t('auth.syncYes'), style: 'default'},
      ],
    });

    if (pressed !== t('auth.syncYes')) {
      showToast(t('auth.syncSkipped'), 'info');
      return;
    }

    const result = await syncCloud();
    if (!result.ok) {
      showToast(t(result.error || 'auth.syncError'), 'error');
      return;
    }
    showToast(t('auth.syncSuccess'), 'success');
  };

  const onSubmit = async () => {
    setError('');
    if (!configured) {
      setError(t('auth.firebaseMissing'));
      return;
    }
    setLoading(true);
    try {
      await signIn(email, password);
      await promptCloudSync();
      goToPortfolio();
    } catch (e) {
      setError(getAuthErrorMessage(e, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <View style={styles.flex}>
        <Pressable
          onPress={dismissAuth}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          hitSlop={8}
          style={[
            styles.closeBtn,
            {
              top: Math.max(insets.top, 8) + 4,
              backgroundColor: colors.surface,
              borderColor: colors.primary,
            },
          ]}>
          <Icon name="x" size={22} color={colors.primary} />
        </Pressable>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}>
          <ScrollView
            contentContainerStyle={[
              styles.content,
              {paddingTop: Math.max(insets.top, 8) + 56},
            ]}
            keyboardShouldPersistTaps="handled">
            <View style={[styles.hero, {backgroundColor: colors.primarySoft}]}>
              <Text style={[styles.brand, {color: colors.primary}]}>
                {t('brand.name')}
              </Text>
              <Text style={[styles.tagline, {color: colors.textSecondary}]}>
                {t('brand.tagline')}
              </Text>
            </View>
            <Title>{t('auth.loginTitle')}</Title>
            <Subtitle>{t('auth.registerHint')}</Subtitle>
            {!configured ? (
              <Banner text={t('auth.firebaseMissing')} tone="warning" />
            ) : null}
            {error ? <Banner text={error} tone="error" /> : null}
            <View style={styles.form}>
              <Input
                label={t('auth.email')}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <Input
                label={t('auth.password')}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
              <Button
                label={t('auth.login')}
                onPress={onSubmit}
                loading={loading}
              />
              <Button
                label={t('auth.noAccount')}
                variant="ghost"
                onPress={() => navigation.navigate('Register')}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  closeBtn: {
    position: 'absolute',
    right: 16,
    zIndex: 20,
    elevation: 8,
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {padding: 20},
  hero: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
  },
  brand: {fontSize: 32, fontWeight: '800', letterSpacing: -0.5},
  tagline: {marginTop: 6, fontSize: 15},
  form: {marginTop: 20, gap: 4},
});
