import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'

export default [
  { ignores: ['dist/**'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Компоненты с большой буквы используются в JSX – ESLint без плагина React их не видит
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z]' }],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  // Настройки Vite выполняются в Node.js
  { files: ['vite.config.js'], languageOptions: { globals: globals.node } },
]
