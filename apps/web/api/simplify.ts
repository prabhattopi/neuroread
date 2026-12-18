import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export type SimplifyMode = 'plain' | 'bullets' | 'analogy' | 'term';

interface SimplifyRequestBody {
  text?: string;
  mode?: SimplifyMode;
  term?: string;
  customApiKey?: string;
}

// Fastest low-latency, high-RPM free-tier models first
const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
] as const;

export function cleanPlainTextOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s+/gm, '') // strip markdown headings
    .replace(/^\s*[-*]\s+/gm, '• ') // convert * or - bullets to clean •
    .replace(/\*\*(.*?)\*\*/g, '$1') // strip **bold**
    .replace(/__(.*?)__/g, '$1')
    .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$|[.,!?;:])/g, '$1$2') // strip *italic*
    .replace(/`([^`]+)`/g, '$1') // strip backticks
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildPrompt(mode: SimplifyMode, text: string, term?: string): string {
  const safeText = text.slice(0, 12000);
  const formattingRule =
    'CRITICAL FORMATTING RULE: Output plain text ONLY. Never use markdown symbols like *, **, #, _, or backticks.';

  if (mode === 'term') {
    const targetTerm = (term ?? '').slice(0, 120);
    return `You are an empathetic dyslexia and cognitive accessibility tutor.
Explain the term "${targetTerm}" in 2 short, crystal-clear sentences (Grade 7 level), followed by 1 short everyday example starting with "Example:".
${formattingRule}
Context: """${safeText.slice(0, 1000)}"""`;
  }

  if (mode === 'bullets') {
    return `You are an ADHD and dyslexia reading assistant.
Distill the passage below into exactly 3 crisp takeaways.
Start each line with "• " followed by a short 2-word topic label, a colon, and 1 plain sentence (max 18 words).
${formattingRule}
Passage: """${safeText}"""`;
  }

  if (mode === 'analogy') {
    return `You are an empathetic STEM and reading tutor.
Explain the core idea of the passage below using one relatable everyday student analogy in 3 short, easy-to-read sentences.
${formattingRule}
Passage: """${safeText}"""`;
  }

  return `You are an accessibility editor helping students with dyslexia and cognitive fatigue.
Rewrite the passage below at a clear Grade 6-7 reading level. Use short sentences (10-15 words), active voice, and everyday words while keeping all facts accurate.
${formattingRule}
Passage: """${safeText}"""`;
}

export async function generateWithGemini(
  apiKey: string,
  mode: SimplifyMode,
  text: string,
  term?: string,
): Promise<{ output: string; model: string }> {
  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildPrompt(mode, text, term);
  let lastError: unknown = null;

  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          maxOutputTokens: 550,
          temperature: 0.4,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MINIMAL,
          },
        },
      });
      const raw = response.text?.trim();
      if (raw) {
        return { output: cleanPlainTextOutput(raw), model };
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('All Gemini models failed');
}

export default async function handler(
  req: {
    method?: string;
    body?: SimplifyRequestBody;
  },
  res: {
    status: (code: number) => { json: (data: unknown) => void };
  },
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body ?? {};
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const mode: SimplifyMode = body.mode ?? 'plain';
  const term = typeof body.term === 'string' ? body.term.trim() : undefined;

  if (!text && !term) {
    return res.status(400).json({ error: 'Missing text or term to simplify.' });
  }

  const apiKey = body.customApiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_free_gemini_api_key_here') {
    return res.status(503).json({
      error: 'GEMINI_API_KEY not configured on server',
      fallbackRequired: true,
    });
  }

  try {
    const result = await generateWithGemini(apiKey, mode, text, term);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Gemini request failed',
      fallbackRequired: true,
    });
  }
}
