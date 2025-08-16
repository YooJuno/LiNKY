import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // 환경변수 로드
  const env = loadEnv(mode, process.cwd(), '')
  
  // 환경에 따른 백엔드 서버 설정
  const isLocalDev = mode === 'development'
  const backendTarget = isLocalDev 
    ? 'http://localhost:8080'  // 로컬 개발 환경
    : 'http://218.49.207.198'  // 배포 환경
  
  console.log(`🚀 Vite 설정 - 모드: ${mode}, 백엔드: ${backendTarget}`)
  
  return {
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
          target: backendTarget,
          changeOrigin: true,
          rewrite: (path) => path,
        },
        '/ws': {
          target: backendTarget,
          changeOrigin: true,
          ws: true, // WebSocket 지원
          rewrite: (path) => path,
        },
      },
    }
  }
})
