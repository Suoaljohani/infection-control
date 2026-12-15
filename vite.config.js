import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { cpSync, mkdirSync } from 'node:fs';

// PDF.js stays out of the single file: it is copied next to index.html and loaded
// only when a PDF is shown on a phone (dist/pdfjs/, built by Vercel, not committed).
const pdfjs = () => ({
  name: 'copy-pdfjs',
  apply: 'build',
  writeBundle({ dir }) {
    const src = 'node_modules/pdfjs-dist/'; const out = `${dir}/pdfjs/`;
    mkdirSync(out, { recursive: true });
    for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) cpSync(`${src}legacy/build/${f}`, out + f);
    for (const d of ['cmaps', 'standard_fonts']) cpSync(src + d, out + d, { recursive: true });
  },
});

// Builds ONE self-contained index.html (fonts, logo and libraries inlined)
// so it can be opened offline, put on the intranet, or hosted anywhere.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile(), pdfjs()],
  build: { assetsInlineLimit: 100000000, chunkSizeWarningLimit: 5000, cssCodeSplit: false },
});
