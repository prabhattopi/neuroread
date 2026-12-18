import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'NeuroRead — Adaptive Cognitive & Dyslexia Lens',
    description:
      'Transform any webpage with Bionic anchors, Focus Ruler, Irlen tints, AI Simplifier, TTS, and On-Device Cognitive Tracker.',
    version: '0.2.0',
    permissions: ['activeTab', 'storage', 'sidePanel'],
    action: {
      default_title: 'Open NeuroRead Side Panel',
    },
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'",
    },
  },
});
