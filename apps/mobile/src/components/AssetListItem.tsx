import React, {useCallback, useRef} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {
  Pressable,
  RectButton,
  Swipeable,
} from 'react-native-gesture-handler';
import Icon from 'react-native-vector-icons/Feather';
import {useTheme} from '@/store/ThemeProvider';
import {useI18n} from '@/store/I18nProvider';
import {useAlert} from '@/store/AlertProvider';
import type {Asset} from '@/types';
import {getAssetDisplayLabel, getTypeMeta} from '@/types';
import {formatCurrency, formatPercent} from '@/utils/pnl';
import {getValueChangeColor} from '@/theme';

type SwipeableRef = React.ElementRef<typeof Swipeable>;

type Props = {
  asset: Asset;
  formatDisplay: (value: number, currency?: string) => string;
  onPress: () => void;
  onDelete: () => void;
};

/** Only one row stays open so other swipes close cleanly. */
let openSwipeableRef: SwipeableRef | null = null;

/** Compact row mirroring web portfolio table columns. */
export function AssetListItem({
  asset,
  formatDisplay,
  onPress,
  onDelete,
}: Props) {
  const {colors, theme} = useTheme();
  const {t} = useI18n();
  const {showAlert} = useAlert();
  const meta = getTypeMeta(asset.type);
  const gainColor = getValueChangeColor(asset.gain, theme);
  const typeKey = asset.type.toLowerCase();
  const swipeableRef = useRef<SwipeableRef | null>(null);
  /** Suppress edit tap after a horizontal swipe gesture. */
  const skipNextPressRef = useRef(false);

  const confirmDelete = useCallback(() => {
    showAlert({
      title: t('portfolio.delete'),
      message: t('portfolio.confirmDelete'),
      tone: 'danger',
      buttons: [
        {text: t('portfolio.cancel'), style: 'cancel'},
        {
          text: t('portfolio.delete'),
          style: 'destructive',
          onPress: onDelete,
        },
      ],
    });
  }, [onDelete, showAlert, t]);

  const closeOpenRow = useCallback(() => {
    if (
      openSwipeableRef &&
      openSwipeableRef !== swipeableRef.current
    ) {
      openSwipeableRef.close();
    }
  }, []);

  const handlePress = useCallback(() => {
    if (skipNextPressRef.current) {
      skipNextPressRef.current = false;
      return;
    }
    onPress();
  }, [onPress]);

  const handleDeletePress = useCallback(() => {
    skipNextPressRef.current = true;
    swipeableRef.current?.close();
    confirmDelete();
  }, [confirmDelete]);

  const renderRightActions = useCallback(() => {
    return (
      <View style={styles.deleteContainer}>
        <RectButton
          style={[styles.deleteAction, {backgroundColor: colors.error}]}
          onPress={handleDeletePress}
          accessibilityRole="button"
          accessibilityLabel={t('portfolio.delete')}>
          <Icon name="trash-2" size={22} color="#fff" />
          <Text style={styles.deleteLabel}>{t('portfolio.delete')}</Text>
        </RectButton>
      </View>
    );
  }, [colors.error, handleDeletePress, t]);

  return (
    <Swipeable
      ref={ref => {
        swipeableRef.current = ref;
      }}
      friction={2}
      overshootFriction={8}
      overshootRight={false}
      rightThreshold={40}
      enableTrackpadTwoFingerGesture
      // Prefer horizontal swipe over FlatList scroll / tap.
      activeOffsetX={[-12, 12]}
      failOffsetY={[-20, 20]}
      containerStyle={styles.swipeContainer}
      renderRightActions={renderRightActions}
      onSwipeableOpenStartDrag={() => {
        skipNextPressRef.current = true;
        closeOpenRow();
      }}
      onSwipeableCloseStartDrag={() => {
        skipNextPressRef.current = true;
      }}
      onSwipeableOpen={(_direction, swipeable) => {
        skipNextPressRef.current = true;
        if (
          openSwipeableRef &&
          openSwipeableRef !== swipeable
        ) {
          openSwipeableRef.close();
        }
        openSwipeableRef = swipeable;
      }}
      onSwipeableClose={() => {
        if (openSwipeableRef === swipeableRef.current) {
          openSwipeableRef = null;
        }
        // Allow the next real tap after the close animation settles.
        requestAnimationFrame(() => {
          skipNextPressRef.current = false;
        });
      }}>
      <Pressable
        onPress={handlePress}
        onLongPress={confirmDelete}
        delayLongPress={400}
        style={[
          styles.row,
          {backgroundColor: colors.card, borderColor: colors.cardBorder},
        ]}>
        <View style={[styles.badge, {backgroundColor: meta.color}]}>
          <Text style={styles.badgeText}>{t(`assetType.${typeKey}`)}</Text>
        </View>

        <View style={styles.body}>
          <Text
            style={[styles.name, {color: colors.textPrimary}]}
            numberOfLines={1}>
            {getAssetDisplayLabel(asset)}
          </Text>
          <Text style={[styles.symbol, {color: colors.textSecondary}]}>
            {asset.symbol}
          </Text>
          <Text style={[styles.meta, {color: colors.textTertiary}]}>
            {t('portfolio.quantity')}: {asset.quantity} ·{' '}
            {formatCurrency(asset.currentPrice, asset.currentCurrency)}
          </Text>
        </View>

        <View style={styles.right}>
          <Text style={[styles.value, {color: colors.textPrimary}]}>
            {formatDisplay(asset.currentValueInTRY, 'TRY')}
          </Text>
          <Text style={[styles.gain, {color: gainColor}]}>
            {asset.gain >= 0 ? '+' : ''}
            {formatCurrency(asset.gain, asset.purchaseCurrency)}
          </Text>
          <Text style={[styles.gainPct, {color: gainColor}]}>
            {formatPercent(asset.gainPercent)}
          </Text>
        </View>

        <Icon name="chevron-right" size={16} color={colors.textTertiary} />
      </Pressable>
    </Swipeable>
  );
}

const CARD_RADIUS = 12;
const DELETE_WIDTH = 80;
const ACTION_GAP = 8;

const styles = StyleSheet.create({
  swipeContainer: {
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: CARD_RADIUS,
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 10,
    shadowColor: '#0f172a',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  deleteContainer: {
    width: DELETE_WIDTH + ACTION_GAP,
    marginLeft: ACTION_GAP,
    alignSelf: 'stretch',
  },
  deleteAction: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    borderRadius: CARD_RADIUS,
  },
  deleteLabel: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  body: {flex: 1, minWidth: 0},
  name: {fontSize: 15, fontWeight: '600'},
  symbol: {fontSize: 12, marginTop: 2},
  meta: {fontSize: 11, marginTop: 4},
  right: {alignItems: 'flex-end', marginRight: 2},
  value: {fontSize: 14, fontWeight: '700'},
  gain: {fontSize: 12, fontWeight: '600', marginTop: 3},
  gainPct: {fontSize: 11, marginTop: 2},
});
