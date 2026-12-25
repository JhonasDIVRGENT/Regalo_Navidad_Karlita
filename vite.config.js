import { defineConfig } from 'vite';
import { editorLocal } from './herramientas/editor-local.js';

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/FotosKarla/**', '**/output/**'] },
  },
  plugins: [editorLocal()],
});
