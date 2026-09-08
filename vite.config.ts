import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // 백엔드는 브라우저 출처의 CORS 를 허용하지 않는다(specs/023 research R-11).
  // 개발 서버는 /api 를 백엔드로 프록시해 동일 출처 경로를 만든다.
  // VITE_DEV_PROXY_TARGET 은 개발 전용 값이며 비밀값이 아니다(.env.example).
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_DEV_PROXY_TARGET

  return {
    plugins: [react(), tailwindcss()],
    server: proxyTarget
      ? {
          proxy: {
            '/api': { target: proxyTarget, changeOrigin: true },
          },
        }
      : undefined,
  }
})
