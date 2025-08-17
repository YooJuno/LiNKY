import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  base: '/customer/',
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  define: {
    global: 'globalThis',
  },
  server: {
    host: '0.0.0.0',  // 외부 접속 허용
    port: 5173,
    allowedHosts: ['.ngrok-free.app'],  // ✅ ngrok 주소 허용
    proxy: {
      '/api': {
        target: 'http://218.49.207.198', // 백엔드 서버 주소 (Admin과 유사)
        changeOrigin: true,
        secure: false,  // Admin과 동일
        ws: true,       // WebSocket 지원 (기존 기능 유지)
      },
      '/ws': {  // WebSocket 프록시 (기존 기능 유지)
        target: 'http://218.49.207.198',
        changeOrigin: true,
        ws: true, // WebSocket 지원
        rewrite: (path) => path,
      },
    },
  }
})
