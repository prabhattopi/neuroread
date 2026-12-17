import {
  chunkParagraphs,
  simulateVisualStress,
  tokenizeBionic,
  type CognitiveAssessment,
  type EmpathySimulationOptions,
  type JargonHit,
  type ReadingProfile,
} from '@neuroread/core';
import {
  Activity,
  AlertTriangle,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Eye,
  ScrollText,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FONT_CLASS_MAP, TINT_STYLES } from '../data/samples';
import { JargonOverlay } from './JargonOverlay';

type ViewMode = 'paginated' | 'scroll';

interface ReaderCanvasProps {
  text: string;
  profile: ReadingProfile;
  empathy: EmpathySimulationOptions;
  jargonHits: JargonHit[];
  assessment: CognitiveAssessment;
  autoAdaptedNotice: boolean;
  onApplyNeuroFix: () => void;
  onReReadDetected: () => void;
  onOpenEyeReset: () => void;
}

export function ReaderCanvas({
  text,
  profile,
  empathy,
  jargonHits,
  assessment,
  autoAdaptedNotice,
  onApplyNeuroFix,
  onReReadDetected,
  onOpenEyeReset,
}: ReaderCanvasProps) {
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const lastScrollTopRef = useRef<number>(0);
  const [rulerY, setRulerY] = useState<number>(120);
  const [viewMode, setViewMode] = useState<ViewMode>('paginated');
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [selectedJargon, setSelectedJargon] = useState<JargonHit | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const tint = TINT_STYLES[profile.tint];
  const fontClass = FONT_CLASS_MAP[profile.fontFamily].className;
  const empathyActive = empathy.intensity > 0;

  const jargonMap = useMemo(() => {
    const map = new Map<string, JargonHit>();
    for (const hit of jargonHits) {
      map.set(hit.word.toLowerCase(), hit);
    }
    return map;
  }, [jargonHits]);

  const blocks = useMemo(() => {
    const rawBlocks = profile.microChunking
      ? chunkParagraphs(text, 2)
      : text
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);

    return rawBlocks.map((block) =>
      empathyActive ? simulateVisualStress(block, empathy) : block,
    );
  }, [text, profile.microChunking, empathyActive, empathy]);

  const pages = useMemo(() => {
    const result: string[][] = [];
    let bucket: string[] = [];
    let bucketWords = 0;

    for (const block of blocks) {
      const words = block.split(/\s+/).length;
      if (bucket.length > 0 && bucketWords + words > 95) {
        result.push(bucket);
        bucket = [block];
        bucketWords = words;
      } else {
        bucket.push(block);
        bucketWords += words;
      }
    }
    if (bucket.length > 0) result.push(bucket);
    return result.length > 0 ? result : [['']];
  }, [blocks]);

  const safePage = Math.min(currentPage, pages.length - 1);
  const visibleBlocks = viewMode === 'paginated' ? (pages[safePage] ?? []) : blocks;

  useEffect(() => {
    setCurrentPage(0);
    lastScrollTopRef.current = 0;
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [text]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (selectedJargon || drawerOpen) return;
      if (profile.focusRulerEnabled) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setRulerY((y) => y + 28);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setRulerY((y) => Math.max(40, y - 28));
        }
      }
      if (viewMode === 'paginated') {
        if (e.key === 'ArrowRight') {
          setCurrentPage((p) => Math.min(pages.length - 1, p + 1));
        } else if (e.key === 'ArrowLeft') {
          setCurrentPage((p) => {
            if (p > 0) onReReadDetected();
            return Math.max(0, p - 1);
          });
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [profile.focusRulerEnabled, viewMode, pages.length, selectedJargon, drawerOpen, onReReadDetected]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!profile.focusRulerEnabled || !scrollBodyRef.current) return;
    const rect = scrollBodyRef.current.getBoundingClientRect();
    setRulerY(e.clientY - rect.top + scrollBodyRef.current.scrollTop);
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const currentTop = e.currentTarget.scrollTop;
    if (lastScrollTopRef.current - currentTop > 110) {
      onReReadDetected();
      lastScrollTopRef.current = currentTop;
    } else if (currentTop > lastScrollTopRef.current) {
      lastScrollTopRef.current = currentTop;
    }
  };

  const rulerBandHalf = Math.max(24, profile.fontSizePx * profile.lineHeight * 0.85);

  return (
    <div className="flex flex-col lg:h-full gap-3">
      {/* Empathy Active Banner */}
      {empathyActive && (
        <div className="shrink-0 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-amber-100">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong>Empathy Simulator ({Math.round(empathy.intensity * 100)}%):</strong>{' '}
              Simulating visual crowding &amp; letter swaps.
            </span>
          </div>
          <button
            type="button"
            onClick={onApplyNeuroFix}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" /> Fix with NeuroRead
          </button>
        </div>
      )}

      {/* Adaptive Cognitive Intervention Banner */}
      {!empathyActive && assessment.state !== 'optimal' && (
        <div className="shrink-0 rounded-2xl border border-indigo-400/40 bg-indigo-500/15 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-indigo-100">
            <Activity className="w-4 h-4 text-cyan-300 shrink-0" />
            <span>
              <strong>
                {autoAdaptedNotice ? 'Auto-Adapted for Strain:' : 'Cognitive Strain Detected:'}
              </strong>{' '}
              {assessment.triggers[0] ?? 'Increased visual load detected'}
            </span>
          </div>
          {assessment.recommendation.suggestMicroBreak && (
            <button
              type="button"
              onClick={onOpenEyeReset}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> 20s Eye Reset
            </button>
          )}
        </div>
      )}

      {/* Main Self-Contained Reading Card */}
      <article
        className={`flex-1 min-h-[460px] flex flex-col overflow-hidden rounded-2xl border transition-colors duration-300 shadow-2xl ${tint.surfaceClass} ${tint.textClass} ${tint.borderClass}`}
      >
        {/* Crisp Un-Dimmed Card Header */}
        <div
          className={`shrink-0 px-5 py-2.5 border-b ${tint.borderClass} flex flex-wrap items-center justify-between gap-2 text-xs ${tint.mutedClass}`}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <strong className={tint.textClass}>{profile.name}</strong>
          </span>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-black/15 dark:border-white/10 p-0.5 bg-black/5">
              <button
                type="button"
                onClick={() => setViewMode('paginated')}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                  viewMode === 'paginated'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : `${tint.mutedClass} hover:opacity-80`
                }`}
              >
                Paginated
              </button>
              <button
                type="button"
                onClick={() => setViewMode('scroll')}
                className={`px-2 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'scroll'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : `${tint.mutedClass} hover:opacity-80`
                }`}
              >
                <ScrollText className="w-3 h-3" /> Scroll
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-400/30 hover:bg-indigo-500/25 transition cursor-pointer"
            >
              <BookMarked className="w-3.5 h-3.5" />
              Glossary ({jargonHits.length})
            </button>
          </div>
        </div>

        {/* Scrollable Inner Reading Body + Focus Ruler */}
        <div
          ref={scrollBodyRef}
          onMouseMove={handleMouseMove}
          onScroll={handleScroll}
          className="relative flex-1 overflow-y-auto px-6 sm:px-10 py-6"
        >
          {profile.focusRulerEnabled && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 min-h-full z-10"
              style={{
                height: scrollBodyRef.current?.scrollHeight
                  ? `${scrollBodyRef.current.scrollHeight}px`
                  : '100%',
                background: `linear-gradient(to bottom,
                  ${tint.rulerShade} 0px,
                  ${tint.rulerShade} ${Math.max(0, rulerY - rulerBandHalf)}px,
                  transparent ${Math.max(0, rulerY - rulerBandHalf + 12)}px,
                  transparent ${rulerY + rulerBandHalf - 12}px,
                  ${tint.rulerShade} ${rulerY + rulerBandHalf}px,
                  ${tint.rulerShade} 100%)`,
              }}
            >
              <div
                className="absolute left-0 right-0 border-y border-indigo-400/45"
                style={{
                  top: `${Math.max(0, rulerY - rulerBandHalf)}px`,
                  height: `${rulerBandHalf * 2}px`,
                }}
              />
            </div>
          )}

          <div
            className={`mx-auto transition-all duration-200 ${fontClass} ${
              empathyActive && empathy.visualCrowding ? 'empathy-crowding' : ''
            }`}
            style={{
              maxWidth: `${profile.maxWidthCh}ch`,
              fontSize: `${profile.fontSizePx}px`,
              lineHeight: empathyActive && empathy.visualCrowding ? 1.22 : profile.lineHeight,
              letterSpacing:
                empathyActive && empathy.visualCrowding
                  ? '-0.03em'
                  : `${profile.letterSpacingEm}em`,
              wordSpacing:
                empathyActive && empathy.visualCrowding
                  ? '-0.05em'
                  : `${profile.wordSpacingEm}em`,
            }}
          >
            {visibleBlocks.map((block, idx) => {
              const tokens = tokenizeBionic(block, {
                fixationRatio: profile.bionicFixation,
                syllableAssist: profile.syllableAssist,
              });

              return (
                <p
                  key={`${safePage}-${idx}-${block.slice(0, 12)}`}
                  className={
                    profile.microChunking
                      ? `mb-4 p-4 rounded-xl border ${tint.borderClass} bg-black/[0.03]`
                      : 'mb-5 last:mb-0'
                  }
                >
                  {tokens.map((tok, tIdx) => {
                    if (tok.type !== 'word') {
                      return <span key={tIdx}>{tok.raw}</span>;
                    }

                    const jargon = !empathyActive
                      ? jargonMap.get(tok.raw.toLowerCase())
                      : undefined;
                    const displayLead = profile.bionicEnabled ? tok.lead : '';
                    const displayRest = profile.bionicEnabled ? tok.rest : tok.raw;

                    const content = (
                      <>
                        {displayLead && <strong className="font-bold">{displayLead}</strong>}
                        <span className={profile.bionicEnabled ? 'opacity-90' : ''}>
                          {displayRest}
                        </span>
                      </>
                    );

                    if (jargon) {
                      return (
                        <button
                          key={tIdx}
                          type="button"
                          onClick={() => setSelectedJargon(jargon)}
                          title="Click for instant plain-English definition"
                          className="inline underline decoration-dotted decoration-indigo-400 underline-offset-4 hover:bg-indigo-500/20 rounded px-0.5 transition cursor-pointer"
                        >
                          {content}
                        </button>
                      );
                    }

                    if (profile.syllableAssist && tok.syllableHint && tok.syllableHint !== tok.raw) {
                      return (
                        <span key={tIdx} title={`Syllables: ${tok.syllableHint}`}>
                          {content}
                        </span>
                      );
                    }

                    return <span key={tIdx}>{content}</span>;
                  })}
                </p>
              );
            })}
          </div>
        </div>

        {/* Crisp Footer Bar */}
        <div
          className={`shrink-0 px-5 py-2.5 border-t ${tint.borderClass} flex flex-wrap items-center justify-between gap-2 text-xs ${tint.mutedClass}`}
        >
          <span>
            {profile.focusRulerEnabled
              ? 'Focus Ruler: move cursor or ↑ / ↓ keys'
              : 'Click any underlined word to decode its meaning'}
          </span>

          {viewMode === 'paginated' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => {
                  onReReadDetected();
                  setCurrentPage((p) => Math.max(0, p - 1));
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-black/15 disabled:opacity-35 hover:bg-indigo-500/15 transition cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <span className="font-medium tabular-nums">
                Page {safePage + 1} / {pages.length}
              </span>
              <button
                type="button"
                disabled={safePage >= pages.length - 1}
                onClick={() => setCurrentPage((p) => Math.min(pages.length - 1, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-black/15 disabled:opacity-35 hover:bg-indigo-500/15 transition cursor-pointer disabled:cursor-not-allowed"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </article>

      <JargonOverlay
        selectedWord={selectedJargon}
        allHits={jargonHits}
        drawerOpen={drawerOpen}
        onSelectWord={(hit) => setSelectedJargon(hit)}
        onCloseWord={() => setSelectedJargon(null)}
        onCloseDrawer={() => setDrawerOpen(false)}
      />
    </div>
  );
}
