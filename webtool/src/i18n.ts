// German / English texts, as in the Calliope WebUSB Flasher. Placeholders in
// braces ({name}) are filled by translate().

const en = {
  appTitle: 'Universal Hex Tools',
  language: 'Language',
  intro:
    'A Universal Hex holds the programs for every Calliope mini version in one file. Merge two Intel Hex files into one, or split a Universal Hex into its parts.',
  mergeTitle: 'Merge',
  mergeDescription:
    'One Intel Hex for the Calliope mini 1/2, one for the Calliope mini 3.',
  createUniversalHex: 'Create Universal Hex',
  splitTitle: 'Split',
  splitDescription: 'Get the Intel Hex files inside a Universal Hex.',
  downloadAll: 'Download all',
  close: 'Close',
  footer:
    'Files are processed in the browser and are not uploaded. MakeCode project data after the end of a hex file is removed when merging.',
  dropHint: 'Drop a .hex file here',
  selectFile: 'Select file',
  replaceFile: 'Replace',
  notHexFile: '"{name}" is not a .hex file.',
  notIntelHex: '"{name}" is not an Intel Hex file.',
  alreadyUniversal:
    '"{name}" is already a Universal Hex. Split it below to get its Intel Hex files.',
  wrongBoard: '"{name}" is built for the {other}, not the {board}.',
  likelyWrongBoard:
    '"{name}" looks like a {other} program. Make sure it is a {board} program.',
  unknownChip:
    'Could not tell which chip "{name}" is built for. Make sure it is a {board} program.',
  merged: 'Universal Hex created: {name}',
  mergeFailed: 'Could not create the Universal Hex: {error}',
  notUniversal: '"{name}" is a plain Intel Hex, not a Universal Hex.',
  splitFailed: 'Could not split "{name}": {error}',
};

export type Key = keyof typeof en;

const de: Record<Key, string> = {
  appTitle: 'Universal-Hex-Werkzeuge',
  language: 'Sprache',
  intro:
    'Eine Universal Hex enthält die Programme für alle Versionen des Calliope mini in einer Datei. Füge zwei Intel-Hex-Dateien zu einer zusammen oder teile eine Universal Hex in ihre Teile auf.',
  mergeTitle: 'Zusammenfügen',
  mergeDescription:
    'Eine Intel-Hex-Datei für den Calliope mini 1/2, eine für den Calliope mini 3.',
  createUniversalHex: 'Universal Hex erstellen',
  splitTitle: 'Aufteilen',
  splitDescription: 'Die Intel-Hex-Dateien aus einer Universal Hex holen.',
  downloadAll: 'Alle herunterladen',
  close: 'Schließen',
  footer:
    'Die Dateien werden im Browser verarbeitet und nicht hochgeladen. MakeCode-Projektdaten am Ende einer Hex-Datei werden beim Zusammenfügen entfernt.',
  dropHint: '.hex-Datei hier ablegen',
  selectFile: 'Datei auswählen',
  replaceFile: 'Ersetzen',
  notHexFile: '„{name}“ ist keine .hex-Datei.',
  notIntelHex: '„{name}“ ist keine Intel-Hex-Datei.',
  alreadyUniversal:
    '„{name}“ ist bereits eine Universal Hex. Unten aufteilen, um ihre Intel-Hex-Dateien zu erhalten.',
  wrongBoard: '„{name}“ ist für den {other} gebaut, nicht für den {board}.',
  likelyWrongBoard:
    '„{name}“ sieht nach einem Programm für den {other} aus. Bitte prüfen, ob es ein Programm für den {board} ist.',
  unknownChip:
    'Für welchen Chip „{name}“ gebaut ist, lässt sich nicht erkennen. Bitte prüfen, ob es ein Programm für den {board} ist.',
  merged: 'Universal Hex erstellt: {name}',
  mergeFailed: 'Die Universal Hex konnte nicht erstellt werden: {error}',
  notUniversal: '„{name}“ ist eine normale Intel Hex, keine Universal Hex.',
  splitFailed: '„{name}“ konnte nicht aufgeteilt werden: {error}',
};

const TRANSLATIONS: Record<string, Record<Key, string>> = { en, de };

/** For calliope-ui's LocaleSwitcher. */
export const LOCALES = [
  { code: 'de', name: 'Deutsch' },
  { code: 'en', name: 'English' },
];

/** Stored choice, else the browser's language, else German. */
export function detectLanguage(): string {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem('lang');
  } catch {
    /* private mode etc. */
  }
  if (stored && stored in TRANSLATIONS) return stored;
  return (
    (navigator.languages || [navigator.language])
      .map((l) => l.split('-')[0])
      .find((l) => l in TRANSLATIONS) ?? 'de'
  );
}

export function storeLanguage(lang: string): void {
  try {
    localStorage.setItem('lang', lang);
  } catch {
    /* private mode etc. */
  }
}

export type Params = Record<string, string>;

export function translate(lang: string, key: Key, params: Params = {}): string {
  const text = (TRANSLATIONS[lang] ?? en)[key] ?? en[key];
  return text.replace(/\{(\w+)\}/g, (m, p: string) => params[p] ?? m);
}
