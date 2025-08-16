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
  build: {
    // 청크 분할 비활성화 (정적 import 사용)
    rollupOptions: {
      output: {
        // 단일 파일로 번들링
        manualChunks: undefined,
        // 청크 파일명 형식
        chunkFileNames: 'assets/[name].js',
        entryFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]'
      }
    },
    // 청크 크기 경고 임계값
    chunkSizeWarningLimit: 2000,
    // 소스맵 생성 (프로덕션에서는 false로 설정)
    sourcemap: false,
    // 빌드 최적화
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true
      }
    }
  },
  server: {
    host: '0.0.0.0',  // 외부 접속 허용
    port: 5173,
    allowedHosts: ['.ngrok-free.app'],  // ✅ ngrok 주소 허용
    proxy: {
      '/api': {
        target: 'http://218.49.207.198', // 백엔드 서버 IP
        changeOrigin: true,
        rewrite: (path) => path,
      },
      '/ws': {
        target: 'http://218.49.207.198', // WebSocket 프록시
        changeOrigin: true,
        ws: true, // WebSocket 지원
        rewrite: (path) => path,
      },
    },
  }
})
