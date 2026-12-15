import { fileURLToPath } from 'node:url';
import { defineConfig, Plugin } from 'vite';
import pkg from './package.json';
/** Drapeaux de compilation de Phaser (ce que faisait son propre webpack) : on retire le débogage et le son de Phaser. */
const phaserFlags = (): Plugin => ({
  name: 'phaser-flags', enforce: 'pre',
  transform(code, id) {
    if (!id.includes('phaser/src')) return null;
    return code.replace(/typeof (CANVAS_RENDERER|WEBGL_RENDERER)\b/g, 'true')
      .replace(/typeof (WEBGL_DEBUG|EXPERIMENTAL|PLUGIN_3D|PLUGIN_CAMERA3D|PLUGIN_FBINSTANT|FEATURE_SOUND)\b/g, 'false');
  },
});
export default defineConfig({
  plugins: [phaserFlags()],
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version), global: 'globalThis' },
  // Phaser allégé (voir src/vendor/phaser-lite.js) ; les types restent ceux du paquet complet
  resolve: { alias: [{ find: /^phaser$/, replacement: fileURLToPath(new URL('./src/vendor/phaser-lite.js', import.meta.url)) }] },
  build: {
    target: 'es2022', chunkSizeWarningLimit: 2000,
    commonjsOptions: { include: [/node_modules/, /src\/vendor/] },
    // Phaser à part : il ne change pas d'une version du jeu à l'autre, le téléphone le garde en cache
    rollupOptions: { output: { manualChunks: id => id.includes('node_modules/phaser') || id.includes('vendor/phaser') ? 'phaser' : undefined } },
  },
});
