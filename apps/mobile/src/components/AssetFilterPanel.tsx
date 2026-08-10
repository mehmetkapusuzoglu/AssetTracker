import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import {useTheme} from '@/store/ThemeProvider';
import {useI18n} from '@/store/I18nProvider';
import {getChipColors} from '@/theme';
import {
  PORTFOLIO_SORT_OPTIONS,
  type PortfolioSortBy,
  type PortfolioSortOrder,
} from '@/utils/portfolio-filter';

type Props = {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: PortfolioSortBy;
  onSortByChange: (value: PortfolioSortBy) => void;
  sortOrder: PortfolioSortOrder;
  onSortOrderChange: (value: PortfolioSortOrder) => void;
  groupByType: boolean;
  onGroupByTypeChange: (value: boolean) => void;
};

const SORT_LABEL_KEYS: Record<PortfolioSortBy, string> = {
  name: 'portfolio.sortByName',
  gainPercent: 'portfolio.sortByGain',
  currentValue: 'portfolio.sortByValue',
  type: 'portfolio.sortByType',
  purchaseDate: 'portfolio.sortByDate',
};

export function AssetFilterPanel({
  searchQuery,
  onSearchChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  groupByType,
  onGroupByTypeChange,
}: Props) {
  const {colors} = useTheme();
  const {t} = useI18n();

  return (
    <View
      style={[
        styles.panel,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}>
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchWrap,
            {
              borderColor: colors.border,
              backgroundColor: colors.background,
            },
          ]}>
          <Icon name="search" size={16} color={colors.textTertiary} />
          <TextInput
            value={searchQuery}
            onChangeText={onSearchChange}
            placeholder={t('portfolio.searchAssets')}
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, {color: colors.textPrimary}]}
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
          {searchQuery ? (
            <Pressable
              onPress={() => onSearchChange('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('portfolio.clearSearch')}>
              <Icon name="x" size={16} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() =>
            onSortOrderChange(sortOrder === 'asc' ? 'desc' : 'asc')
          }
          accessibilityRole="button"
          accessibilityLabel={
            sortOrder === 'asc' ? t('portfolio.sortDesc') : t('portfolio.sortAsc')
          }
          style={[
            styles.iconOnlyBtn,
            {
              borderColor: colors.border,
              backgroundColor: colors.background,
            },
          ]}>
          <Icon
            name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'}
            size={18}
            color={colors.textPrimary}
          />
        </Pressable>

        <Pressable
          onPress={() => onGroupByTypeChange(!groupByType)}
          accessibilityRole="button"
          accessibilityState={{selected: groupByType}}
          accessibilityLabel={
            groupByType
              ? t('portfolio.groupByTypeOn')
              : t('portfolio.groupByType')
          }
          style={[
            styles.iconOnlyBtn,
            {
              borderColor: getChipColors(colors, groupByType).borderColor,
              backgroundColor: getChipColors(colors, groupByType)
                .backgroundColor,
            },
          ]}>
          <Icon
            name="layers"
            size={18}
            color={getChipColors(colors, groupByType).color}
          />
        </Pressable>
      </View>

      <Text style={[styles.label, {color: colors.textSecondary}]}>
        {t('portfolio.sortLabel')}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sortChips}>
        {PORTFOLIO_SORT_OPTIONS.map(option => {
          const active = option === sortBy;
          const chip = getChipColors(colors, active);
          return (
            <Pressable
              key={option}
              onPress={() => onSortByChange(option)}
              accessibilityRole="button"
              accessibilityState={{selected: active}}
              style={[
                styles.chip,
                {
                  borderColor: chip.borderColor,
                  backgroundColor: chip.backgroundColor,
                },
              ]}>
              <Text style={[styles.chipText, {color: chip.color}]}>
                {t(SORT_LABEL_KEYS[option])}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  iconOnlyBtn: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  sortChips: {
    gap: 8,
    paddingRight: 4,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
