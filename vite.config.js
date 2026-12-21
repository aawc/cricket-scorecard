import { defineConfig } from 'vite';
import {
  resolveReleaseMetadata,
  injectVersionTsSource,
  injectIndexHtmlVersion
} from './scripts/release-metadata.js';

function releaseMetadataPlugin() {
  let meta = null;
  const ensureMeta = () => {
    if (!meta) {
      meta = resolveReleaseMetadata({ repoDir: process.cwd() });
    }
    return meta;
  };

  return {
    name: 'cricket-release-metadata',
    enforce: 'pre',
    buildStart() {
      meta = resolveReleaseMetadata({ repoDir: process.cwd() });
    },
    transform(code, id) {
      const cleanId = id.split('?')[0].replace(/\\/g, '/');
      if (cleanId.endsWith('/src/version.ts')) {
        return {
          code: injectVersionTsSource(code, ensureMeta()),
          map: null
        };
      }
      return null;
    },
    transformIndexHtml(html) {
      return injectIndexHtmlVersion(html, ensureMeta().appVersion);
    }
  };
}

export default defineConfig({
  base: './', // relative paths for GitHub Pages
  plugins: [releaseMetadataPlugin()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: 'index.html'
    }
  }
});
