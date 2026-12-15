// Merge and split, on top of this repository's library (../../src).
import {
  createUniversalHex,
  isUniversalHex,
  separateUniversalHex,
} from '../../src/index';

/** Board IDs the merged Universal Hex uses: nRF51 (mini 1/2) and nRF52833 (mini 3). */
const BOARD_ID_V1_2 = 0x9900;
const BOARD_ID_V3 = 0x9903;
const NRF51_IDS = [0x9900, 0x9901];
const NRF52_IDS = [0x9903, 0x9904, 0x9905, 0x9906];

/**
 * Strip MakeCode project metadata after the EOF record. MakeCode hex files end
 * the firmware with an EOF record followed by more records (the project
 * source); only the firmware goes into a Universal Hex.
 */
export function stripMakeCodeMetadata(hex: string): string {
  const eof = ':00000001FF';
  const i = hex.indexOf(eof);
  if (i === -1) return hex;
  const after = hex.slice(i + eof.length).trimStart();
  return after.startsWith(':') ? hex.slice(0, i + eof.length) + '\n' : hex;
}

export { isUniversalHex };

/** A plain Intel Hex starts with a record; a quick check before merging. */
export function looksLikeIntelHex(text: string): boolean {
  return text.trimStart().startsWith(':');
}

export type Chip = 'nrf51' | 'nrf52';

export interface ChipGuess {
  chip: Chip;
  /**
   * True only when the hex can't run on the other chip: flash data above
   * 0x40000 (256 KB), which the nRF51 doesn't have. Everything else rests on
   * the stack-pointer convention below and can be wrong for unusual builds.
   */
  certain: boolean;
}

/**
 * Which chip an Intel Hex was built for, from its contents; undefined if it
 * can't be told (interface firmware, a bootloader, another chip).
 *
 * - nRF52833 (mini 3), certain: flash data above 0x40000.
 * - nRF52833 (mini 3), likely: a vector table whose initial stack pointer is
 *   the RAM end only the nRF52833 has (0x20020000, 128 KB), at 0x0 without a
 *   SoftDevice or at 0x1C000 after the S113 SoftDevice. Small mini 3 programs
 *   only show this.
 * - nRF51 (mini 1/2), likely: a stack pointer at the end of 16 or 32 KB RAM
 *   (0x20004000 / 0x20008000) at 0x18000 after the S110 SoftDevice or at 0x0,
 *   or the S110 SoftDevice itself at 0x0 (its first word is 0x7C0). An
 *   nRF52833 build linked for less RAM would look the same, so never certain.
 */
export function detectChip(hex: string): ChipGuess | undefined {
  const mem = readIntelHex(stripMakeCodeMetadata(hex));
  if (!mem) return undefined;
  const msp = (addr: number) => mem.word(addr);
  // Linker scripts put the initial stack pointer at the very end of RAM, so
  // only exact RAM ends count (other values are e.g. interface-chip firmware).
  const nrf51Ram = (v: number | undefined) =>
    v === 0x20004000 || v === 0x20008000;
  const nrf52OnlyRam = (v: number | undefined) => v === 0x20020000;

  if (mem.maxFlash > 0x40000) return { chip: 'nrf52', certain: true };
  if (nrf52OnlyRam(msp(0x0)) || nrf52OnlyRam(msp(0x1c000)))
    return { chip: 'nrf52', certain: false };
  if (msp(0x0) === 0x7c0 || nrf51Ram(msp(0x18000)) || nrf51Ram(msp(0x0)))
    return { chip: 'nrf51', certain: false };
  return undefined;
}

/** Just enough Intel Hex reading for detectChip: the flash end and 32-bit words. */
function readIntelHex(
  hex: string
):
  | { maxFlash: number; word: (addr: number) => number | undefined }
  | undefined {
  const bytes = new Map<number, number>();
  let base = 0;
  let maxFlash = 0;
  for (const raw of hex.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (!/^:[0-9A-Fa-f]{10,}$/.test(line)) return undefined;
    const len = parseInt(line.slice(1, 3), 16);
    const offset = parseInt(line.slice(3, 7), 16);
    const type = parseInt(line.slice(7, 9), 16);
    const data = line.slice(9, 9 + len * 2);
    if (type === 0x00) {
      const start = base + offset;
      // Only the words detectChip reads are kept; the end of flash for all.
      for (let i = 0; i < len; i++) {
        const a = start + i;
        if (
          a < 4 ||
          (a >= 0x18000 && a < 0x18004) ||
          (a >= 0x1c000 && a < 0x1c004)
        )
          bytes.set(a, parseInt(data.slice(i * 2, i * 2 + 2), 16));
      }
      if (start < 0x10000000) maxFlash = Math.max(maxFlash, start + len);
    } else if (type === 0x01) {
      break;
    } else if (type === 0x02) {
      base = parseInt(data, 16) * 16;
    } else if (type === 0x04) {
      base = parseInt(data, 16) * 0x10000;
    }
  }
  const word = (addr: number) => {
    const b = [0, 1, 2, 3].map((i) => bytes.get(addr + i));
    if (b.some((x) => x === undefined)) return undefined;
    return (b[0]! | (b[1]! << 8) | (b[2]! << 16) | (b[3]! << 24)) >>> 0;
  };
  return { maxFlash, word };
}

/** Universal Hex from a mini 1/2 (nRF51) and a mini 3 (nRF52833) Intel Hex. */
export function mergeHex(v12Hex: string, v3Hex: string): string {
  return createUniversalHex([
    { hex: stripMakeCodeMetadata(v12Hex), boardId: BOARD_ID_V1_2 },
    { hex: stripMakeCodeMetadata(v3Hex), boardId: BOARD_ID_V3 },
  ]);
}

export interface HexPart {
  boardId: number;
  fileName: string;
  hex: string;
}

/** The Intel Hex images inside a Universal Hex, one per board ID. */
export function splitHex(universalHex: string): HexPart[] {
  return separateUniversalHex(universalHex).map(({ boardId, hex }) => {
    let fileName = `board-0x${boardId.toString(16).padStart(4, '0')}.hex`;
    if (NRF51_IDS.includes(boardId)) fileName = 'CalliopeMiniV1_2.hex';
    else if (NRF52_IDS.includes(boardId)) fileName = 'CalliopeMiniV3.hex';
    return { boardId, hex, fileName };
  });
}

/** Let the browser save a text file. */
export function downloadTextFile(fileName: string, text: string): void {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'application/octet-stream' })
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
