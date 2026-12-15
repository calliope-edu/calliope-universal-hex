<script lang="ts">
  // Universal Hex tools for the Calliope mini, built from calliope-ui components
  // (storybooks.calliope.cc): merge two Intel Hex files into a Universal Hex,
  // and split a Universal Hex into its Intel Hex files.
  import { AppHeader, Banner, Button, Card, LocaleSwitcher } from '@calliope-edu/ui';
  import DropZone from './DropZone.svelte';
  import { detectLanguage, LOCALES, storeLanguage, translate, type Key, type Params } from './i18n';
  import {
    detectChip,
    downloadTextFile,
    isUniversalHex,
    looksLikeIntelHex,
    mergeHex,
    splitHex,
    type HexPart,
  } from './hex';

  // ---- language -----------------------------------------------------------------

  let lang = $state(detectLanguage());
  const t = (key: Key, params?: Params) => translate(lang, key, params);
  $effect(() => {
    storeLanguage(lang);
    document.documentElement.lang = lang;
    document.title = t('appTitle');
  });
  const dropLabels = $derived({ dropHint: t('dropHint'), selectFile: t('selectFile'), replaceFile: t('replaceFile') });

  type Loaded = { name: string; text: string };
  /** Key and values, not finished text: a banner on screen follows a language switch. */
  type Message = { tone: 'success' | 'warning' | 'error'; key: Key; params: Params };
  const msg = (tone: Message['tone'], key: Key, params: Params): Message => ({ tone, key, params });

  const SLOTS = {
    v12: { board: 'Calliope mini 1/2', chip: 'nrf51' },
    v3: { board: 'Calliope mini 3', chip: 'nrf52' },
  } as const;

  async function readHex(file: File): Promise<Loaded | Message> {
    if (!file.name.toLowerCase().endsWith('.hex')) return msg('error', 'notHexFile', { name: file.name });
    const text = await file.text();
    if (!looksLikeIntelHex(text)) return msg('error', 'notIntelHex', { name: file.name });
    return { name: file.name, text };
  }

  // ---- merge ------------------------------------------------------------------

  let v12 = $state<Loaded | null>(null);
  let v3 = $state<Loaded | null>(null);
  let mergeMessage = $state<Message | null>(null);

  async function loadForMerge(file: File, slot: 'v12' | 'v3') {
    mergeMessage = null;
    const r = await readHex(file);
    if ('key' in r) {
      mergeMessage = r;
      return;
    }
    if (isUniversalHex(r.text)) {
      mergeMessage = msg('error', 'alreadyUniversal', { name: r.name });
      return;
    }
    // Check the file is built for this box's chip: nRF51 (mini 1/2) or nRF52833
    // (mini 3). Only a certain mismatch (a mini 3 program too big for a mini 1/2)
    // is refused; a likely one is a warning, the file is still taken.
    const want = SLOTS[slot];
    const other = SLOTS[slot === 'v12' ? 'v3' : 'v12'];
    const guess = detectChip(r.text);
    const params = { name: r.name, board: want.board, other: other.board };
    if (guess?.chip === other.chip && guess.certain) {
      mergeMessage = msg('error', 'wrongBoard', params);
      return;
    }
    if (guess?.chip === other.chip) mergeMessage = msg('warning', 'likelyWrongBoard', params);
    else if (!guess) mergeMessage = msg('warning', 'unknownChip', params);
    if (slot === 'v12') v12 = r;
    else v3 = r;
  }

  function merge() {
    if (!v12 || !v3) return;
    try {
      downloadTextFile('universal-hex.hex', mergeHex(v12.text, v3.text));
      mergeMessage = msg('success', 'merged', { name: 'universal-hex.hex' });
    } catch (e) {
      mergeMessage = msg('error', 'mergeFailed', { error: (e as Error).message });
    }
  }

  // ---- split ------------------------------------------------------------------

  let universal = $state<Loaded | null>(null);
  let parts = $state<HexPart[]>([]);
  let splitMessage = $state<Message | null>(null);

  async function loadForSplit(file: File) {
    splitMessage = null;
    parts = [];
    universal = null;
    const r = await readHex(file);
    if ('key' in r) {
      splitMessage = r;
      return;
    }
    if (!isUniversalHex(r.text)) {
      splitMessage = msg('error', 'notUniversal', { name: r.name });
      return;
    }
    try {
      parts = splitHex(r.text);
      universal = r;
    } catch (e) {
      splitMessage = msg('error', 'splitFailed', { name: r.name, error: (e as Error).message });
    }
  }

  function downloadAll() {
    parts.forEach((p) => downloadTextFile(p.fileName, p.hex));
  }
</script>

<svelte:document ondragover={(e) => e.preventDefault()} ondrop={(e) => e.preventDefault()} />

<AppHeader title={t('appTitle')} href={null}>
  {#snippet end()}
    <LocaleSwitcher locales={LOCALES} label={t('language')} bind:value={lang} />
  {/snippet}
</AppHeader>

<main class="page" data-surface="page">
  <header class="intro">
    <h1>{t('appTitle')}</h1>
    <p>{t('intro')}</p>
  </header>

  <Card title={t('mergeTitle')} level={2} description={t('mergeDescription')}>
    <div class="stack">
      <div class="merge-grid">
        <DropZone title="Calliope mini 1/2" fileName={v12?.name} labels={dropLabels} onfile={(f) => void loadForMerge(f, 'v12')} />
        <DropZone title="Calliope mini 3" fileName={v3?.name} labels={dropLabels} onfile={(f) => void loadForMerge(f, 'v3')} />
      </div>
      <div class="action">
        <Button variant="primary" icon="download" disabled={!v12 || !v3} onclick={merge}>{t('createUniversalHex')}</Button>
      </div>
      {#if mergeMessage}
        <Banner tone={mergeMessage.tone} onDismiss={() => (mergeMessage = null)} dismissLabel={t('close')}>
          {t(mergeMessage.key, mergeMessage.params)}
        </Banner>
      {/if}
    </div>
  </Card>

  <Card title={t('splitTitle')} level={2} description={t('splitDescription')}>
    <div class="stack">
      <div class="split-zone">
        <DropZone title="Universal Hex" fileName={universal?.name} labels={dropLabels} onfile={(f) => void loadForSplit(f)} />
      </div>
      {#if parts.length}
        <ul class="parts">
          {#each parts as part (part.boardId)}
            <li>
              <Button variant="secondary" size="s" icon="download" onclick={() => downloadTextFile(part.fileName, part.hex)}>
                {part.fileName}
              </Button>
            </li>
          {/each}
        </ul>
        {#if parts.length > 1}
          <div class="action">
            <Button variant="primary" icon="download" onclick={downloadAll}>{t('downloadAll')}</Button>
          </div>
        {/if}
      {/if}
      {#if splitMessage}
        <Banner tone={splitMessage.tone} onDismiss={() => (splitMessage = null)} dismissLabel={t('close')}>
          {t(splitMessage.key, splitMessage.params)}
        </Banner>
      {/if}
    </div>
  </Card>

  <footer class="help">
    <p>{t('footer')}</p>
  </footer>
</main>

<style>
  .page {
    box-sizing: border-box;
    max-width: 44rem;
    margin: 0 auto;
    padding: var(--cui-space-8) var(--cui-space-4) var(--cui-space-12);
    display: flex;
    flex-direction: column;
    gap: var(--cui-space-6);
  }

  .intro h1 {
    margin: 0 0 var(--cui-space-2);
    font-family: var(--cui-typography-h1-font-family);
    font-size: var(--cui-typography-h1-font-size);
    font-weight: var(--cui-typography-h1-font-weight);
    line-height: var(--cui-typography-h1-line-height);
  }

  .intro p {
    margin: 0;
    color: var(--cui-text-muted);
  }

  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--cui-space-4);
  }

  /* Two compact drop zones side by side; stacked on narrow screens. */
  .merge-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 16rem));
    justify-content: center;
    gap: var(--cui-space-4);
  }

  @media (max-width: 30rem) {
    .merge-grid {
      grid-template-columns: minmax(0, 16rem);
    }
  }

  .split-zone {
    display: grid;
    grid-template-columns: minmax(0, 16rem);
    justify-content: center;
  }

  .action {
    display: flex;
    justify-content: center;
  }

  /* One download button per part, in a row. */
  .parts {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--cui-space-3);
  }

  .help {
    font-size: var(--cui-font-size-sm);
    color: var(--cui-text-muted);
  }

  .help p {
    margin: 0;
  }
</style>
