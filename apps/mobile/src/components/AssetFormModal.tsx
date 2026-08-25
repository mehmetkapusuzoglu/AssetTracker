import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {Button, Input, Title} from './ui';
import {ThemeCalendarField} from './ThemeCalendarField';
import {useTheme} from '@/store/ThemeProvider';
import {getChipColors} from '@/theme';
import {useI18n} from '@/store/I18nProvider';
import type {
  Asset,
  CreateAssetInput,
  Crypto,
  CurrencyType,
  Fund,
  GoldType,
  StockSymbol,
} from '@/types';
import {validateAssetForm} from '@/utils/validation';
import {searchStockSymbols, getStockDetails} from '@/services/stock-api';
import {getGoldTypes, getGoldDetails} from '@/services/gold-api';
import {getCurrencyTypes, getCurrencyDetails} from '@/services/currency-api';
import {getFundList, getFundPrice} from '@/services/fund-api';
import {getCryptoList, getCryptoPrice} from '@/services/crypto-api';
import {getSilverData} from '@/services/silver-api';
import {modalPresentationStyle} from '@/utils/layout';

const TYPES = [
  'stock',
  'gold',
  'silver',
  'currency',
  'cash',
  'fund',
  'crypto',
] as const;

const CURRENCY_OPTIONS = ['TRY', 'USD', 'EUR', 'GBP', 'JPY', 'CHF'] as const;
const CURRENCY_INLINE_LIMIT = 4;
const CASH_OPTIONS = [
  {value: 'USD', label: 'USD - US Dollar'},
  {value: 'EUR', label: 'EUR - Euro'},
  {value: 'TRY', label: 'TRY - Turkish Lira'},
] as const;

type Props = {
  visible: boolean;
  initial?: Asset | null;
  onClose: () => void;
  onSubmit: (input: CreateAssetInput) => Promise<void>;
};

function todayStr() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultsForAssetType(type: string) {
  if (type === 'silver') return {symbol: 'AG', name: 'Gümüş'};
  return {symbol: '', name: ''};
}

function getPurchaseCurrencyForType(type: string) {
  if (type === 'stock' || type === 'currency' || type === 'crypto') return 'USD';
  return 'TRY';
}

export function AssetFormModal({visible, initial, onClose, onSubmit}: Props) {
  const {colors} = useTheme();
  const {t} = useI18n();
  const isEdit = Boolean(initial);

  const [type, setType] = useState('stock');
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseCurrency, setPurchaseCurrency] = useState('USD');
  const [purchaseDate, setPurchaseDate] = useState(todayStr());
  const [saving, setSaving] = useState(false);
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [warning, setWarning] = useState('');

  const [stockQuery, setStockQuery] = useState('');
  const [stockSuggestions, setStockSuggestions] = useState<StockSymbol[]>([]);
  const [showStockSuggestions, setShowStockSuggestions] = useState(false);
  const [goldTypes, setGoldTypes] = useState<GoldType[]>([]);
  const [currencyTypes, setCurrencyTypes] = useState<CurrencyType[]>([]);
  const [showCurrencyMore, setShowCurrencyMore] = useState(false);
  const [fundList, setFundList] = useState<Fund[]>([]);
  const [fundQuery, setFundQuery] = useState('');
  const [cryptoList, setCryptoList] = useState<Crypto[]>([]);
  const [cryptoQuery, setCryptoQuery] = useState('');
  const [showCryptoSuggestions, setShowCryptoSuggestions] = useState(false);

  const stockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSelectingStockRef = useRef(false);

  const resetToInitial = useCallback(() => {
    if (initial) {
      setType(initial.type);
      setSymbol(initial.symbol);
      setName(initial.name);
      setQuantity(String(initial.quantity));
      setPurchasePrice(String(initial.purchasePrice));
      setPurchaseCurrency(initial.purchaseCurrency);
      setPurchaseDate(initial.purchaseDate?.slice(0, 10) || todayStr());
      setStockQuery(initial.symbol);
      setFundQuery(initial.symbol);
      setCryptoQuery(initial.symbol);
    } else {
      setType('stock');
      setSymbol('');
      setName('');
      setQuantity('');
      setPurchasePrice('');
      setPurchaseCurrency('USD');
      setPurchaseDate(todayStr());
      setStockQuery('');
      setFundQuery('');
      setCryptoQuery('');
    }
    setErrors({});
    setWarning('');
    setStockSuggestions([]);
    setShowStockSuggestions(false);
    setShowCurrencyMore(false);
    setShowCryptoSuggestions(false);
    isSelectingStockRef.current = false;
  }, [initial]);

  useEffect(() => {
    if (visible) resetToInitial();
  }, [visible, resetToInitial]);

  useEffect(() => {
    if (!visible) return;
    if (type === 'gold' && goldTypes.length === 0) {
      getGoldTypes().then(setGoldTypes);
    }
    if (type === 'currency' && currencyTypes.length === 0) {
      getCurrencyTypes().then(setCurrencyTypes);
    }
    if (type === 'fund' && fundList.length === 0) {
      getFundList().then(setFundList).catch(() => setFundList([]));
    }
    if (type === 'crypto' && cryptoList.length === 0) {
      getCryptoList().then(setCryptoList).catch(() => setCryptoList([]));
    }
    if (type === 'silver' && !isEdit) {
      setLoadingLookup(true);
      getSilverData()
        .then(data => {
          if (!data) return;
          setSymbol(data.kod || 'AG');
          setName(data.mobilAciklama || data.widgetAciklama || 'Gümüş');
          setPurchasePrice(data.satisNumeric.toFixed(4));
          setPurchaseCurrency('TRY');
        })
        .finally(() => setLoadingLookup(false));
    }
  }, [visible, type, goldTypes.length, currencyTypes.length, fundList.length, cryptoList.length, isEdit]);

  useEffect(() => {
    if (type !== 'stock') {
      setStockSuggestions([]);
      setShowStockSuggestions(false);
      return;
    }
    if (stockTimer.current) clearTimeout(stockTimer.current);
    if (!stockQuery || stockQuery.length < 1) {
      setStockSuggestions([]);
      setShowStockSuggestions(false);
      return;
    }
    stockTimer.current = setTimeout(async () => {
      if (isSelectingStockRef.current) return;
      const results = await searchStockSymbols(stockQuery);
      if (isSelectingStockRef.current) return;
      setStockSuggestions(results);
      setShowStockSuggestions(results.length > 0);
    }, 450);
    return () => {
      if (stockTimer.current) clearTimeout(stockTimer.current);
    };
  }, [stockQuery, type]);

  const fundSuggestions = useMemo(() => {
    const q = fundQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return fundList.slice(0, 10);
    return fundList
      .filter(f => {
        const kod = String(f.fon_kodu || '').toLocaleLowerCase('tr-TR');
        const adi = String(f.fon_adi || '').toLocaleLowerCase('tr-TR');
        return kod.includes(q) || adi.includes(q);
      })
      .slice(0, 10);
  }, [fundList, fundQuery]);

  const cryptoSuggestions = useMemo(() => {
    const q = cryptoQuery.trim().toLocaleLowerCase('en-US');
    if (!q) return [];
    return cryptoList
      .filter(c => {
        const sym = String(c.symbol || '').toLowerCase();
        const n = String(c.name || '').toLowerCase();
        return sym.includes(q) || n.includes(q);
      })
      .slice(0, 10);
  }, [cryptoList, cryptoQuery]);

  const inlineCurrencyTypes = useMemo(() => {
    const primary = currencyTypes.slice(0, CURRENCY_INLINE_LIMIT);
    if (!symbol) return primary;
    if (primary.some(item => item.kod === symbol)) return primary;
    const selected = currencyTypes.find(item => item.kod === symbol);
    if (!selected) return primary;
    if (primary.length < CURRENCY_INLINE_LIMIT) return [...primary, selected];
    return [...primary.slice(0, CURRENCY_INLINE_LIMIT - 1), selected];
  }, [currencyTypes, symbol]);

  const overflowCurrencyTypes = useMemo(() => {
    const inlineCodes = new Set(inlineCurrencyTypes.map(item => item.kod));
    return currencyTypes.filter(item => !inlineCodes.has(item.kod));
  }, [currencyTypes, inlineCurrencyTypes]);

  const onTypeChange = (next: string) => {
    const defaults = getDefaultsForAssetType(next);
    setType(next);
    setSymbol(defaults.symbol);
    setName(defaults.name);
    setQuantity('');
    setPurchasePrice('');
    setPurchaseCurrency(getPurchaseCurrencyForType(next));
    setErrors({});
    setWarning('');
    setStockQuery('');
    setStockSuggestions([]);
    setShowStockSuggestions(false);
    setShowCurrencyMore(false);
    setFundQuery('');
    setCryptoQuery('');
    setShowCryptoSuggestions(false);
    isSelectingStockRef.current = false;
  };

  const onStockQueryChange = (value: string) => {
    isSelectingStockRef.current = false;
    setStockQuery(value);
    setSymbol(value);
    if (!value.trim()) {
      setShowStockSuggestions(false);
      setStockSuggestions([]);
    }
  };

  const selectStock = async (item: StockSymbol) => {
    isSelectingStockRef.current = true;
    setShowStockSuggestions(false);
    setStockSuggestions([]);
    setStockQuery(item.symbol);
    setSymbol(item.symbol);
    setName(item.name || item.symbol);
    setPurchaseCurrency(item.currency || 'TRY');
    setLoadingLookup(true);
    try {
      const details = await getStockDetails(item.symbol);
      if (details?.currentPrice != null && details.priceAvailable !== false) {
        setPurchasePrice(Number(details.currentPrice).toFixed(4));
        setPurchaseCurrency(details.currency || item.currency || 'USD');
        setName(details.name || item.name || item.symbol);
        setWarning('');
      } else {
        setWarning(t('portfolio.priceManualHint'));
      }
    } finally {
      setLoadingLookup(false);
      setTimeout(() => {
        isSelectingStockRef.current = false;
      }, 600);
    }
  };

  const selectGold = async (kod: string) => {
    setSymbol(kod);
    setLoadingLookup(true);
    try {
      const details = await getGoldDetails(kod);
      if (details) {
        setSymbol(details.kod);
        setName(details.mobilAciklama);
        setPurchasePrice(details.satisNumeric.toFixed(4));
        setPurchaseCurrency('TRY');
      }
    } finally {
      setLoadingLookup(false);
    }
  };

  const selectCurrency = async (kod: string) => {
    setSymbol(kod);
    setLoadingLookup(true);
    try {
      const details = await getCurrencyDetails(kod);
      if (details) {
        setSymbol(details.kod);
        setName(details.aciklama || details.mobilAciklama);
        setPurchasePrice(details.satisNumeric.toFixed(4));
        setPurchaseCurrency('TRY');
      }
    } finally {
      setLoadingLookup(false);
    }
  };

  const selectCash = async (kod: string) => {
    setSymbol(kod);
    if (kod === 'TRY') {
      setName('Turkish Lira');
      setPurchasePrice('1.0000');
      setPurchaseCurrency('TRY');
      return;
    }
    setName(kod === 'USD' ? 'US Dollar' : 'Euro');
    setPurchaseCurrency('TRY');
    setLoadingLookup(true);
    try {
      const details = await getCurrencyDetails(kod);
      if (details) {
        setSymbol(details.kod);
        setName(details.aciklama || details.mobilAciklama);
        setPurchasePrice(details.satisNumeric.toFixed(4));
        setPurchaseCurrency('TRY');
      }
    } finally {
      setLoadingLookup(false);
    }
  };

  const selectFund = async (fund: Fund) => {
    const kod = fund.fon_kodu;
    setFundQuery(kod);
    setSymbol(kod);
    setName(fund.fon_adi || kod);
    setPurchaseCurrency('TRY');
    setLoadingLookup(true);
    try {
      const price = await getFundPrice(kod);
      if (price?.son_fiyat != null) {
        setPurchasePrice(Number(price.son_fiyat).toFixed(4));
        if (price.fon_adi) setName(price.fon_adi);
      }
    } finally {
      setLoadingLookup(false);
    }
  };

  const selectCrypto = async (coin: Crypto) => {
    const sym = coin.symbol;
    setShowCryptoSuggestions(false);
    setCryptoQuery(sym);
    setSymbol(sym);
    setName(coin.name || sym);
    setPurchaseCurrency('USD');
    setLoadingLookup(true);
    try {
      const price = await getCryptoPrice(sym);
      if (price?.last_price != null) {
        setPurchasePrice(Number(price.last_price).toFixed(8));
        if (price.name) setName(price.name);
      }
    } finally {
      setLoadingLookup(false);
    }
  };

  const onCryptoQueryChange = (value: string) => {
    setCryptoQuery(value);
    setShowCryptoSuggestions(value.trim().length > 0);
  };

  const renderCurrencyChip = (item: CurrencyType) => {
    const active = symbol === item.kod;
    const chip = getChipColors(colors, active);
    return (
      <TouchableOpacity
        key={item.kod}
        onPress={() => {
          setShowCurrencyMore(false);
          selectCurrency(item.kod);
        }}
        style={[
          styles.chip,
          {
            backgroundColor: chip.backgroundColor,
            borderColor: chip.borderColor,
          },
        ]}>
        <Text
          style={{
            color: chip.color,
            fontSize: 12,
            fontWeight: '600',
          }}>
          {item.kod}
        </Text>
      </TouchableOpacity>
    );
  };

  const handleSave = async () => {
    const form = {
      type,
      symbol,
      name,
      quantity,
      purchasePrice,
      purchaseDate,
      purchaseCurrency,
    };
    const validation = validateAssetForm(form);
    if (validation.length) {
      const map: Record<string, string> = {};
      validation.forEach(e => {
        map[e.field] = e.message;
      });
      setErrors(map);
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        type,
        symbol,
        name,
        quantity: parseFloat(quantity),
        purchasePrice: parseFloat(purchasePrice),
        purchaseCurrency: type === 'crypto' ? 'USD' : purchaseCurrency,
        purchaseDate,
      });
      onClose();
    } catch (e) {
      setWarning(String(e));
    } finally {
      setSaving(false);
    }
  };

  const suggestionStyle = [
    styles.suggestionBox,
    {borderColor: colors.border, backgroundColor: colors.surface},
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={modalPresentationStyle()}
      onRequestClose={onClose}>
      <View style={[styles.wrap, {backgroundColor: colors.background}]}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="always">
          <Title>{isEdit ? t('portfolio.edit') : t('portfolio.add')}</Title>
          {loadingLookup ? (
            <ActivityIndicator color={colors.primary} style={{marginVertical: 8}} />
          ) : null}
          {warning ? (
            <Text style={{color: colors.warning, marginBottom: 8}}>{warning}</Text>
          ) : null}

          <Text style={[styles.label, {color: colors.textSecondary}]}>
            {t('portfolio.type')}
          </Text>
          <View style={styles.typeRow}>
            {TYPES.map(item => {
              const active = type === item;
              const chip = getChipColors(colors, active);
              return (
                <TouchableOpacity
                  key={item}
                  onPress={() => onTypeChange(item)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: chip.backgroundColor,
                      borderColor: chip.borderColor,
                    },
                  ]}>
                  <Text
                    style={{
                      color: chip.color,
                      fontSize: 12,
                      fontWeight: '600',
                    }}>
                    {t(`assetType.${item}`)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {type === 'stock' ? (
            <>
              <Input
                label={t('portfolio.symbolSearch')}
                value={stockQuery}
                onChangeText={onStockQueryChange}
                autoCapitalize="characters"
                error={errors.symbol}
              />
              {showStockSuggestions && stockSuggestions.length > 0 ? (
                <View style={suggestionStyle}>
                  {stockSuggestions.map(item => (
                    <TouchableOpacity
                      key={item.symbol}
                      style={styles.suggestionRow}
                      onPress={() => selectStock(item)}>
                      <Text style={{color: colors.textPrimary, fontWeight: '600'}}>
                        {item.symbol}
                      </Text>
                      <Text style={{color: colors.textSecondary, fontSize: 12}}>
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}
            </>
          ) : null}

          {type === 'gold' ? (
            <View style={styles.pickerBlock}>
              <Text style={[styles.label, {color: colors.textSecondary}]}>
                {t('portfolio.symbol')}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {goldTypes.map(item => {
                  const active = symbol === item.kod;
                  const chip = getChipColors(colors, active);
                  return (
                    <TouchableOpacity
                      key={item.kod}
                      onPress={() => selectGold(item.kod)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: chip.backgroundColor,
                          borderColor: chip.borderColor,
                          marginRight: 8,
                        },
                      ]}>
                      <Text
                        style={{
                          color: chip.color,
                          fontSize: 12,
                          fontWeight: '600',
                        }}>
                        {item.widgetAciklama || item.mobilAciklama}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {type === 'currency' ? (
            <View style={styles.pickerBlock}>
              <Text style={[styles.label, {color: colors.textSecondary}]}>
                {t('portfolio.symbol')}
              </Text>
              <View style={styles.currencyRow}>
                {inlineCurrencyTypes.map(renderCurrencyChip)}
                {overflowCurrencyTypes.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => setShowCurrencyMore(prev => !prev)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: getChipColors(colors, showCurrencyMore)
                          .backgroundColor,
                        borderColor: getChipColors(colors, showCurrencyMore)
                          .borderColor,
                      },
                    ]}>
                    <Text
                      style={{
                        color: getChipColors(colors, showCurrencyMore).color,
                        fontSize: 12,
                        fontWeight: '600',
                      }}>
                      {t('portfolio.moreOptions')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              {showCurrencyMore && overflowCurrencyTypes.length > 0 ? (
                <View
                  style={[
                    styles.moreOptionsBox,
                    {borderColor: colors.border, backgroundColor: colors.surface},
                  ]}>
                  <View style={styles.moreOptionsWrap}>
                    {overflowCurrencyTypes.map(renderCurrencyChip)}
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

          {type === 'cash' ? (
            <View style={styles.typeRow}>
              {CASH_OPTIONS.map(item => {
                const active = symbol === item.value;
                const chip = getChipColors(colors, active);
                return (
                  <TouchableOpacity
                    key={item.value}
                    onPress={() => selectCash(item.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: chip.backgroundColor,
                        borderColor: chip.borderColor,
                      },
                    ]}>
                    <Text
                      style={{
                        color: chip.color,
                        fontSize: 12,
                        fontWeight: '600',
                      }}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          {type === 'fund' ? (
            <>
              <Input
                label={t('portfolio.fundSearch')}
                value={fundQuery}
                onChangeText={setFundQuery}
                error={errors.symbol}
              />
              <View style={suggestionStyle}>
                {fundSuggestions.map(item => (
                  <TouchableOpacity
                    key={item.fon_kodu}
                    style={styles.suggestionRow}
                    onPress={() => selectFund(item)}>
                    <Text style={{color: colors.textPrimary, fontWeight: '600'}}>
                      {item.fon_kodu}
                    </Text>
                    <Text style={{color: colors.textSecondary, fontSize: 12}}>
                      {item.fon_adi}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}

          {type === 'crypto' ? (
            <>
              <Input
                label={t('portfolio.cryptoSearch')}
                value={cryptoQuery}
                onChangeText={onCryptoQueryChange}
                autoCapitalize="characters"
                error={errors.symbol}
              />
              {showCryptoSuggestions && cryptoSuggestions.length > 0 ? (
                <View style={suggestionStyle}>
                  {cryptoSuggestions.map(item => (
                    <TouchableOpacity
                      key={item.symbol}
                      style={styles.suggestionRow}
                      onPress={() => selectCrypto(item)}>
                      <Text style={{color: colors.textPrimary, fontWeight: '600'}}>
                        {item.symbol}
                      </Text>
                      <Text style={{color: colors.textSecondary, fontSize: 12}}>
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}
            </>
          ) : null}

          {(type === 'silver' ||
            type === 'gold' ||
            type === 'currency' ||
            type === 'cash' ||
            type === 'stock' ||
            type === 'fund' ||
            type === 'crypto') && (
            <Input
              label={t('portfolio.name')}
              value={name}
              editable={false}
              error={errors.name}
            />
          )}

          {type === 'silver' ? (
            <Input
              label={t('portfolio.symbol')}
              value={symbol}
              editable={false}
              error={errors.symbol}
            />
          ) : null}

          <Input
            label={t('portfolio.quantity')}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
            error={errors.quantity}
          />
          <Input
            label={t('portfolio.purchasePrice')}
            value={purchasePrice}
            onChangeText={setPurchasePrice}
            keyboardType="decimal-pad"
            error={errors.purchasePrice}
          />

          {type !== 'crypto' ? (
            <>
              <Text style={[styles.label, {color: colors.textSecondary}]}>
                {t('portfolio.purchaseCurrency')}
              </Text>
              <View style={styles.typeRow}>
                {CURRENCY_OPTIONS.map(ccy => {
                  const active = purchaseCurrency === ccy;
                  const chip = getChipColors(colors, active);
                  return (
                    <TouchableOpacity
                      key={ccy}
                      onPress={() => setPurchaseCurrency(ccy)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: chip.backgroundColor,
                          borderColor: chip.borderColor,
                        },
                      ]}>
                      <Text
                        style={{
                          color: chip.color,
                          fontSize: 12,
                          fontWeight: '600',
                        }}>
                        {ccy}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : null}

          <ThemeCalendarField
            label={t('portfolio.purchaseDate')}
            value={purchaseDate}
            onChange={setPurchaseDate}
            error={errors.purchaseDate}
            maximumDate={new Date()}
          />

          <View style={styles.actions}>
            <Button
              label={t('portfolio.cancel')}
              onPress={onClose}
              variant="ghost"
            />
            <Button
              label={t('portfolio.save')}
              onPress={handleSave}
              loading={saving}
            />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {flex: 1},
  content: {padding: 20, paddingBottom: 40},
  label: {fontSize: 13, marginBottom: 8, fontWeight: '500'},
  typeRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12},
  currencyRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  moreOptionsBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 4,
  },
  moreOptionsWrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  actions: {marginTop: 12, gap: 10},
  suggestionBox: {
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 12,
    maxHeight: 180,
    overflow: 'hidden',
  },
  suggestionRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148,163,184,0.35)',
  },
  pickerBlock: {marginBottom: 12},
});
