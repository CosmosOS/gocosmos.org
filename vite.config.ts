import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { blogPlugin } from './scripts/blog.mjs';

// Build into html/ — docker-compose mounts ./html as the Apache docroot.
export default defineConfig({
  plugins: [react(), blogPlugin()],
  build: {
    outDir: 'html',
  },
});
