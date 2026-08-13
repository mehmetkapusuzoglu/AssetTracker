export type AltinKaynakItem = {
  Kod: string;
  Satis: string;
  Alis: string;
  WidgetAciklama?: string;
  MobilAciklama?: string;
  Aciklama?: string;
  Main?: boolean;
};

export type SilverTypeDto = {
  kod: string;
  widgetAciklama: string;
  mobilAciklama: string;
  satis: string;
  satisNumeric: number;
  alis: string;
  alisNumeric: number;
};

export function parseAltinPrice(priceStr: string): number {
  const parsed = parseFloat(
    String(priceStr || '0')
      .replace(/\./g, '')
      .replace(',', '.'),
  );
  return Number.isFinite(parsed) ? parsed : 0;
}

function silverBlob(item: AltinKaynakItem): string {
  return [item.WidgetAciklama, item.MobilAciklama, item.Aciklama]
    .join(' ')
    .toLocaleLowerCase('tr-TR');
}

export function isSilverFeedItem(item: AltinKaynakItem): boolean {
  const kod = String(item.Kod || '')
    .trim()
    .toUpperCase();
  const blob = silverBlob(item);
  return (
    kod === 'AG' ||
    kod.startsWith('AG') ||
    blob.includes('gümüş') ||
    blob.includes('gumus') ||
    blob.includes('silver')
  );
}

export function silverLabel(item: AltinKaynakItem): string {
  return String(item.WidgetAciklama || item.MobilAciklama || item.Kod || '').trim();
}

export function mapSilverType(item: AltinKaynakItem): SilverTypeDto {
  return {
    kod: item.Kod,
    widgetAciklama: item.WidgetAciklama || item.MobilAciklama || item.Kod,
    mobilAciklama: item.MobilAciklama || item.WidgetAciklama || item.Kod,
    satis: item.Satis,
    satisNumeric: parseAltinPrice(item.Satis),
    alis: item.Alis,
    alisNumeric: parseAltinPrice(item.Alis),
  };
}

/** Gram silver (formerly WidgetAciklama "Gl Gümüş", now "Gümüş" / Kod AG). */
export function pickDefaultSilverItem(
  list: AltinKaynakItem[],
): AltinKaynakItem | undefined {
  const silvers = list
    .filter(isSilverFeedItem)
    .filter(item => parseAltinPrice(item.Satis) > 0);
  if (silvers.length === 0) return undefined;

  const byKodAg = silvers.find(
    item => String(item.Kod).trim().toUpperCase() === 'AG',
  );
  if (byKodAg) return byKodAg;

  const byLegacyLabel = silvers.find(item => {
    const blob = silverBlob(item);
    return blob.includes('gl gümüş') || blob.includes('gl gumus');
  });
  if (byLegacyLabel) return byLegacyLabel;

  return silvers.find(item => item.Main) || silvers[0];
}

export function resolveSilverSearchKod(
  raw: string,
  list: AltinKaynakItem[],
): string {
  const silvers = list.filter(isSilverFeedItem);
  const fallback = pickDefaultSilverItem(silvers)?.Kod || 'AG';
  const source = String(raw || '').trim();
  if (!source) return fallback;

  const upper = source.toUpperCase();
  const aliases = new Set([
    'SILVER',
    'GUMUS',
    'GÜMÜŞ',
    'GL GÜMÜŞ',
    'GL GUMUS',
    'KG KÜLÇE GÜMÜŞ',
    'KG KULCE GUMUS',
  ]);
  if (aliases.has(upper)) return fallback;

  const exactKod = silvers.find(
    item => String(item.Kod).trim().toUpperCase() === upper,
  );
  if (exactKod) return exactKod.Kod;

  const byLabel = silvers.find(
    item => silverLabel(item).toLocaleUpperCase('tr-TR') === source.toLocaleUpperCase('tr-TR'),
  );
  if (byLabel) return byLabel.Kod;

  return fallback;
}
