import React, {useEffect, useState} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {Button, Input, Subtitle, Title} from '@/components/ui';
import {useAuth} from '@/store/AuthProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {useToast} from '@/store/ToastProvider';
import {sendContactMessage} from '@/services/contact-api';

type Props = {
  visible: boolean;
  onClose: () => void;
};

/** TR mobile mask: 0(5__) ___ __ __ */
function formatTrPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('90') && digits.length > 10) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  digits = digits.slice(0, 10);
  if (!digits) return '';

  const d = digits;
  let out = '0(';
  out += d.slice(0, Math.min(3, d.length));
  if (d.length < 3) return out;
  out += ')';
  if (d.length === 3) return out;
  out += ` ${d.slice(3, Math.min(6, d.length))}`;
  if (d.length <= 6) return out;
  out += ` ${d.slice(6, Math.min(8, d.length))}`;
  if (d.length <= 8) return out;
  out += ` ${d.slice(8, 10)}`;
  return out;
}

export function ContactModal({visible, onClose}: Props) {
  const {t} = useI18n();
  const {colors} = useTheme();
  const {show: showToast} = useToast();
  const {user, profile} = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(profile?.displayName?.trim() || user?.displayName?.trim() || '');
    setEmail(profile?.email?.trim() || user?.email?.trim() || '');
    setPhone('');
    setSubject('');
    setMessage('');
  }, [
    visible,
    profile?.displayName,
    profile?.email,
    user?.displayName,
    user?.email,
  ]);

  const onSubmit = async () => {
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      showToast(t('contact.validation'), 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const result = await sendContactMessage({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      if (!result.ok) {
        const msg =
          result.error === 'contact.error' ? t('contact.error') : result.error;
        showToast(msg, 'error');
        return;
      }
      showToast(t('contact.success'), 'success');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => {
        if (!submitting) onClose();
      }}>
      <SafeAreaView
        style={[styles.safe, {backgroundColor: colors.background}]}
        edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.brand, {color: colors.primary}]}>
                {t('brand.name')}
              </Text>
              <Title>{t('contact.title')}</Title>
              <Subtitle>{t('contact.subtitle')}</Subtitle>
            </View>
            <Pressable
              onPress={onClose}
              disabled={submitting}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('contact.cancel')}
              style={[
                styles.closeBtn,
                {borderColor: colors.border, backgroundColor: colors.surface},
              ]}>
              <Icon name="x" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled">
            <Input
              label={t('contact.name')}
              value={name}
              onChangeText={setName}
              autoComplete="name"
              textContentType="name"
            />
            <Input
              label={t('contact.email')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
            <Input
              label={`${t('contact.phone')} (${t('contact.optional')})`}
              value={phone}
              onChangeText={text => setPhone(formatTrPhone(text))}
              keyboardType="phone-pad"
              placeholder="0(5__) ___ __ __"
              maxLength={17}
              autoComplete="tel"
              textContentType="telephoneNumber"
            />
            <Input
              label={t('contact.subject')}
              value={subject}
              onChangeText={setSubject}
            />
            <Input
              label={t('contact.message')}
              value={message}
              onChangeText={setMessage}
              multiline
              style={styles.messageInput}
              textAlignVertical="top"
            />

            <Button
              label={submitting ? t('common.loading') : t('contact.send')}
              onPress={onSubmit}
              loading={submitting}
              disabled={submitting}
            />
            <Button
              label={t('contact.cancel')}
              variant="ghost"
              onPress={onClose}
              disabled={submitting}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  flex: {flex: 1},
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerText: {flex: 1, gap: 2},
  brand: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 4,
  },
  messageInput: {
    minHeight: 120,
  },
});
