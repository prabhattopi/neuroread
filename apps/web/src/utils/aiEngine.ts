import { analyzeReadability, chunkParagraphs } from '@neuroread/core';

export type SimplifyMode = 'plain' | 'bullets' | 'analogy' | 'term';

export interface SimplifyResult {
  output: string;
  source: 'gemini' | 'offline-fallback';
  model: string;
}

export function cleanClientOutput(raw: string): string {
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

export function runOfflineSimplifier(
  mode: SimplifyMode,
  text: string,
  term?: string,
): SimplifyResult {
  const report = analyzeReadability(text);

  if (mode === 'term' && term) {
    const match = report.jargonHits.find((h) => h.word.toLowerCase() === term.toLowerCase());
    return {
      output: match
        ? `${term}: ${match.plainMeaning}. Try re-reading the sentence replacing "${term}" with "${match.plainMeaning}".`
        : `"${term}" is a specialized academic word. Break it into smaller syllable chunks and look at the surrounding action verbs for context.`,
      source: 'offline-fallback',
      model: 'local-glossary-engine',
    };
  }

  let simplified = text;
  for (const hit of report.jargonHits) {
    if (hit.source === 'local-glossary') {
      const rx = new RegExp(`\\b${hit.word}\\b`, 'gi');
      simplified = simplified.replace(rx, `${hit.word} (${hit.plainMeaning})`);
    }
  }

  const chunks = chunkParagraphs(simplified, 1);

  if (mode === 'bullets') {
    const top = chunks.slice(0, 3).map((c) => `• ${c}`);
    return {
      output: top.join('\n\n') || '• No text available to summarize.',
      source: 'offline-fallback',
      model: 'local-chunker-v1',
    };
  }

  if (mode === 'analogy') {
    const lead = chunks[0] ?? text.slice(0, 180);
    return {
      output: `Think of this like organizing a cluttered backpack into labeled pockets:\n\n${lead}`,
      source: 'offline-fallback',
      model: 'local-analogy-fallback',
    };
  }

  return {
    output: chunks.join('\n\n'),
    source: 'offline-fallback',
    model: 'local-glossary-simplifier',
  };
}

export async function simplifyWithHybridAI(params: {
  mode: SimplifyMode;
  text: string;
  term?: string;
  customApiKey?: string;
  signal?: AbortSignal;
}): Promise<SimplifyResult> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15_000);

  if (params.signal) {
    if (params.signal.aborted) {
      controller.abort();
    } else {
      params.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }

  try {
    const res = await fetch('/api/simplify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode: params.mode,
        text: params.text,
        term: params.term,
        customApiKey: params.customApiKey,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as { output?: string; model?: string };
      if (data.output) {
        return {
          output: cleanClientOutput(data.output),
          source: 'gemini',
          model: data.model ?? 'gemini-3.5-flash-lite',
        };
      }
    }
  } catch (err) {
    if (params.signal?.aborted) {
      throw err;
    }
  } finally {
    window.clearTimeout(timeoutId);
  }

  return runOfflineSimplifier(params.mode, params.text, params.term);
}
