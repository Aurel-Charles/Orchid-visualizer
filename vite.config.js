// Vite: the tool that runs the page while you work (npm run dev) and builds it (npm run build).
// The build is ONE html file (vite-plugin-singlefile): everything inside, so it opens with a double-click,
// like the old orchid-pixel-screen.html. base './' keeps paths relative.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: { outDir: 'dist' },
});
