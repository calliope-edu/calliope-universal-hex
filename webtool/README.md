# Universal Hex Tools (web tool)

Merge a Calliope mini 1/2 (nRF51) and a Calliope mini 3 (nRF52833) Intel Hex
into one Universal Hex, or split a Universal Hex into its Intel Hex files. Built
from [calliope-ui](https://github.com/calliope-edu/calliope-ui) components (the
library shown on storybooks.calliope.cc), on top of this repository's library
code in `../src`.

- **Merge**: each box checks that its file is built for the right chip (see
  `detectChip` in `src/hex.ts`). A file using flash above 256 KB can only be
  for a mini 3 and is refused in the mini 1/2 box. Other mismatches rest on
  the stack-pointer convention and only give a warning, as does a file whose
  chip can't be told; the file is still taken. MakeCode project data after the
  end of a hex is removed. The board IDs written are 0x9900 (nRF51) and 0x9903
  (nRF52833).
- **Split**: lists the parts of a Universal Hex with a download button each
  (`CalliopeMiniV1_2.hex`, `CalliopeMiniV3.hex`); 0x9900/0x9901 count as
  mini 1/2, 0x9903–0x9906 as mini 3.

Files are processed in the browser only. German and English, switched in the
header as in the Calliope WebUSB Flasher (texts in `src/i18n.ts`).

## Development

```bash
corepack pnpm install
corepack pnpm dev      # http://localhost:5173
corepack pnpm build    # svelte-check + vite build → dist/
corepack pnpm preview
```

`src/hex.test.ts` runs with the library's tests (`npm test` in the repository
root).

## Deployment

`.github/workflows/deploy-webtool.yml` builds this folder and publishes only
`dist/` to GitHub Pages. It runs only when started by hand (Actions →
deploy-webtool → Run workflow) and needs Settings → Pages → Source set to
**GitHub Actions**.
