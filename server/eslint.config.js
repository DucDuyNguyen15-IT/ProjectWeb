import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['uploads/'] },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { globals: globals.node },
    rules: {
      // const { a, ...rest } = x drops a on purpose; every other unused name is an error.
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
];
