import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import zaloMiniApp from 'zmp-vite-plugin';

const api = process.env.VITE_PROXY_TARGET ?? 'http://localhost:3000';
// zmp-vite-plugin: xuất ra thư mục www (ES2015), tự sinh www/app-config.json (listCSS/listSyncJS/listAsyncJS) cho `zmp deploy`.
export default defineConfig({
  plugins: [react(), zaloMiniApp({
      // Cấu hình truyền thẳng vào plugin; KHÔNG để app-config.json ở thư mục gốc (zmp deploy đọc file đó trước và nó sẽ rỗng).
      // Plugin tự sinh www/app-config.json kèm listCSS/listSyncJS khi build.
      app: { title: 'Trường Lâm Số', headerTitle: 'Trường Lâm Số', headerColor: '#B3121B', textColor: 'white', statusBar: 'hidden', leftButton: 'back' },
    } as any)],
  server: { port: 5174, host: true, proxy: { '/api': api, '/uploads': api, '/assets': api } },
  build: { chunkSizeWarningLimit: 1200, sourcemap: false },
});
