import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { generateWithGemini, type SimplifyMode } from './api/simplify.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));

function localSimplifyApiPlugin(): Plugin {
  return {
    name: 'neuroread-local-simplify-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, resolve(__dirname, '../..'), '');
      server.middlewares.use('/api/simplify', async (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }

        let raw = '';
        req.on('data', (chunk) => {
          raw += chunk;
        });
        req.on('end', async () => {
          res.setHeader('Content-Type', 'application/json');
          try {
            const parsed = JSON.parse(raw || '{}') as {
              text?: string;
              mode?: SimplifyMode;
              term?: string;
              customApiKey?: string;
            };
            const apiKey = parsed.customApiKey?.trim() || env.GEMINI_API_KEY?.trim();
            if (!apiKey || apiKey === 'your_free_gemini_api_key_here') {
              res.statusCode = 503;
              res.end(
                JSON.stringify({
                  error: 'GEMINI_API_KEY not found in .env',
                  fallbackRequired: true,
                }),
              );
              return;
            }
            const result = await generateWithGemini(
              apiKey,
              parsed.mode ?? 'plain',
              parsed.text ?? '',
              parsed.term,
            );
            res.statusCode = 200;
            res.end(JSON.stringify(result));
          } catch (err) {
            res.statusCode = 502;
            res.end(
              JSON.stringify({
                error: err instanceof Error ? err.message : 'Local Gemini proxy error',
                fallbackRequired: true,
              }),
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localSimplifyApiPlugin()],
});
