<script lang="ts">
  // A compact drop zone for one .hex file: drop it, or pick it with the button.
  import { Button, Icon } from '@calliope-edu/ui';

  let {
    title,
    fileName = null,
    labels,
    onfile,
  }: {
    /** What belongs here, e.g. "Calliope mini 1/2". */
    title: string;
    /** Name of the loaded file, if any. */
    fileName?: string | null;
    /** Texts in the page language. */
    labels: { dropHint: string; selectFile: string; replaceFile: string };
    onfile: (file: File) => void;
  } = $props();

  let dragOver = $state(false);
  let input: HTMLInputElement | undefined = $state();

  function drop(e: DragEvent) {
    e.preventDefault();
    dragOver = false;
    const f = e.dataTransfer?.files?.[0];
    if (f) onfile(f);
  }
</script>

<div
  class="drop-zone"
  class:drag-over={dragOver}
  class:loaded={!!fileName}
  role="region"
  aria-label={title}
  ondragenter={(e) => {
    e.preventDefault();
    dragOver = true;
  }}
  ondragover={(e) => {
    e.preventDefault();
    dragOver = true;
  }}
  ondragleave={() => (dragOver = false)}
  ondrop={drop}
>
  <p class="title">{title}</p>
  {#if fileName}
    <p class="file"><Icon name="check" size="s" /> {fileName}</p>
  {:else}
    <p class="hint">{labels.dropHint}</p>
  {/if}
  <Button variant="secondary" size="s" icon="upload" onclick={() => input?.click()}>
    {fileName ? labels.replaceFile : labels.selectFile}
  </Button>
  <input
    bind:this={input}
    type="file"
    accept=".hex"
    hidden
    onchange={(e) => {
      const el = e.currentTarget as HTMLInputElement;
      const f = el.files?.[0];
      if (f) onfile(f);
      el.value = '';
    }}
  />
</div>

<style>
  .drop-zone {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--cui-space-2);
    min-height: 9rem;
    padding: var(--cui-space-4) var(--cui-space-3);
    border: var(--cui-border-width-control) dashed var(--cui-border-control);
    border-radius: var(--cui-radius-md);
    background: var(--cui-surface-subtle);
    text-align: center;
    transition: border-color var(--cui-duration-fast) var(--cui-easing-standard);
  }

  .drop-zone.drag-over {
    border-color: var(--cui-focus-ring);
  }

  .drop-zone.loaded {
    border-style: solid;
  }

  p {
    margin: 0;
  }

  .title {
    font-weight: 600;
  }

  .hint {
    font-size: var(--cui-font-size-sm);
    color: var(--cui-text-muted);
  }

  .file {
    display: inline-flex;
    align-items: center;
    gap: var(--cui-space-1);
    font-family: var(--cui-font-family-mono);
    font-size: var(--cui-font-size-sm);
    overflow-wrap: anywhere;
  }
</style>
