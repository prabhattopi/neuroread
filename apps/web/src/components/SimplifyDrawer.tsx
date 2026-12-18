import { RefreshCw, Sparkles, Volume2, Wand2, X } from 'lucide-react';
import { useEffect } from 'react';
import type { SimplifyResult } from '../utils/aiEngine';

export type DrawerTabMode = 'plain' | 'bullets' | 'analogy';
export type SimplifyScope = 'section' | 'full';

interface SimplifyDrawerProps {
  isOpen: boolean;
  mode: DrawerTabMode;
  scope: SimplifyScope;
  activeSectionNumber: number;
  totalSections: number;
  loading: boolean;
  result: SimplifyResult | null;
  cachedModes: Record<DrawerTabMode, boolean>;
  onSelectMode: (mode: DrawerTabMode) => void;
  onSelectScope: (scope: SimplifyScope) => void;
  onRefreshActiveMode: () => void;
  onClose: () => void;
  onSpeakOutput: (text: string) => void;
  onApplyToReader: (text: string) => void;
}

function FormattedSimplifyOutput({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3">
      {lines.map((line, idx) => {
        const isBullet = line.startsWith('•');
        const cleanLine = isBullet ? line.slice(1).trim() : line;
        const colonIdx = isBullet ? cleanLine.indexOf(':') : -1;

        if (isBullet) {
          const hasLabel = colonIdx > 0 && colonIdx <= 36;
          return (
            <div
              key={idx}
              className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 text-sm text-slate-100 leading-relaxed flex items-start gap-2.5"
            >
              <span className="mt-1.5 h-2 w-2 rounded-full bg-cyan-400 shrink-0" />
              <div>
                {hasLabel ? (
                  <>
                    <strong className="text-white font-semibold">
                      {cleanLine.slice(0, colonIdx)}:
                    </strong>{' '}
                    <span className="text-slate-200">{cleanLine.slice(colonIdx + 1).trim()}</span>
                  </>
                ) : (
                  <span className="text-slate-200">{cleanLine}</span>
                )}
              </div>
            </div>
          );
        }

        return (
          <p key={idx} className="text-sm text-slate-100 leading-relaxed">
            {cleanLine}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Slide-over AI Simplifier Drawer with unified Section vs Full-Doc scope,
 * per-tab persistence, and active-tab refresh. Closes strictly via X (or Esc when idle).
 */
export function SimplifyDrawer({
  isOpen,
  mode,
  scope,
  activeSectionNumber,
  totalSections,
  loading,
  result,
  cachedModes,
  onSelectMode,
  onSelectScope,
  onRefreshActiveMode,
  onClose,
  onSpeakOutput,
  onApplyToReader,
}: SimplifyDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex justify-end">
      <aside className="w-full max-w-lg h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white">AI Cognitive Simplifier</h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={loading}
              onClick={onRefreshActiveMode}
              title="Regenerate only this active tab"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI simplifier"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scope Selector (Synced across both Paginated & Scroll views!) */}
        {totalSections > 1 && (
          <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-400 font-medium">Target Scope:</span>
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
              <button
                type="button"
                onClick={() => onSelectScope('section')}
                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                  scope === 'section'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Section {activeSectionNumber} / {totalSections}
              </button>
              <button
                type="button"
                onClick={() => onSelectScope('full')}
                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                  scope === 'full'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Full Doc ({totalSections} sections)
              </button>
            </div>
          </div>
        )}

        {/* Mode Switcher — Persists each tab independently */}
        <div className="px-5 py-3 border-b border-slate-800 grid grid-cols-3 gap-2 bg-slate-950/40">
          {(
            [
              ['plain', 'Plain English'],
              ['bullets', '3 Bullets'],
              ['analogy', 'Analogy'],
            ] as const
          ).map(([mId, label]) => (
            <button
              key={mId}
              type="button"
              onClick={() => onSelectMode(mId)}
              className={`py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === mId
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              <span>{label}</span>
              {cachedModes[mId] && (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                  title="Saved in session cache"
                />
              )}
            </button>
          ))}
        </div>

        {/* Output Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {loading ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 text-center space-y-2">
              <Sparkles className="w-6 h-6 text-indigo-400 mx-auto animate-spin" />
              <p className="text-xs text-slate-300">
                Generating {mode === 'bullets' ? '3 Bullets' : mode === 'analogy' ? 'Analogy' : 'Plain English'}{' '}
                for {scope === 'full' ? 'Full Document' : `Section ${activeSectionNumber}/${totalSections}`}...
              </p>
              <p className="text-[11px] text-slate-500">
                Other tabs remain saved • Click × anytime to close
              </p>
            </div>
          ) : result ? (
            <>
              <div className="flex items-center justify-between text-[11px]">
                <span
                  className={`px-2.5 py-0.5 rounded-full border font-medium ${
                    result.source === 'gemini'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-200 border-amber-500/30'
                  }`}
                >
                  {result.source === 'gemini'
                    ? `Gemini AI (${result.model})`
                    : `Offline Fallback (${result.model})`}
                </span>
                <span className="text-slate-500">
                  {scope === 'full' ? 'Full Doc' : `Section ${activeSectionNumber}/${totalSections}`} • Cached
                </span>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <FormattedSimplifyOutput text={result.output} />
              </div>
            </>
          ) : null}
        </div>

        {/* Actions Footer */}
        {result && !loading && (
          <div className="px-5 py-3.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-950/50">
            <button
              type="button"
              onClick={() => onSpeakOutput(result.output)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
              Read Aloud
            </button>

            <button
              type="button"
              onClick={() => {
                onApplyToReader(result.output);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              {scope === 'section' && totalSections > 1
                ? `Apply to Section ${activeSectionNumber}/${totalSections}`
                : 'Load Into Reader'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
