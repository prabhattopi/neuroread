import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Extracts readable plain text from a user-selected .pdf or .txt file
 * 100% client-side in the browser—no files are ever uploaded to a server.
 */
export async function extractTextFromFile(file: File): Promise<string> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    return (await file.text()).trim();
  }

  if (!lower.endsWith('.pdf')) {
    throw new Error('Unsupported file format. Please upload a .pdf, .txt, or .md file.');
  }

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

  const maxPages = Math.min(pdf.numPages, 25);
  const pages: string[] = [];

  for (let pageNum = 1; pageNum <= maxPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pages.push(strings.join(' ').replace(/\s+/g, ' ').trim());
  }

  const combined = pages.filter(Boolean).join('\n\n');
  if (!combined) {
    throw new Error('Could not extract selectable text from this PDF (it may be scanned images).');
  }
  return combined;
}
