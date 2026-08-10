import React, {useMemo, useState} from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import {Button} from './ui';
import {useTheme} from '@/store/ThemeProvider';
import {useI18n} from '@/store/I18nProvider';

type Props = {
  label: string;
  /** ISO date `YYYY-MM-DD` */
  value: string;
  onChange: (next: string) => void;
  error?: string;
  maximumDate?: Date;
  minimumDate?: Date;
};

function parseDateStr(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return new Date();
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function monthMatrix(viewYear: number, viewMonth: number) {
  const first = new Date(viewYear, viewMonth, 1);
  // Monday-first grid
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(viewYear, viewMonth, 1 - mondayOffset);
  const cells: Date[] = [];
  for (let i = 0; i < 42; i += 1) {
    cells.push(
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
    );
  }
  return cells;
}

const WEEKDAYS = {
  tr: ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'],
  en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
} as const;

/** Pure-JS themed calendar — no native datetimepicker module required. */
export function ThemeCalendarField({
  label,
  value,
  onChange,
  error,
  maximumDate = new Date(),
  minimumDate,
}: Props) {
  const {colors} = useTheme();
  const {t, language} = useI18n();
  const [open, setOpen] = useState(false);

  const selected = useMemo(() => parseDateStr(value), [value]);
  const [viewYear, setViewYear] = useState(selected.getFullYear());
  const [viewMonth, setViewMonth] = useState(selected.getMonth());
  const [draft, setDraft] = useState(selected);

  const maxDay = startOfDay(maximumDate);
  const minDay = minimumDate ? startOfDay(minimumDate) : null;

  const display = useMemo(
    () =>
      new Intl.DateTimeFormat(language === 'tr' ? 'tr-TR' : 'en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(selected),
    [language, selected],
  );

  const monthTitle = useMemo(
    () =>
      new Intl.DateTimeFormat(language === 'tr' ? 'tr-TR' : 'en-US', {
        month: 'long',
        year: 'numeric',
      }).format(new Date(viewYear, viewMonth, 1)),
    [language, viewYear, viewMonth],
  );

  const weekdays = WEEKDAYS[language === 'tr' ? 'tr' : 'en'];
  const cells = useMemo(
    () => monthMatrix(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const openPicker = () => {
    setDraft(selected);
    setViewYear(selected.getFullYear());
    setViewMonth(selected.getMonth());
    setOpen(true);
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const isDisabled = (day: Date) => {
    const d = startOfDay(day);
    if (d.getTime() > maxDay.getTime()) return true;
    if (minDay && d.getTime() < minDay.getTime()) return true;
    return false;
  };

  const confirm = () => {
    onChange(toDateStr(draft));
    setOpen(false);
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, {color: colors.textSecondary}]}>{label}</Text>
      <Pressable
        onPress={openPicker}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.error : colors.border,
          },
        ]}>
        <Icon name="calendar" size={18} color={colors.primary} />
        <Text style={[styles.value, {color: colors.textPrimary}]}>{display}</Text>
        <Icon name="chevron-down" size={18} color={colors.textTertiary} />
      </Pressable>
      {error ? (
        <Text style={[styles.error, {color: colors.error}]}>{error}</Text>
      ) : null}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            onPress={e => e.stopPropagation()}
            style={[
              styles.sheet,
              {backgroundColor: colors.card, borderColor: colors.cardBorder},
            ]}>
            <Text style={[styles.sheetTitle, {color: colors.textPrimary}]}>
              {label}
            </Text>

            <View style={styles.monthNav}>
              <Pressable
                onPress={() => shiftMonth(-1)}
                hitSlop={10}
                style={styles.navBtn}
                accessibilityRole="button">
                <Icon name="chevron-left" size={22} color={colors.textPrimary} />
              </Pressable>
              <Text style={[styles.monthTitle, {color: colors.textPrimary}]}>
                {monthTitle}
              </Text>
              <Pressable
                onPress={() => shiftMonth(1)}
                hitSlop={10}
                style={styles.navBtn}
                accessibilityRole="button">
                <Icon name="chevron-right" size={22} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {weekdays.map(day => (
                <Text
                  key={day}
                  style={[styles.weekday, {color: colors.textTertiary}]}>
                  {day}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map(day => {
                const inMonth = day.getMonth() === viewMonth;
                const selectedDay = sameDay(day, draft);
                const disabled = isDisabled(day);
                return (
                  <Pressable
                    key={toDateStr(day)}
                    disabled={disabled}
                    onPress={() => setDraft(startOfDay(day))}
                    style={[
                      styles.dayCell,
                      selectedDay && {
                        backgroundColor: colors.primary,
                      },
                    ]}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: selectedDay ? '700' : '500',
                        color: selectedDay
                          ? '#fff'
                          : disabled
                            ? colors.textTertiary
                            : inMonth
                              ? colors.textPrimary
                              : colors.textTertiary,
                        opacity: disabled ? 0.35 : inMonth ? 1 : 0.45,
                      }}>
                      {day.getDate()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.sheetActions}>
              <Button
                label={t('portfolio.cancel')}
                variant="ghost"
                onPress={() => setOpen(false)}
              />
              <Button label={t('common.done')} onPress={confirm} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {marginBottom: 12},
  label: {fontSize: 13, marginBottom: 8, fontWeight: '500'},
  field: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  value: {flex: 1, fontSize: 16, fontWeight: '500'},
  error: {marginTop: 6, fontSize: 12},
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingTop: 16,
    paddingBottom: 28,
    paddingHorizontal: 16,
  },
  sheetTitle: {fontSize: 17, fontWeight: '700', marginBottom: 12},
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navBtn: {padding: 6},
  monthTitle: {fontSize: 16, fontWeight: '700', textTransform: 'capitalize'},
  weekRow: {flexDirection: 'row', marginBottom: 4},
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {flexDirection: 'row', flexWrap: 'wrap'},
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  sheetActions: {marginTop: 12, gap: 8},
});
