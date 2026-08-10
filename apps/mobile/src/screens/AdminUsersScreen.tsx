import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {useNavigation} from '@react-navigation/native';
import {Banner, Button, Card, Screen, Subtitle, Title} from '@/components/ui';
import {useAuth} from '@/store/AuthProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {useToast} from '@/store/ToastProvider';
import {fetchAdminUsers, patchAdminUser} from '@/services/admin-api';
import {MEMBER_ROLES} from '@/utils/membership';
import type {UserProfile, UserRole, UserStatus} from '@/types';

function roleLabelKey(role: UserRole): string {
  if (role === 'admin') return 'admin.roleAdmin';
  if (role === 'userPremium') return 'admin.roleUserPremium';
  if (role === 'userEssentials') return 'admin.roleUserEssentials';
  return 'admin.roleUser';
}

function statusLabelKey(status: UserStatus): string {
  if (status === 'approved') return 'auth.statusApproved';
  if (status === 'rejected') return 'auth.statusRejected';
  return 'auth.statusPending';
}

export function AdminUsersScreen() {
  const navigation = useNavigation();
  const {isAdmin, loading: authLoading} = useAuth();
  const {t, language} = useI18n();
  const {colors} = useTheme();
  const {show: showToast} = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [planPickerUid, setPlanPickerUid] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAdmin) {
      navigation.goBack();
    }
  }, [authLoading, isAdmin, navigation]);

  const loadUsers = useCallback(async () => {
    setFetching(true);
    setError('');
    try {
      const list = await fetchAdminUsers();
      setUsers(list);
    } catch {
      setError(t('admin.loadError'));
    } finally {
      setFetching(false);
    }
  }, [t]);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      void loadUsers();
    }
  }, [authLoading, isAdmin, loadUsers]);

  const setStatus = async (uid: string, status: UserStatus) => {
    setBusyUid(uid);
    setError('');
    try {
      const data = await patchAdminUser(uid, {status});
      setUsers(prev =>
        prev.map(u =>
          u.uid === uid
            ? {...u, status, updatedAt: new Date().toISOString()}
            : u,
        ),
      );
      if (status === 'approved') {
        if (data.approvalEmailSent === true) {
          showToast(t('admin.approveEmailSent'), 'success');
        } else if (data.approvalEmailSent === false) {
          showToast(t('admin.approveEmailFailed'), 'error');
        }
      } else if (status === 'rejected') {
        if (data.rejectionEmailSent === true) {
          showToast(t('admin.rejectEmailSent'), 'success');
        } else if (data.rejectionEmailSent === false) {
          showToast(t('admin.rejectEmailFailed'), 'error');
        }
      }
    } catch {
      setError(t('admin.updateError'));
    } finally {
      setBusyUid(null);
    }
  };

  const setRole = async (uid: string, role: Exclude<UserRole, 'admin'>) => {
    setBusyUid(uid);
    setError('');
    setPlanPickerUid(null);
    try {
      await patchAdminUser(uid, {role});
      setUsers(prev =>
        prev.map(u =>
          u.uid === uid
            ? {...u, role, updatedAt: new Date().toISOString()}
            : u,
        ),
      );
      showToast(t('admin.roleUpdated'), 'success');
    } catch {
      setError(t('admin.updateError'));
    } finally {
      setBusyUid(null);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString(
        language === 'tr' ? 'tr-TR' : 'en-US',
      );
    } catch {
      return iso;
    }
  };

  const statusTone = (status: UserStatus) => {
    if (status === 'approved') {
      return {bg: colors.gainSoft, fg: colors.gain};
    }
    if (status === 'rejected') {
      return {bg: colors.lossSoft, fg: colors.loss};
    }
    return {bg: 'rgba(245,158,11,0.14)', fg: colors.warning};
  };

  const renderUser = ({item}: {item: UserProfile}) => {
    const busy = busyUid === item.uid;
    const isRowAdmin = item.role === 'admin';
    const tone = statusTone(item.status);
    const memberRole =
      item.role === 'userEssentials' || item.role === 'userPremium'
        ? item.role
        : 'user';

    return (
      <Card style={styles.userCard}>
        <View style={styles.userHeader}>
          <View style={{flex: 1, gap: 2}}>
            <Text style={[styles.userName, {color: colors.textPrimary}]}>
              {item.displayName || '—'}
            </Text>
            <Text style={[styles.userEmail, {color: colors.textSecondary}]}>
              {item.email}
            </Text>
          </View>
          <View style={[styles.badge, {backgroundColor: tone.bg}]}>
            <Text style={[styles.badgeText, {color: tone.fg}]}>
              {t(statusLabelKey(item.status))}
            </Text>
          </View>
        </View>

        <Text style={[styles.meta, {color: colors.textTertiary}]}>
          {t('admin.createdAt')}: {formatDate(item.createdAt)}
        </Text>

        <Text style={[styles.fieldLabel, {color: colors.textSecondary}]}>
          {t('admin.role')}
        </Text>
        {isRowAdmin ? (
          <View
            style={[
              styles.adminPill,
              {backgroundColor: 'rgba(139,92,246,0.16)'},
            ]}>
            <Text style={{color: '#8B5CF6', fontWeight: '700', fontSize: 12}}>
              {t('admin.roleAdmin')}
            </Text>
          </View>
        ) : (
          <Pressable
            disabled={busy}
            onPress={() => setPlanPickerUid(item.uid)}
            accessibilityRole="button"
            accessibilityLabel={t('admin.changePlan')}
            style={[
              styles.planBtn,
              {
                borderColor: colors.border,
                backgroundColor: colors.surface,
                opacity: busy ? 0.5 : 1,
              },
            ]}>
            <Text style={{color: colors.textPrimary, fontWeight: '600'}}>
              {t(roleLabelKey(memberRole))}
            </Text>
            <Icon name="chevron-down" size={16} color={colors.textTertiary} />
          </Pressable>
        )}

        {!isRowAdmin ? (
          <View style={styles.actions}>
            <Button
              label={t('admin.approve')}
              variant="secondary"
              disabled={busy || item.status === 'approved'}
              style={styles.actionBtn}
              onPress={() => void setStatus(item.uid, 'approved')}
            />
            <Button
              label={t('admin.reject')}
              variant="danger"
              disabled={busy || item.status === 'rejected'}
              style={styles.actionBtn}
              onPress={() => void setStatus(item.uid, 'rejected')}
            />
          </View>
        ) : null}
      </Card>
    );
  };

  if (authLoading || !isAdmin) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </Screen>
    );
  }

  const pickerUser = users.find(u => u.uid === planPickerUid);

  return (
    <Screen>
      <SafeAreaView style={{flex: 1}} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}>
            <Icon name="arrow-left" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={{flex: 1}}>
            <Title>{t('admin.usersTitle')}</Title>
            <Subtitle>{t('admin.usersSubtitle')}</Subtitle>
          </View>
          <Pressable
            onPress={() => void loadUsers()}
            disabled={fetching}
            accessibilityRole="button"
            accessibilityLabel={t('admin.refresh')}
            style={[
              styles.refreshBtn,
              {
                borderColor: colors.border,
                backgroundColor: colors.card,
                opacity: fetching ? 0.55 : 1,
              },
            ]}>
            {fetching ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <Icon name="refresh-cw" size={18} color={colors.primary} />
            )}
          </Pressable>
        </View>

        {error ? <View style={styles.errorWrap}><Banner text={error} tone="error" /></View> : null}

        <FlatList
          data={users}
          keyExtractor={item => item.uid}
          contentContainerStyle={styles.list}
          renderItem={renderUser}
          ListEmptyComponent={
            fetching ? (
              <ActivityIndicator
                color={colors.primary}
                style={{marginTop: 24}}
              />
            ) : (
              <Text style={{color: colors.textSecondary, textAlign: 'center'}}>
                {t('admin.noUsers')}
              </Text>
            )
          }
        />
      </SafeAreaView>

      <Modal
        visible={!!planPickerUid}
        transparent
        animationType="fade"
        onRequestClose={() => setPlanPickerUid(null)}>
        <View style={styles.sheetRoot}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setPlanPickerUid(null)}
          />
          <View
            style={[
              styles.sheet,
              {backgroundColor: colors.card, borderColor: colors.cardBorder},
            ]}>
            <Text style={[styles.sheetTitle, {color: colors.textSecondary}]}>
              {t('admin.changePlan')}
            </Text>
            {MEMBER_ROLES.map(role => {
              const active =
                pickerUser &&
                (pickerUser.role === role ||
                  (role === 'user' &&
                    pickerUser.role !== 'userEssentials' &&
                    pickerUser.role !== 'userPremium' &&
                    pickerUser.role !== 'admin'));
              return (
                <Pressable
                  key={role}
                  style={styles.sheetItem}
                  onPress={() => {
                    if (planPickerUid) {
                      void setRole(planPickerUid, role);
                    }
                  }}>
                  <Text
                    style={{
                      color: active ? colors.primary : colors.textPrimary,
                      fontWeight: active ? '700' : '600',
                      fontSize: 16,
                    }}>
                    {t(roleLabelKey(role))}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              style={[styles.sheetCancel, {borderTopColor: colors.border}]}
              onPress={() => setPlanPickerUid(null)}>
              <Text style={{color: colors.textSecondary, fontWeight: '600'}}>
                {t('common.close')}
              </Text>
            </Pressable>
            <SafeAreaView edges={['bottom']} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {alignItems: 'center', justifyContent: 'center'},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorWrap: {paddingHorizontal: 16},
  list: {padding: 16, paddingBottom: 40, gap: 12},
  userCard: {gap: 10},
  userHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  userName: {fontSize: 16, fontWeight: '700'},
  userEmail: {fontSize: 13},
  badge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: {fontSize: 11, fontWeight: '700'},
  meta: {fontSize: 12},
  fieldLabel: {fontSize: 12, fontWeight: '600'},
  adminPill: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  planBtn: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {flexDirection: 'row', gap: 8, marginTop: 4},
  actionBtn: {flex: 1},
  sheetRoot: {flex: 1, justifyContent: 'flex-end'},
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingHorizontal: 8,
  },
  sheetTitle: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  sheetItem: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  sheetCancel: {
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
