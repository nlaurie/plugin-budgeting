import { defineConfigForUx } from '@assetview/eslint-config';

export default defineConfigForUx({}, [
  {
    name: 'project-overrides-ts',
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': [
        'warn',
        {
          allowExpressions: true,
          allowTypedFunctionExpressions: true,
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
]);
