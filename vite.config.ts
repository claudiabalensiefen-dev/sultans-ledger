import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

function resolveBuildSha(): string {
  const envSha = process.env.GITHUB_SHA?.trim();
  if (envSha) {
    return envSha;
  }
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim() || 'local-dev';
  } catch {
    return 'local-dev';
  }
}

function resolveBuildNumber(): number {
  const raw = process.env.GITHUB_RUN_NUMBER || process.env.ANDROID_VERSION_CODE || '0';
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

const buildSha = resolveBuildSha();
const buildNumber = resolveBuildNumber();

export default defineConfig({
  base: './',
  define: {
    __APP_BUILD_SHA__: JSON.stringify(buildSha),
    __APP_BUILD_NUMBER__: JSON.stringify(buildNumber),
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
  },
  server: {
    host: true,
    port: 5173,
  },
});
