import React, {useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {CommonActions} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Banner, Button, Input, Screen, Subtitle, Title} from '@/components/ui';
import {useAuth} from '@/store/AuthProvider';
import {useToast} from '@/store/ToastProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {getAuthErrorMessage} from '@/utils/auth-errors';
import {getChipColors} from '@/theme';
import {
  MEMBERSHIP_PLAN_LIST,
  type MembershipPlanId,
} from '@/utils/membership';
import type {AuthStackParamList} from '@/navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({navigation}: Props) {
  const {signUp, configured} = useAuth();
  const {show: showToast} = useToast();
  const {t} = useI18n();
  const {colors} = useTheme();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [planId, setPlanId] = useState<MembershipPlanId>('standard');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const goToPortfolio = () => {
    const rootNavigation = navigation.getParent();
    rootNavigation?.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: 'MainTabs', params: {screen: 'Portfolio'}}],
      }),
    );
  };

  const onSubmit = async () => {
    setError('');
    if (password.length < 6) {
      const message = t('auth.passwordMin');
      setError(message);
      showToast(message, 'error');
      return;
    }
    if (!configured) {
      const message = t('auth.firebaseMissing');
      setError(message);
      showToast(message, 'error');
      return;
    }
    setLoading(true);
    try {
      await signUp(email, password, displayName, planId);
      showToast(t('auth.registerSuccess'), 'success');
      setTimeout(() => {
        goToPortfolio();
      }, 900);
    } catch (e) {
      const message = getAuthErrorMessage(e, t, 'auth.errorRegister');
      setError(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content}>
          <Title>{t('auth.registerTitle')}</Title>
          <Subtitle>{t('auth.registerHint')}</Subtitle>
          {error ? <Banner text={error} tone="error" /> : null}
          <View style={styles.form}>
            <Input
              label={t('auth.displayName')}
              value={displayName}
              onChangeText={setDisplayName}
            />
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
            <Text style={[styles.label, {color: colors.textSecondary}]}>
              {t('auth.membershipPlan')}
            </Text>
            <View style={styles.plans}>
              {MEMBERSHIP_PLAN_LIST.map(plan => {
                const active = plan.id === planId;
                const chip = getChipColors(colors, active);
                return (
                  <TouchableOpacity
                    key={plan.id}
                    onPress={() => setPlanId(plan.id)}
                    style={[
                      styles.planChip,
                      {
                        backgroundColor: chip.backgroundColor,
                        borderColor: chip.borderColor,
                      },
                    ]}>
                    <Text
                      style={{
                        color: chip.color,
                        fontWeight: '600',
                      }}>
                      {t(`plans.${plan.id}.name`)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Button
              label={t('auth.register')}
              onPress={onSubmit}
              loading={loading}
            />
            <Button
              label={t('auth.hasAccount')}
              variant="ghost"
              onPress={() => navigation.navigate('Login')}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  content: {padding: 20, paddingTop: 48},
  form: {marginTop: 20},
  label: {fontSize: 13, marginBottom: 8, fontWeight: '500'},
  plans: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16},
  planChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
