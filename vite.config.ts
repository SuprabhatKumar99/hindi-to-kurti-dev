import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
export default defineConfig({base:"./",plugins:[react(),tailwind(),{name:"dev-csp",apply:"serve",transformIndexHtml(html){return html.replace(/<meta data-production-csp[^>]*>/u,"")}}],test:{environment:'jsdom',exclude:['**/node_modules/**','**/dist/**','**/e2e/**']}});
