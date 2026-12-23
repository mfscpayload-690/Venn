import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['server/**/*.ts', 'shared/**/*.ts'],
      reporter: ['text', 'html', 'json-summary'],
      thresholds: { lines: 55, statements: 54, functions: 54, branches: 51 },
    },
  },
});
