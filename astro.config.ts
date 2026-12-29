import { defineConfig, envField } from 'astro/config';

// Without all five there is no imprint, so the build stops.
const operator = envField.string({ context: 'server', access: 'public', min: 1 });

export default defineConfig({
  trailingSlash: 'always',
  // The default drops the space between a line's end and a link after it.
  compressHTML: true,
  // One file less to wait for before the first picture.
  build: { inlineStylesheets: 'always' },
  env: {
    schema: {
      OPERATOR_NAME: operator,
      OPERATOR_STREET: operator,
      OPERATOR_CITY: operator,
      OPERATOR_COUNTRY: operator,
      OPERATOR_EMAIL: operator,
    },
  },
});
