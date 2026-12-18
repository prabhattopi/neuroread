import {
  analyzeReadability,
  tokenizeBionic,
  type ReadingProfile,
  type TintId,
} from '@neuroread/core';
import type { ExtensionMessage, ScanPageResponse } from '../types/messages';

const STYLE_ID = 'neuroread-ext-style';
const RULER_ID = 'neuroread-ext-ruler';
const TINT_ID = 'neuroread-ext-tint';
const BIONIC_SPAN_ATTR = 'data-neuroread-bionic';

const TINT_OVERLAY_COLORS: Record<TintId, string> = {
  none: 'transparent',
  cream: 'rgba(253, 246, 227, 0.24)',
  mint: 'rgba(187, 247, 208, 0.16)',
  sky: 'rgba(186, 230, 253, 0.18)',
  night: 'rgba(15, 23, 42, 0.22)',
};

// Stores original plain text of transformed text nodes so Reset restores 100% cleanly
const originalTextMap = new Map<HTMLElement, string>();
let activeRulerMoveHandler: ((e: MouseEvent) => void) | null = null;

function extractMainPageText(): string {
  const container =
    document.querySelector('article') ?? document.querySelector('main') ?? document.body;
  const blocks = Array.from(container.querySelectorAll('p, li'))
    .map((el) => el.textContent?.trim() ?? '')
    .filter((t) => t.length > 25);
  return blocks.slice(0, 60).join('\n\n');
}

function restoreBionicNodes() {
  const wrappers = document.querySelectorAll<HTMLElement>(`span[${BIONIC_SPAN_ATTR}]`);
  for (const wrapper of wrappers) {
    const original = originalTextMap.get(wrapper) ?? wrapper.textContent ?? '';
    wrapper.replaceWith(document.createTextNode(original));
    originalTextMap.delete(wrapper);
  }
}

function applyBionicToPage(profile: ReadingProfile) {
  restoreBionicNodes();
  if (!profile.bionicEnabled) return;

  const root = document.querySelector('article') ?? document.querySelector('main') ?? document.body;
  const paragraphs = root.querySelectorAll<HTMLElement>('p, li, blockquote');

  for (const el of paragraphs) {
    if (el.closest(`#${RULER_ID}, #${TINT_ID}`)) continue;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    let current = walker.nextNode();
    while (current) {
      if (
        current instanceof Text &&
        current.parentElement &&
        !current.parentElement.closest('code, pre, script, style, a, button') &&
        (current.textContent?.trim().length ?? 0) > 2
      ) {
        textNodes.push(current);
      }
      current = walker.nextNode();
    }

    for (const node of textNodes) {
      const rawText = node.textContent ?? '';
      const tokens = tokenizeBionic(rawText, {
        fixationRatio: profile.bionicFixation,
        syllableAssist: false,
      });
      const span = document.createElement('span');
      span.setAttribute(BIONIC_SPAN_ATTR, '1');
      originalTextMap.set(span, rawText);

      for (const tok of tokens) {
        if (tok.type !== 'word' || !tok.lead) {
          span.appendChild(document.createTextNode(tok.raw));
        } else {
          const b = document.createElement('strong');
          b.style.fontWeight = '700';
          b.textContent = tok.lead;
          span.appendChild(b);
          span.appendChild(document.createTextNode(tok.rest));
        }
      }
      node.replaceWith(span);
    }
  }
}

function applyTypographyStyle(profile: ReadingProfile) {
  let styleEl = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    document.head.appendChild(styleEl);
  }

  styleEl.textContent = `
    article p, main p, article li, main li {
      line-height: ${profile.lineHeight} !important;
      letter-spacing: ${profile.letterSpacingEm}em !important;
      word-spacing: ${profile.wordSpacingEm}em !important;
    }
  `;
}

function applyTintOverlay(tint: TintId) {
  let el = document.getElementById(TINT_ID);
  if (tint === 'none') {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = TINT_ID;
    el.style.cssText =
      'position:fixed;inset:0;pointer-events:none;z-index:2147483645;transition:background-color 200ms ease;';
    document.documentElement.appendChild(el);
  }
  el.style.backgroundColor = TINT_OVERLAY_COLORS[tint];
}

function applyFocusRuler(enabled: boolean) {
  let ruler = document.getElementById(RULER_ID);
  if (activeRulerMoveHandler) {
    window.removeEventListener('mousemove', activeRulerMoveHandler);
    activeRulerMoveHandler = null;
  }
  if (!enabled) {
    ruler?.remove();
    return;
  }

  if (!ruler) {
    ruler = document.createElement('div');
    ruler.id = RULER_ID;
    ruler.style.cssText =
      'position:fixed;inset:0;pointer-events:none;z-index:2147483646;';
    document.documentElement.appendChild(ruler);
  }

  const updateRuler = (y: number) => {
    if (!ruler) return;
    const bandHalf = 36;
    const top = Math.max(0, y - bandHalf);
    const bottom = y + bandHalf;
    ruler.style.background = `linear-gradient(to bottom,
      rgba(10, 15, 30, 0.45) 0px,
      rgba(10, 15, 30, 0.45) ${top}px,
      transparent ${top + 8}px,
      transparent ${bottom - 8}px,
      rgba(10, 15, 30, 0.45) ${bottom}px,
      rgba(10, 15, 30, 0.45) 100%)`;
  };

  updateRuler(window.innerHeight / 2);
  activeRulerMoveHandler = (e: MouseEvent) => updateRuler(e.clientY);
  window.addEventListener('mousemove', activeRulerMoveHandler, { passive: true });
}

function resetAllPageEffects() {
  restoreBionicNodes();
  document.getElementById(STYLE_ID)?.remove();
  applyTintOverlay('none');
  applyFocusRuler(false);
}

export default defineContentScript({
  matches: ['<all_urls>'],
  main() {
    browser.runtime.onMessage.addListener(
      (message: ExtensionMessage, _sender, sendResponse) => {
        if (message.type === 'APPLY_PROFILE') {
          applyTypographyStyle(message.profile);
          applyBionicToPage(message.profile);
          applyTintOverlay(message.profile.tint);
          applyFocusRuler(message.profile.focusRulerEnabled);
          sendResponse({ ok: true });
          return false;
        }

        if (message.type === 'RESET_PAGE') {
          resetAllPageEffects();
          sendResponse({ ok: true });
          return false;
        }

        if (message.type === 'SCAN_PAGE') {
          const selection = window.getSelection()?.toString().trim() ?? '';
          const extracted = extractMainPageText();
          const sourceText = selection.length > 30 ? selection : extracted;
          const report = sourceText ? analyzeReadability(sourceText) : null;
          const payload: ScanPageResponse = {
            ok: true,
            title: document.title,
            url: location.hostname,
            excerpt: sourceText.slice(0, 2200),
            fromSelection: selection.length > 30,
            report,
          };
          sendResponse(payload);
          return false;
        }

        return false;
      },
    );
  },
});
