import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  detectChip,
  isUniversalHex,
  mergeHex,
  splitHex,
  stripMakeCodeMetadata,
} from './hex';

const file = (name: string) =>
  readFileSync(
    new URL(`../../src/__tests__/hex-files/${name}`, import.meta.url),
    'utf8'
  );
const V1 = file('1-duck-umbrella-16.hex');
const V2 = file('2-ghost-music-16.hex');

describe('webtool merge / split', () => {
  it('merges a mini 1/2 and a mini 3 hex and splits them back', () => {
    const uh = mergeHex(V1, V2);
    expect(isUniversalHex(uh)).toBe(true);
    const parts = splitHex(uh);
    expect(parts.map((p) => p.fileName)).toEqual([
      'CalliopeMiniV1_2.hex',
      'CalliopeMiniV3.hex',
    ]);
    expect(parts.map((p) => p.boardId)).toEqual([0x9900, 0x9903]);
  });

  it('names 0x9901 images as mini 1/2', () => {
    const parts = splitHex(file('combined-16-blocks-1-9901-2-9903.hex'));
    expect(parts[0]).toMatchObject({
      boardId: 0x9901,
      fileName: 'CalliopeMiniV1_2.hex',
    });
    expect(parts[1]).toMatchObject({
      boardId: 0x9903,
      fileName: 'CalliopeMiniV3.hex',
    });
  });

  it('strips MakeCode project data after the EOF record', () => {
    const withMeta = V1 + ':0400000AABCDEF00\n';
    expect(stripMakeCodeMetadata(withMeta).trim()).toBe(V1.trim());
    expect(stripMakeCodeMetadata(V1)).toBe(V1);
  });

  it('tells nRF51 (mini 1/2) and nRF52833 (mini 3) hexes apart', () => {
    expect(detectChip(V1)).toEqual({ chip: 'nrf51', certain: false });
    expect(detectChip(V2)?.chip).toBe('nrf52');
    // The parts of a Universal Hex, MakeCode project data included.
    const [p1, p2] = splitHex(file('combined-32-sections-1-9901-2-9903.hex'));
    expect(detectChip(p1.hex + ':0400000AABCDEF00\n')?.chip).toBe('nrf51');
    expect(detectChip(p2.hex)?.chip).toBe('nrf52');
  });

  it('returns undefined when the chip cannot be told', () => {
    expect(detectChip(':00000001FF\n')).toBeUndefined();
    expect(detectChip('not a hex')).toBeUndefined();
  });

  it('is certain about nRF52833 only when the hex uses more than 256 KB', () => {
    // A record above 0x40000 makes any hex a certain nRF52833 one.
    const above = ':020000040004F6\n:0400000001020304F2\n:00000001FF\n';
    expect(detectChip(above)).toEqual({ chip: 'nrf52', certain: true });
  });
});
