<script lang="ts">
  // Universal Hex tools for the Calliope mini, built from calliope-ui components
  // (storybooks.calliope.cc): merge two Intel Hex files into a Universal Hex,
  // and split a Universal Hex into its Intel Hex files.
  import { AppHeader, Banner, Button, Card } from '@calliope-edu/ui';
  import DropZone from './DropZone.svelte';
  import {
    detectChip,
    downloadTextFile,
    isUniversalHex,
    looksLikeIntelHex,
    mergeHex,
    splitHex,
    type HexPart,
  } from './hex';

  type Loaded = { name: string; text: string };
  type Message = { tone: 'success' | 'warning' | 'error'; text: string };

  const SLOTS = {
    v12: { board: 'Calliope mini 1/2', chip: 'nrf51' },
    v3: { board: 'Calliope mini 3', chip: 'nrf52' },
  } as const;

  async function readHex(file: File): Promise<Loaded | string> {
    if (!file.name.toLowerCase().endsWith('.hex')) return `"${file.name}" is not a .hex file.`;
    const text = await file.text();
    if (!looksLikeIntelHex(text)) return `"${file.name}" is not an Intel Hex file.`;
    return { name: file.name, text };
  }

  // ---- merge ------------------------------------------------------------------

  let v12 = $state<Loaded | null>(null);
  let v3 = $state<Loaded | null>(null);
  let mergeMessage = $state<Message | null>(null);

  async function loadForMerge(file: File, slot: 'v12' | 'v3') {
    mergeMessage = null;
    const r = await readHex(file);
    if (typeof r === 'string') {
      mergeMessage = { tone: 'error', text: r };
      return;
    }
    if (isUniversalHex(r.text)) {
      mergeMessage = {
        tone: 'error',
        text: `"${r.name}" is already a Universal Hex. Split it below to get its Intel Hex files.`,
      };
      return;
    }
    // Check the file is built for this box's chip: nRF51 (mini 1/2) or nRF52833
    // (mini 3). Only a certain mismatch (a mini 3 program too big for a mini 1/2)
    // is refused; a likely one is a warning, the file is still taken.
    const want = SLOTS[slot];
    const other = SLOTS[slot === 'v12' ? 'v3' : 'v12'];
    const guess = detectChip(r.text);
    if (guess?.chip === other.chip && guess.certain) {
      mergeMessage = {
        tone: 'error',
        text: `"${r.name}" is built for the ${other.board}, not the ${want.board}.`,
      };
      return;
    }
    if (guess?.chip === other.chip) {
      mergeMessage = {
        tone: 'warning',
        text: `"${r.name}" looks like a ${other.board} program. Make sure it is a ${want.board} program.`,
      };
    } else if (!guess) {
      mergeMessage = {
        tone: 'warning',
        text: `Could not tell which chip "${r.name}" is built for. Make sure it is a ${want.board} program.`,
      };
    }
    if (slot === 'v12') v12 = r;
    else v3 = r;
  }

  function merge() {
    if (!v12 || !v3) return;
    try {
      downloadTextFile('universal-hex.hex', mergeHex(v12.text, v3.text));
      mergeMessage = { tone: 'success', text: 'Universal Hex created: universal-hex.hex' };
    } catch (e) {
      mergeMessage = { tone: 'error', text: `Could not create the Universal Hex: ${(e as Error).message}` };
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
    if (typeof r === 'string') {
      splitMessage = { tone: 'error', text: r };
      return;
    }
    if (!isUniversalHex(r.text)) {
      splitMessage = { tone: 'error', text: `"${r.name}" is a plain Intel Hex, not a Universal Hex.` };
      return;
    }
    try {
      parts = splitHex(r.text);
      universal = r;
    } catch (e) {
      splitMessage = { tone: 'error', text: `Could not split "${r.name}": ${(e as Error).message}` };
    }
  }

  function downloadAll() {
    parts.forEach((p) => downloadTextFile(p.fileName, p.hex));
  }
</script>

<svelte:document ondragover={(e) => e.preventDefault()} ondrop={(e) => e.preventDefault()} />

<AppHeader title="Universal Hex Tools" href={null} />

<main class="page" data-surface="page">
  <header class="intro">
    <h1>Universal Hex Tools</h1>
    <p>
      A Universal Hex holds the programs for every Calliope mini version in one file. Merge two Intel
      Hex files into one, or split a Universal Hex into its parts.
    </p>
  </header>

  <Card title="Merge" level={2} description="One Intel Hex for the Calliope mini 1/2, one for the Calliope mini 3.">
    <div class="stack">
      <div class="merge-grid">
        <DropZone title="Calliope mini 1/2" fileName={v12?.name} onfile={(f) => void loadForMerge(f, 'v12')} />
        <DropZone title="Calliope mini 3" fileName={v3?.name} onfile={(f) => void loadForMerge(f, 'v3')} />
      </div>
      <div class="action">
        <Button variant="primary" icon="download" disabled={!v12 || !v3} onclick={merge}>Create Universal Hex</Button>
      </div>
      {#if mergeMessage}
        <Banner tone={mergeMessage.tone} onDismiss={() => (mergeMessage = null)} dismissLabel="Close">
          {mergeMessage.text}
        </Banner>
      {/if}
    </div>
  </Card>

  <Card title="Split" level={2} description="Get the Intel Hex files inside a Universal Hex.">
    <div class="stack">
      <div class="split-zone">
        <DropZone title="Universal Hex" fileName={universal?.name} onfile={(f) => void loadForSplit(f)} />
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
            <Button variant="primary" icon="download" onclick={downloadAll}>Download all</Button>
          </div>
        {/if}
      {/if}
      {#if splitMessage}
        <Banner tone={splitMessage.tone} onDismiss={() => (splitMessage = null)} dismissLabel="Close">
          {splitMessage.text}
        </Banner>
      {/if}
    </div>
  </Card>

  <footer class="help">
    <p>
      Files are processed in the browser and are not uploaded. MakeCode project data after the end of a
      hex file is removed when merging.
    </p>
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
