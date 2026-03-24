import { defineConfigForUx } from '@assetview/eslint-config';

export default defineConfigForUx({}, [
  {
    name: 'project-overrides-ts',
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': [
        'warn',
        {
          allowExpressions: true, // Allows arrow functions without return types
          allowTypedFunctionExpressions: true, // Allows `const fn: () => number = () => 5;`
          allowHigherOrderFunctions: true,
        },
      ],
    },
  },
  {
    name: 'project-overrides-vue',
    files: ['src/**/*.{vue}'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },
  {
    name: 'global-overrides',
    rules: {
      // Add project-specific overrides here
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-unused-expressions': [
        'error',
        {
          allowShortCircuit: true,
          allowTernary: true,
        },
      ],
      'vue/multi-word-component-names': 'off',
    },
  },
]);
