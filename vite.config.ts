/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'

/* GitHub Pages 주소: https://<아이디>.github.io/dundeuni-gamebang/ → build 할 때 base 를 저장소 이름에 맞춤 */
const REPO = 'dundeuni-gamebang'
/* 17차: 버전 이름표 = 커밋 앞 8자 + 만든 시각. 앱이 version.json(저장하지 않음)과 비교해 새 버전을 앎 */
const BUILD = (() => {
  let sha = process.env.GITHUB_SHA ?? ''
  if (!sha) try { sha = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString() } catch { sha = 'local' }
  const at = new Date().toISOString()
  return { id: process.env.BUILD_ID ?? sha.trim().slice(0, 8) + '-' + at.slice(5, 16).replace(/\D/g, ''), at }
})()


export default defineConfig(({ command, isPreview, mode }) => ({
  base: command === 'build' || isPreview ? `/${REPO}/` : '/',
  server: { host: true },
  /* 오래된 태블릿 브라우저(크롬 80·사파리 13.1 무렵)에서도 돌도록 최신 문법을 낮춰서 빌드 */
  build: {
    /* 16차: check:monster 는 점검 화면이 든 빌드를 따로 만듦 (public 은 복사하지 않고 그대로 씀) */
    ...(mode === 'update' ? { outDir: process.env.OUT_DIR, copyPublicDir: false, emptyOutDir: false } : {}), // check:update — 시험용 버전 두 개
    ...(mode === 'check' ? { outDir: 'node_modules/.cache/check-dist', copyPublicDir: false } : {}),
    target: ['es2019', 'chrome79', 'safari13', 'edge79', 'firefox78'],
    /* 18차: 형제별 방 — 입구 3개 (방 고르기 · 형 방 · 동생 방), 화면 코드는 같이 씀 */
    rollupOptions: { input: { main: 'index.html', hyeong: 'hyeong/index.html', dong: 'dong/index.html', art: 'art-preview.html' } },
  },
  define: {
    __BUILD_ID__: JSON.stringify(BUILD.id),
    __BUILD_AT__: JSON.stringify(BUILD.at),
  },
  plugins: [
    react(),
    { name: 'dd-version', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(BUILD) }) } },
    /* PWA: 홈 화면에 추가 → 주소창 없이 전체 화면, 비행기 모드에서도 6개 게임 모두 실행 */
    VitePWA({
      disable: mode === 'check',
      registerType: 'prompt', // 새 버전은 게임방 메인에서만 적용 (kids-mode/UpdateWatcher.tsx)
      injectRegister: false,
      /* 18차: 매니페스트는 방마다 따로 (public/manifest*.webmanifest — 입구 HTML 이 링크함, 아이콘 BG 는 방 고르기용) */
      manifest: false,
      workbox: {
        /* 모든 게임의 그림·글꼴·코드를 미리 저장 (precache) */
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,json,txt,mp3,webmanifest}'], // 12차: 영어 마을 녹음 파일(public/audio/en)도
        /* 2026-12-08: 고급 목소리 파일(약 3천 개)은 설치 때 다 받지 않고, 처음 들을 때 받아 저장 (부모 설정에서 한꺼번에 받기도) */
        /* 19차: 매직미러 얼굴 인식 엔진·모델(약 17MB)도 설치 때 받지 않고, 매직미러를 처음 열 때 받아 저장 (그 뒤엔 비행기 모드에서도) */
        importScripts: ['sw-nav.js'], // 17차: 입구 화면은 인터넷에서 먼저 (public/sw-nav.js)
        globIgnores: ['version.json', 'sw-nav.js', 'audio/tts/*.mp3', 'audio/tts/manifest.json', 'mediapipe/**', 'models/**', 'art/clay/motion/**', 'art/clay/monster-parts/**'], // 15차: 동작 그림은 그 캐릭터가 처음 나올 때 받아 저장
        runtimeCaching: [
          { urlPattern: /\/audio\/tts\/[0-9a-f]+\.mp3$/, handler: 'CacheFirst', options: { cacheName: 'dd-tts', cacheableResponse: { statuses: [200] } } },
          { urlPattern: /\/(mediapipe|models)\/[^/]+\.(js|wasm|task)$/, handler: 'CacheFirst', options: { cacheName: 'dd-mirror', cacheableResponse: { statuses: [200] } } },
          { urlPattern: /\/art\/clay\/motion\/.+\.webp$/, handler: 'CacheFirst', options: { cacheName: 'dd-motion', cacheableResponse: { statuses: [200] } } },
          /* 16차: 괴물 부품 그림 356개 (약 1.9MB) — 괴물 연구소에서 쓰는 것만 그때그때 */
          { urlPattern: /\/art\/clay\/monster-parts\/.+\.webp$/, handler: 'CacheFirst', options: { cacheName: 'dd-monster', cacheableResponse: { statuses: [200] } } },
        ],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        /* 18차: 입구가 3개라 하나로 돌려보내지 않음 — /hyeong/ 은 precache 의 hyeong/index.html 로 */
        navigateFallback: null,
        cleanupOutdatedCaches: true,
        /* 14차: 새 버전은 받자마자 바로 자리 잡기 — 아주 예전 버전(방 나누기 전)이 브라우저에 계속 남던 문제. 화면 새로고침은 UpdateWatcher 가 안전한 때에 */
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'], setupFiles: ['src/test-setup.ts'] },
}))
