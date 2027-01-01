import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { earlySession } from './scripts/earlySession.ts';
import { editorFiles } from './scripts/editorFiles.ts';
import { editorStyles } from './scripts/editorStyles.ts';
import { homeAhead } from './scripts/homeAhead.ts';
import { javaLanguageServer } from './scripts/javaLanguageServer.ts';
import { readablePages } from './scripts/readablePages.ts';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      earlySession(env.VITE_API_BASE_URL || '/api'),
      editorFiles(),
      editorStyles(),
      homeAhead(),
      readablePages(),
      javaLanguageServer(env.JDTLS_HOME, env.JDTLS_JAVA_HOME || env.JAVA_HOME),
    ],
    resolve: {
      // Monaco carries its own copy of DOMPurify. The site ships the library instead, so that its
      // security fixes arrive without waiting for the next Monaco.
      alias: [
        { find: /^\.\/dompurify\/dompurify\.js$/, replacement: 'dompurify' },
      ],
    },
    build: {
      rolldownOptions: {
        output: {
          // Every page loads these three small files, so they travel with React: two requests fewer.
          codeSplitting: {
            groups: [
              {
                name: 'Icon',
                test: /node_modules[\\/]react[\\/]|src[\\/](shared[\\/](components[\\/]Icon\.tsx|onceNeeded\.ts)|app[\\/]dark\.ts)$/,
              },
            ],
          },
        },
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: env.API_PROXY_TARGET || 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./tests/setup.ts'],
      include: ['tests/**/*.test.{ts,tsx}'],
    },
  };
});
