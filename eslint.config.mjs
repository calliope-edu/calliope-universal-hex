import microbit from '@microbit/eslint-config';

export default [
  {
    ignores: [
      // Typedoc output.
      'docs',
      // Not part of any tsconfig project.
      'vitest.config.mts',
      // The Calliope web tool: checked by its own svelte-check (webtool/).
      'webtool',
    ],
  },
  ...microbit,
];
