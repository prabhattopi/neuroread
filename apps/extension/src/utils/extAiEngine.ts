import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { analyzeReadability, chunkParagraphs } from '@neuroread/core';

export type SimplifyMode = 'plain' | 'bullets' | 'analogy' | 'term';

export interface ExtSimplifyResult {
  output: string;
  source: 'gemini' | 'offline-fallback';
  model: string;
}

const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
] as const;

export function cleanPlainText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$|[.,!?;:])/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildPrompt(mode: SimplifyMode, text: string, term?: string): string {
  const safeText = text.slice(0, 3000);
  const rule =
    'CRITICAL FORMATTING RULE: Output plain text ONLY. Never use *, **, #, _, or backticks.';

  if (mode === 'term' && term) {
    return `Explain the term "${term}" in 2 clear sentences (Grade 7 level) plus 1 short example starting with "Example:". ${rule} Context: """${safeText.slice(0, 800)}"""`;
  }
  if (mode === 'bullets') {
    return `Summarize this webpage excerpt into 3 crisp takeaways. Start each line with "• " followed by a short 2-word topic label, a colon, and 1 plain sentence (max 18 words). ${rule}\n\nExcerpt: """${safeText}"""`;
  }
  if (mode === 'analogy') {
    return `Explain the core idea of this webpage excerpt using one relatable everyday analogy in 3 short sentences. ${rule}\n\nExcerpt: """${safeText}"""`;
  }
  return `Rewrite this webpage excerpt at a clear Grade 6-7 reading level using short sentences and everyday words while keeping facts accurate. ${rule}\n\nExcerpt: """${safeText}"""`;
}

function runOfflineFallback(mode: SimplifyMode, text: string, term?: string): ExtSimplifyResult {
  const report = analyzeReadability(text);
  if (mode === 'term' && term) {
    const match = report.jargonHits.find((h) => h.word.toLowerCase() === term.toLowerCase());
    return {
      output: match
        ? `${term}: ${match.plainMeaning}.`
        : `"${term}" is a specialized term. Break it into smaller parts and check surrounding verbs.`,
      source: 'offline-fallback',
      model: 'local-glossary',
    };
  }

  let simplified = text;
  for (const hit of report.jargonHits) {
    if (hit.source === 'local-glossary') {
      simplified = simplified.replace(
        new RegExp(`\\b${hit.word}\\b`, 'gi'),
        `${hit.word} (${hit.plainMeaning})`,
      );
    }
  }
  const chunks = chunkParagraphs(simplified, 1);

  if (mode === 'bullets') {
    return {
      output: chunks.slice(0, 3).map((c) => `• ${c}`).join('\n\n') || '• Scan a page first.',
      source: 'offline-fallback',
      model: 'local-chunker',
    };
  }
  if (mode === 'analogy') {
    return {
      output: `Think of this concept step by step like labeled folders:\n\n${chunks[0] ?? text.slice(0, 180)}`,
      source: 'offline-fallback',
      model: 'local-fallback',
    };
  }
  return {
    output: chunks.slice(0, 4).join('\n\n'),
    source: 'offline-fallback',
    model: 'local-simplifier',
  };
}

export async function simplifyPageWithAI(params: {
  mode: SimplifyMode;
  text: string;
  term?: string;
  apiKey?: string;
  studioEndpoint?: string;
  signal?: AbortSignal;
}): Promise<ExtSimplifyResult> {
  const trimmedKey = params.apiKey?.trim();

  // 1. Direct Gemini SDK call if user saved a key in extension storage
  if (trimmedKey) {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    const prompt = buildPrompt(params.mode, params.text, params.term);
    for (const model of MODEL_CANDIDATES) {
      if (params.signal?.aborted) break;
      try {
        const res = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            maxOutputTokens: 320,
            temperature: 0.4,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          },
        });
        const txt = res.text?.trim();
        if (txt) {
          return { output: cleanPlainText(txt), source: 'gemini', model };
        }
      } catch {
        // try next model
      }
    }
  }

  // 2. Try NeuroRead Studio serverless endpoint (local dev or deployed Vercel URL)
  const endpoint = params.studioEndpoint?.trim() || 'http://localhost:5173/api/simplify';
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 14_000);
    params.signal?.addEventListener('abort', () => controller.abort(), { once: true });

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode: params.mode,
        text: params.text,
        term: params.term,
      }),
    });
    window.clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as { output?: string; model?: string };
      if (data.output) {
        return {
          output: cleanPlainText(data.output),
          source: 'gemini',
          model: data.model ?? 'gemini-3.5-flash-lite',
        };
      }
    }
  } catch (err) {
    if (params.signal?.aborted) throw err;
  }

  // 3. Deterministic offline fallback
  return runOfflineFallback(params.mode, params.text, params.term);
}
