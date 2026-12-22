import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
export default [{ignores:['dist','node_modules']}, ...tseslint.configs.recommended, {files:['**/*.{ts,tsx}'],plugins:{'react-hooks':hooks},rules:hooks.configs.recommended.rules}];
