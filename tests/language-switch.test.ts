import { describe, it, expect } from 'vitest';
import { languageOptions, languagePath } from '../src/language-switch';
import { LOCALES, filterLocales, withAudience } from '../src/locales';

const all = Object.values(LOCALES);

describe('languageOptions', () => {
  it('offers every served language by its code in capitals, the page\'s own selected', () => {
    expect(languageOptions(all, 'he')).toEqual([
      { code: 'uk', label: 'UK', selected: false },
      { code: 'en', label: 'EN', selected: false },
      { code: 'he', label: 'HE', selected: true },
      { code: 'lt', label: 'LT', selected: false },
    ]);
  });

  it('offers no draft language on production', () => {
    const drafted = all.map((l) => (l.code === 'lt' ? { ...l, status: 'draft' as const } : l));
    expect(languageOptions(filterLocales(drafted, false), 'uk').map((o) => o.code)).toEqual(['uk', 'en', 'he']);
  });

  it('has no entry for the organisers\' page, which shows its locale selected', () => {
    const organizers = withAudience(LOCALES.uk, 'organizers')!;
    const options = languageOptions(all, organizers.code);
    expect(options.find((o) => o.selected)?.code).toBe('uk');
    expect(options.map((o) => languagePath(o.code))).toEqual(['/uk/', '/en/', '/he/', '/lt/']);
  });
});
