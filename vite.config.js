import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Separa las librerías grandes en archivos propios para que la página cargue más rápido.
function separarLibrerias(id) {
  if (!id.includes('node_modules')) return undefined;
  if (id.includes('recharts') || id.includes('d3-')) return 'graficos';
  if (id.includes('firebase') || id.includes('@grpc')) return 'firebase';
  if (id.includes('react')) return 'react';
  return undefined;
}

export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 700, rollupOptions: { output: { manualChunks: separarLibrerias } } },
});
