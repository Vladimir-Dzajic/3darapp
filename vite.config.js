import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        preact: fileURLToPath(new URL('./preact.html', import.meta.url)),
      },
    },
  },
  plugins: [
    preact(),
    viteStaticCopy({
      targets: [
        {
          src: 'node_modules/@shoelace-style/shoelace/dist/assets/icons',
          dest: 'shoelace/assets',
        },
      ],
    }),
  ],
});
