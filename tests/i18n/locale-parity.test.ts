import { isAppLanguage, resolveAppLanguage } from '@/i18n';
import english from '@/i18n/locales/en.json';
import turkish from '@/i18n/locales/tr.json';

type NestedRecord = { [key: string]: string | NestedRecord };

const flattenLocaleEntries = (record: NestedRecord, prefix = ''): Record<string, string> => {
  const entries: Record<string, string> = {};

  Object.entries(record).forEach(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      entries[fullKey] = value;
    } else {
      Object.assign(entries, flattenLocaleEntries(value, fullKey));
    }
  });

  return entries;
};

const extractPlaceholders = (value: string): string[] =>
  [...value.matchAll(/\{\{\s*([^}\s]+)\s*\}\}/gu)].map((match) => match[1] ?? '').sort();

describe('i18n locale parity and language resolution', () => {
  const enEntries = flattenLocaleEntries(english);
  const trEntries = flattenLocaleEntries(turkish);

  it('keeps identical key sets across English and Turkish locales', () => {
    expect(Object.keys(trEntries).sort()).toEqual(Object.keys(enEntries).sort());
  });

  it('has non-empty translations and matching interpolation placeholders for every key', () => {
    Object.entries(enEntries).forEach(([key, enValue]) => {
      const trValue = trEntries[key];

      expect(enValue.trim().length).toBeGreaterThan(0);
      expect(trValue?.trim().length).toBeGreaterThan(0);
      expect(extractPlaceholders(trValue ?? '')).toEqual(extractPlaceholders(enValue));
    });
  });

  it('resolves supported language tags and falls back to English', () => {
    expect(isAppLanguage('en')).toBe(true);
    expect(isAppLanguage('tr')).toBe(true);
    expect(isAppLanguage('fr')).toBe(false);

    expect(resolveAppLanguage('tr-TR')).toBe('tr');
    expect(resolveAppLanguage('TR_tr')).toBe('tr');
    expect(resolveAppLanguage('en-GB')).toBe('en');
    expect(resolveAppLanguage('de-DE')).toBe('en');
    expect(resolveAppLanguage(undefined)).toBe('en');
    expect(resolveAppLanguage(null)).toBe('en');
  });
});
