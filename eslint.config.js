import { defineConfigForLib } from '@assetview/eslint-config';

export default defineConfigForLib({}, [
  {
    name: 'project-overrides',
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
]);
