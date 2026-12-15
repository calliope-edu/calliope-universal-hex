import { describe, expect, it } from 'vitest';
import { translate, type Key } from './i18n';

const keys = (lang: string) => {
  // translate() with no params leaves placeholders in place.
  const placeholders = (key: Key) =>
    (translate(lang, key).match(/\{\w+\}/g) ?? []).sort();
  return placeholders;
};

describe('webtool texts', () => {
  it('German and English use the same placeholders', () => {
    const en = keys('en');
    const de = keys('de');
    const all = [
      'notHexFile',
      'notIntelHex',
      'alreadyUniversal',
      'wrongBoard',
      'likelyWrongBoard',
      'unknownChip',
      'merged',
      'mergeFailed',
      'notUniversal',
      'splitFailed',
    ] as Key[];
    for (const k of all) expect(de(k), k).toEqual(en(k));
  });

  it('fills placeholders', () => {
    expect(
      translate('de', 'wrongBoard', {
        name: 'a.hex',
        board: 'Calliope mini 1/2',
        other: 'Calliope mini 3',
      })
    ).toBe(
      '„a.hex“ ist für den Calliope mini 3 gebaut, nicht für den Calliope mini 1/2.'
    );
    expect(translate('xx', 'close')).toBe('Close');
  });
});
