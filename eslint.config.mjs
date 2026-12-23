import withNuxt from './.nuxt/eslint.config.mjs';

export default withNuxt({
  // Keep Vue's structural rules. Prettier owns whitespace and tag closing.
  rules: {
    'vue/html-self-closing': 'off',
    'vue/first-attribute-linebreak': 'off',
  },
});
