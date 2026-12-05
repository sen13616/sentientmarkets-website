import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // The backend base URL has a localhost fallback that only lib/api.ts
    // applies. Reading the env var anywhere else yields `undefined/api/...`
    // in a checkout without .env.local.
    files: ['**/*.{js,jsx,mjs,ts,tsx}'],
    ignores: ['lib/api.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "MemberExpression[object.type='MemberExpression'][object.object.name='process'][object.property.name='env'][property.name='NEXT_PUBLIC_API_URL']",
          message:
            "Import API_URL from '@/lib/api' instead of reading process.env.NEXT_PUBLIC_API_URL directly.",
        },
      ],
    },
  },
  {
    // eslint-plugin-react-hooks 7 (pulled in by eslint-config-next 16) adds
    // React Compiler rules that did not exist under the Next 14 config.
    // Kept visible as warnings until the flagged components are refactored.
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/error-boundaries': 'warn',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);

export default eslintConfig;
