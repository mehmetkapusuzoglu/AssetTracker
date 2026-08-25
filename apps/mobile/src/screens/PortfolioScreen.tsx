import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {
  Button,
  Input,
  Screen,
  Title,
} from '@/components/ui';
import {AssetFormModal} from '@/components/AssetFormModal';
import {AssetFilterPanel} from '@/components/AssetFilterPanel';
import {AssetTypeIcon} from '@/components/AssetTypeIcon';
import {PortfolioSummaryCards} from '@/components/PortfolioSummaryCards';
import {AssetListItem} from '@/components/AssetListItem';
import {StateCallout} from '@/components/StateCallout';
import {usePortfolio} from '@/store/PortfolioProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {useAlert} from '@/store/AlertProvider';
import {useToast} from '@/store/ToastProvider';
import {useAuth} from '@/store/AuthProvider';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '@/navigation/types';
import {
  clearPortfolioRefreshNudge,
  subscribePortfolioRefreshNudge,
} from '@/navigation/navigationRef';
import {hasValuedToday} from '@/services/valuation-reminder';
import {STORAGE_KEYS} from '@/config';
import type {Asset, CreateAssetInput} from '@/types';
import {getTypeMeta} from '@/types';
import {getValueChangeColor} from '@/theme';
import {CONTENT_MAX_WIDTH, isTabletDevice, modalPresentationStyle} from '@/utils/layout';
import {formatPercent} from '@/utils/pnl';
import {
  filterAndSortAssets,
  groupAssetsByType,
  PORTFOLIO_SORT_OPTIONS,
  type AssetTypeGroup,
  type PortfolioSortBy,
  type PortfolioSortOrder,
} from '@/utils/portfolio-filter';

function AssetGroupHeader({
  group,
  formatDisplay,
  expanded,
  onPress,
}: {
  group: AssetTypeGroup;
  formatDisplay: (value: number, currency?: string) => string;
  expanded: boolean;
  onPress: () => void;
}) {
  const {colors, theme} = useTheme();
  const {t} = useI18n();
  const meta = getTypeMeta(group.type);
  const gainColor = getValueChangeColor(group.totalGainInTRY, theme);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{expanded}}
      accessibilityLabel={`${group.label}, ${t('portfolio.groupCount', {
        count: group.assets.length,
      })}`}
      style={[
        styles.groupHeader,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
        },
      ]}>
      <View style={[styles.groupAccent, {backgroundColor: meta.color}]} />
      <View style={styles.groupHeaderBody}>
        <View style={[styles.groupIcon, {backgroundColor: `${meta.color}18`}]}>
          <AssetTypeIcon type={group.type} size={16} color={meta.color} />
        </View>
        <View style={styles.groupMeta}>
          <Text style={[styles.groupLabel, {color: colors.textPrimary}]}>
            {group.label}
          </Text>
          <Text style={[styles.groupCount, {color: colors.textTertiary}]}>
            {t('portfolio.groupCount', {count: group.assets.length})}
          </Text>
        </View>
        <View style={styles.groupTotals}>
          <Text style={[styles.groupValue, {color: colors.textPrimary}]}>
            {formatDisplay(group.totalValueInTRY, 'TRY')}
          </Text>
          <Text style={[styles.groupGain, {color: gainColor}]}>
            {group.totalGainInTRY > 0 ? '+' : ''}
            {formatDisplay(group.totalGainInTRY, 'TRY')}
            {' · '}
            {formatPercent(group.gainPercent)}
          </Text>
        </View>
        <Icon
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textTertiary}
        />
      </View>
    </Pressable>
  );
}

export function PortfolioScreen() {
  const {
    assets,
    loading,
    refreshing,
    totals,
    addAsset,
    updateAsset,
    deleteAsset,
    refreshPrices,
    syncCloud,
    importJson,
    exportJson,
    formatDisplay,
    canAddAsset,
    maxAssets,
    remainingValuations,
  } = usePortfolio();
  const {t, language} = useI18n();
  const {colors} = useTheme();
  const {showAlert} = useAlert();
  const {show: showToast} = useToast();
  const {user, isPending, loading: authLoading} = useAuth();
  const isTablet = isTabletDevice();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Asset | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportText, setExportText] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [refreshNudge, setRefreshNudge] = useState(false);
  const nudgePulse = useRef(new Animated.Value(0)).current;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<PortfolioSortBy>('name');
  const [sortOrder, setSortOrder] = useState<PortfolioSortOrder>('asc');
  const [groupByType, setGroupByType] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(),
  );
  const [prefsReady, setPrefsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [storedGroup, storedBy, storedOrder] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.portfolioGroupByType),
          AsyncStorage.getItem(STORAGE_KEYS.portfolioSortBy),
          AsyncStorage.getItem(STORAGE_KEYS.portfolioSortOrder),
        ]);
        if (cancelled) return;
        if (storedGroup === '1' || storedGroup === 'true') setGroupByType(true);
        if (
          storedBy &&
          (PORTFOLIO_SORT_OPTIONS as readonly string[]).includes(storedBy)
        ) {
          setSortBy(storedBy as PortfolioSortBy);
        }
        if (storedOrder === 'asc' || storedOrder === 'desc') {
          setSortOrder(storedOrder);
        }
      } finally {
        if (!cancelled) setPrefsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!prefsReady) return;
    AsyncStorage.setItem(
      STORAGE_KEYS.portfolioGroupByType,
      groupByType ? '1' : '0',
    );
  }, [groupByType, prefsReady]);

  useEffect(() => {
    if (!prefsReady) return;
    AsyncStorage.multiSet([
      [STORAGE_KEYS.portfolioSortBy, sortBy],
      [STORAGE_KEYS.portfolioSortOrder, sortOrder],
    ]);
  }, [sortBy, sortOrder, prefsReady]);

  useEffect(() => {
    return subscribePortfolioRefreshNudge(active => {
      if (!active) {
        setRefreshNudge(false);
        return;
      }
      void hasValuedToday().then(valued => {
        setRefreshNudge(!valued);
        if (valued) {
          clearPortfolioRefreshNudge();
        }
      });
    });
  }, []);

  useEffect(() => {
    if (!refreshNudge) {
      nudgePulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(nudgePulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(nudgePulse, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    const timeout = setTimeout(() => {
      clearPortfolioRefreshNudge();
      setRefreshNudge(false);
    }, 14000);
    return () => {
      loop.stop();
      clearTimeout(timeout);
    };
  }, [refreshNudge, nudgePulse]);

  const getAssetTypeLabel = useCallback(
    (type: string) => {
      const key = `assetType.${type.toLowerCase()}`;
      const label = t(key);
      return label === key ? type.toUpperCase() : label;
    },
    [t],
  );

  const filterOpts = useMemo(
    () => ({
      searchQuery,
      sortBy,
      sortOrder,
      language,
      getAssetTypeLabel,
    }),
    [searchQuery, sortBy, sortOrder, language, getAssetTypeLabel],
  );

  const filteredAndSortedAssets = useMemo(
    () => filterAndSortAssets(assets, filterOpts),
    [assets, filterOpts],
  );

  const groupedAssets = useMemo(
    () => (groupByType ? groupAssetsByType(assets, filterOpts) : null),
    [groupByType, assets, filterOpts],
  );

  useEffect(() => {
    if (!groupByType) {
      setExpandedGroups(new Set());
    }
  }, [groupByType]);

  const sections = useMemo(
    () =>
      (groupedAssets || []).map(group => {
        const expanded = expandedGroups.has(group.type);
        return {
          ...group,
          data: expanded ? group.assets : [],
        };
      }),
    [groupedAssets, expandedGroups],
  );

  const toggleGroup = useCallback((type: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }, []);

  const filtersActive =
    Boolean(searchQuery.trim()) ||
    groupByType ||
    sortBy !== 'name' ||
    sortOrder !== 'asc';

  const showError = (key: string) => {
    showAlert({
      title: t('common.error'),
      message: t(key),
      tone: 'danger',
    });
  };

  const onAdd = async (input: CreateAssetInput) => {
    if (editing) {
      await updateAsset(editing.id, {
        ...input,
        currentPrice: editing.currentPrice || input.purchasePrice,
        currentCurrency: input.purchaseCurrency,
        currentValue:
          input.quantity * (editing.currentPrice || input.purchasePrice),
      });
    } else {
      const result = await addAsset(input);
      if (!result.ok) {
        showError(result.error || 'common.error');
        throw new Error(result.error);
      }
    }
  };

  const onRefresh = async () => {
    const result = await refreshPrices();
    if (!result.ok) {
      showError(result.error || 'common.error');
      return;
    }

    clearPortfolioRefreshNudge();
    setRefreshNudge(false);

    if (
      typeof result.previousValue === 'number' &&
      typeof result.currentValue === 'number' &&
      typeof result.change === 'number'
    ) {
      const sign = result.change > 0 ? '+' : '';
      const delta = `${sign}${formatDisplay(result.change, 'TRY')}`;
      showToast(
        t('portfolio.refreshResult', {
          from: formatDisplay(result.previousValue, 'TRY'),
          to: formatDisplay(result.currentValue, 'TRY'),
          delta,
        }),
        result.change < 0 ? 'warning' : 'success',
      );
    } else {
      showToast(t('common.success'), 'success');
    }
  };

  const onSync = async () => {
    const result = await syncCloud();
    if (!result.ok) {
      showError(result.error || 'common.error');
    } else {
      showToast(t('common.success'), 'success');
    }
  };

  const onImport = async () => {
    const result = await importJson(importText);
    if (!result.ok) {
      showError(result.error || 'common.error');
      return;
    }
    setImportOpen(false);
    setImportText('');
    showToast(t('common.success'), 'success');
  };

  const renderAsset = useCallback(
    ({item}: {item: Asset}) => (
      <AssetListItem
        asset={item}
        formatDisplay={formatDisplay}
        onPress={() => {
          setEditing(item);
          setFormOpen(true);
        }}
        onDelete={() => deleteAsset(item.id)}
      />
    ),
    [deleteAsset, formatDisplay],
  );

  const listHeader = (
    <View style={styles.header}>
      {!canAddAsset ? (
        <StateCallout
          icon="alert-circle"
          title={t('portfolio.stateLimitTitle')}
          description={t('portfolio.stateLimitBody')}
          actionLabel={user ? t('nav.plans') : t('auth.login')}
          onAction={() =>
            user
              ? navigation.navigate('Plans')
              : navigation.navigate('Auth', {screen: 'Login'})
          }
          tone="warning"
        />
      ) : isPending ? (
        <StateCallout
          icon="clock"
          title={t('portfolio.statePendingTitle')}
          description={t('portfolio.statePendingBody')}
          actionLabel={t('nav.plans')}
          onAction={() => navigation.navigate('Plans')}
          tone="warning"
        />
      ) : !user ? (
        <StateCallout
          icon="log-in"
          title={t('portfolio.stateGuestTitle')}
          description={t('portfolio.stateGuestBody')}
          actionLabel={t('auth.login')}
          onAction={() => navigation.navigate('Auth', {screen: 'Login'})}
          tone="info"
        />
      ) : null}

      <PortfolioSummaryCards
        totals={totals}
        assetCount={assets.length}
        formatDisplay={formatDisplay}
        labels={{
          totalValue: t('portfolio.totalPortfolioValue'),
          totalGain: t('portfolio.totalGainLoss'),
          totalAssets: t('portfolio.totalAssets'),
          totalPurchase: t('portfolio.totalPurchase'),
        }}
      />

      <View style={styles.toolbarRow}>
        <Button
          label={t('portfolio.add')}
          icon="plus"
          onPress={() => {
            if (!canAddAsset) {
              showError('auth.limitMaxAssets');
              return;
            }
            setEditing(null);
            setFormOpen(true);
          }}
          style={styles.addBtn}
        />
        <View style={styles.refreshWrap}>
          {refreshNudge ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.refreshHalo,
                {
                  borderColor: colors.primary,
                  opacity: nudgePulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.25, 0.85],
                  }),
                  transform: [
                    {
                      scale: nudgePulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.18],
                      }),
                    },
                  ],
                },
              ]}
            />
          ) : null}
          <Pressable
            onPress={onRefresh}
            disabled={refreshing}
            accessibilityRole="button"
            accessibilityLabel={t('portfolio.refresh')}
            accessibilityHint={
              refreshNudge ? t('portfolio.refreshNudgeHint') : undefined
            }
            hitSlop={4}
            style={[
              styles.iconToolBtn,
              {
                backgroundColor: colors.primary,
                borderColor: colors.primary,
                borderWidth: refreshNudge ? 2 : 1,
                opacity: refreshing ? 0.55 : 1,
              },
            ]}>
            {refreshing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Icon name="refresh-cw" size={20} color="#fff" />
            )}
          </Pressable>
        </View>
        <Pressable
          onPress={() => setMoreOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('portfolio.moreOptions')}
          hitSlop={4}
          style={[
            styles.iconToolBtn,
            {
              backgroundColor: colors.card,
              borderColor: colors.cardBorder,
            },
          ]}>
          <Icon name="more-horizontal" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.listHeadingBlock}>
        <Text style={[styles.quotaLabel, {color: colors.textTertiary}]}>
          {assets.length}/{Number.isFinite(maxAssets) ? maxAssets : '∞'} ·{' '}
          {Number.isFinite(remainingValuations) ? remainingValuations : '∞'}{' '}
          {t('portfolio.refreshShort')}
        </Text>
        <View style={styles.listTitleRow}>
          <Text style={[styles.listTitle, {color: colors.textPrimary}]}>
            {t('portfolio.assetsHeading')}
          </Text>
          <Pressable
            onPress={() => setFiltersOpen(open => !open)}
            accessibilityRole="button"
            accessibilityState={{selected: filtersOpen}}
            accessibilityLabel={t('portfolio.filterToggle')}
            hitSlop={6}
            style={[
              styles.filterBtn,
              {
                borderColor:
                  filtersOpen || filtersActive ? colors.primary : colors.border,
                backgroundColor:
                  filtersOpen || filtersActive
                    ? colors.primarySoft
                    : colors.surface,
              },
            ]}>
            <Icon
              name="filter"
              size={16}
              color={
                filtersOpen || filtersActive
                  ? colors.primary
                  : colors.textPrimary
              }
            />
          </Pressable>
        </View>
      </View>

      {filtersOpen ? (
        <AssetFilterPanel
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortByChange={setSortBy}
          sortOrder={sortOrder}
          onSortOrderChange={setSortOrder}
          groupByType={groupByType}
          onGroupByTypeChange={setGroupByType}
        />
      ) : null}

      {searchQuery.trim() ? (
        <Text style={{color: colors.textSecondary, fontSize: 13}}>
          {filteredAndSortedAssets.length} {t('portfolio.results')}{' '}
          {t('portfolio.found')}
        </Text>
      ) : null}

      {assets.length === 0 ? (
        <StateCallout
          icon="inbox"
          title={t('portfolio.stateEmptyTitle')}
          description={t('portfolio.stateEmptyBody')}
          actionLabel={t('portfolio.add')}
          onAction={() => {
            if (!canAddAsset) {
              showError('auth.limitMaxAssets');
              return;
            }
            setEditing(null);
            setFormOpen(true);
          }}
          tone="neutral"
        />
      ) : filteredAndSortedAssets.length === 0 ? (
        <View style={styles.emptySearch}>
          <Text style={{color: colors.textPrimary, fontWeight: '600'}}>
            {t('portfolio.noAssetsFound')}
          </Text>
          <Text style={{color: colors.textSecondary, marginTop: 4}}>
            {t('portfolio.tryDifferentSearch')}
          </Text>
        </View>
      ) : null}
    </View>
  );

  if (loading || authLoading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </Screen>
    );
  }

  return (
    <Screen>
      <SafeAreaView style={{flex: 1}} edges={['top']}>
        {groupByType ? (
          <SectionList
            sections={sections}
            keyExtractor={item => item.id}
            extraData={expandedGroups}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            stickySectionHeadersEnabled={false}
            ListHeaderComponent={listHeader}
            renderSectionHeader={({section}) => (
              <AssetGroupHeader
                group={section}
                formatDisplay={formatDisplay}
                expanded={expandedGroups.has(section.type)}
                onPress={() => toggleGroup(section.type)}
              />
            )}
            renderItem={renderAsset}
          />
        ) : (
          <FlatList
            data={filteredAndSortedAssets}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={listHeader}
            renderItem={renderAsset}
          />
        )}
      </SafeAreaView>

      <AssetFormModal
        visible={formOpen}
        initial={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={onAdd}
      />

      <Modal
        visible={moreOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMoreOpen(false)}>
        <View style={[styles.sheetRoot, isTablet && styles.sheetRootTablet]}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setMoreOpen(false)}
            accessibilityRole="button"
            accessibilityLabel={t('portfolio.cancel')}
          />
          <View
            style={[
              styles.sheet,
              isTablet && styles.sheetTablet,
              {
                backgroundColor: colors.card,
                borderColor: colors.cardBorder,
              },
            ]}>
            <Text style={[styles.sheetTitle, {color: colors.textSecondary}]}>
              {t('portfolio.moreOptions')}
            </Text>
            <Pressable
              style={styles.sheetItem}
              onPress={() => {
                setMoreOpen(false);
                void onSync();
              }}
              accessibilityRole="button"
              accessibilityLabel={t('portfolio.sync')}>
              <Icon name="cloud" size={18} color={colors.textPrimary} />
              <Text style={[styles.sheetItemLabel, {color: colors.textPrimary}]}>
                {t('portfolio.syncLabel')}
              </Text>
            </Pressable>
            <Pressable
              style={styles.sheetItem}
              onPress={() => {
                setMoreOpen(false);
                setExportText(exportJson());
                setExportOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('portfolio.export')}>
              <Icon name="upload" size={18} color={colors.textPrimary} />
              <Text style={[styles.sheetItemLabel, {color: colors.textPrimary}]}>
                {t('portfolio.exportLabel')}
              </Text>
            </Pressable>
            <Pressable
              style={styles.sheetItem}
              onPress={() => {
                setMoreOpen(false);
                setImportOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('portfolio.import')}>
              <Icon name="download" size={18} color={colors.textPrimary} />
              <Text style={[styles.sheetItemLabel, {color: colors.textPrimary}]}>
                {t('portfolio.importLabel')}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.sheetCancel, {borderTopColor: colors.border}]}
              onPress={() => setMoreOpen(false)}
              accessibilityRole="button"
              accessibilityLabel={t('portfolio.cancel')}>
              <Text
                style={[styles.sheetCancelLabel, {color: colors.textSecondary}]}>
                {t('portfolio.cancel')}
              </Text>
            </Pressable>
            <SafeAreaView edges={['bottom']} />
          </View>
        </View>
      </Modal>

      <Modal
        visible={importOpen}
        animationType="slide"
        presentationStyle={modalPresentationStyle()}>
        <View style={[styles.modal, {backgroundColor: colors.background}]}>
          <ScrollView
            contentContainerStyle={[
              styles.modalContent,
              isTablet && styles.modalContentTablet,
            ]}>
            <Title>{t('portfolio.import')}</Title>
            <Input
              value={importText}
              onChangeText={setImportText}
              multiline
              style={{minHeight: 180, textAlignVertical: 'top'}}
            />
            <Button label={t('portfolio.save')} onPress={onImport} />
            <Button
              label={t('portfolio.cancel')}
              variant="ghost"
              onPress={() => setImportOpen(false)}
            />
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={exportOpen}
        animationType="slide"
        presentationStyle={modalPresentationStyle()}>
        <View style={[styles.modal, {backgroundColor: colors.background}]}>
          <ScrollView
            contentContainerStyle={[
              styles.modalContent,
              isTablet && styles.modalContentTablet,
            ]}>
            <Title>{t('portfolio.export')}</Title>
            <Text
              selectable
              style={{
                color: colors.textSecondary,
                fontFamily: 'monospace',
                marginVertical: 12,
              }}>
              {exportText}
            </Text>
            <Button
              label={t('portfolio.cancel')}
              variant="ghost"
              onPress={() => setExportOpen(false)}
            />
          </ScrollView>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {alignItems: 'center', justifyContent: 'center'},
  content: {padding: 16, paddingBottom: 40},
  header: {marginBottom: 12, gap: 10},
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
    gap: 8,
    marginTop: 4,
  },
  addBtn: {
    flex: 1,
  },
  refreshWrap: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshHalo: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 14,
    borderWidth: 2,
  },
  iconToolBtn: {
    width: 48,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetRootTablet: {
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 8,
  },
  sheetTablet: {
    borderRadius: 16,
    maxWidth: CONTENT_MAX_WIDTH,
    width: '100%',
    alignSelf: 'center',
  },
  sheetTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  sheetItemLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  sheetCancel: {
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetCancelLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  listHeadingBlock: {
    marginTop: 8,
    marginBottom: 4,
    gap: 4,
  },
  quotaLabel: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  listTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySearch: {marginTop: 8, marginBottom: 4},
  groupHeader: {
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 8,
    marginBottom: 6,
    minHeight: 44,
  },
  groupAccent: {
    width: 3,
  },
  groupHeaderBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 44,
  },
  groupIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupMeta: {flex: 1, gap: 2},
  groupLabel: {fontSize: 14, fontWeight: '700'},
  groupCount: {fontSize: 12},
  groupTotals: {alignItems: 'flex-end', gap: 2},
  groupValue: {fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums']},
  groupGain: {fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums']},
  modal: {flex: 1},
  modalContent: {padding: 20},
  modalContentTablet: {
    maxWidth: CONTENT_MAX_WIDTH,
    width: '100%',
    alignSelf: 'center',
  },
});
