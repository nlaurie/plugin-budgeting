import { defineConfigForLib } from '@assetview/eslint-config';

export default defineConfigForLib({}, [
  {
    name: 'project-overrides',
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
]);
