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
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Sparkles,
  Square,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FONT_CLASS_MAP, TINT_STYLES } from '../data/samples';
import { useSpeechReader } from '../hooks/useSpeechReader';
import { simplifyWithHybridAI, type SimplifyResult } from '../utils/aiEngine';
import { JargonOverlay } from './JargonOverlay';
import { SimplifyDrawer, type DrawerTabMode, type SimplifyScope } from './SimplifyDrawer';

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
  onReplaceText: (newText: string) => void;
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
  onReplaceText,
}: ReaderCanvasProps) {
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastScrollTopRef = useRef<number>(0);

  const [rulerY, setRulerY] = useState<number>(120);
  const [viewMode, setViewMode] = useState<ViewMode>('paginated');
  const [activeSectionIndex, setActiveSectionIndex] = useState<number>(0);
  const [sectionOverrides, setSectionOverrides] = useState<Record<number, string>>({});
  const [selectedJargon, setSelectedJargon] = useState<JargonHit | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  // AI Simplifier Drawer (Unified Section/Full Scope + Per-Tab Cache) + Synchronized Word TTS
  const speech = useSpeechReader();
  const [simplifyOpen, setSimplifyOpen] = useState(false);
  const [simplifyMode, setSimplifyMode] = useState<DrawerTabMode>('plain');
  const [simplifyScope, setSimplifyScope] = useState<SimplifyScope>('section');
  const [simplifyLoading, setSimplifyLoading] = useState(false);
  const [simplifyCache, setSimplifyCache] = useState<Record<string, SimplifyResult>>({});
  const simplifyAbortRef = useRef<AbortController | null>(null);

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

  // Base canonical sections (~95 words each) — shared across BOTH Paginated & Scroll views
  const baseSections = useMemo(() => {
    const rawBlocks = profile.microChunking
      ? chunkParagraphs(text, 2)
      : text
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);

    const result: string[][] = [];
    let bucket: string[] = [];
    let bucketWords = 0;

    for (const block of rawBlocks) {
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
  }, [text, profile.microChunking]);

  const totalSections = baseSections.length;
  const safeSectionIndex = Math.min(activeSectionIndex, totalSections - 1);

  // Merge non-destructive per-section AI overrides with Empathy simulation
  const resolvedSections = useMemo(() => {
    return baseSections.map((origBlocks, sIdx) => {
      const overrideText = sectionOverrides[sIdx];
      const sourceBlocks = overrideText
        ? overrideText
            .split(/\n{2,}/)
            .map((p) => p.trim())
            .filter(Boolean)
        : origBlocks;

      return {
        isSimplified: Boolean(overrideText),
        blocks: sourceBlocks.map((b) => (empathyActive ? simulateVisualStress(b, empathy) : b)),
        rawText: sourceBlocks.join('\n\n'),
      };
    });
  }, [baseSections, sectionOverrides, empathyActive, empathy]);

  // Which sections are currently rendered on screen (1 in Paginated, all in Scroll)
  const renderedSectionIndices = useMemo(
    () =>
      viewMode === 'paginated'
        ? [safeSectionIndex]
        : resolvedSections.map((_, idx) => idx),
    [viewMode, safeSectionIndex, resolvedSections],
  );

  // Compute global char offsets for exact TTS karaoke word highlighting across rendered sections
  const { visibleSpeechText, sectionBlockOffsets } = useMemo(() => {
    const offsets: number[][] = [];
    const parts: string[] = [];
    let cursor = 0;

    for (const sIdx of renderedSectionIndices) {
      const sec = resolvedSections[sIdx];
      const blockStarts: number[] = [];
      if (sec) {
        for (const b of sec.blocks) {
          blockStarts.push(cursor);
          parts.push(b);
          cursor += b.length + 2; // "\n\n"
        }
      }
      offsets[sIdx] = blockStarts;
    }

    return {
      visibleSpeechText: parts.join('\n\n'),
      sectionBlockOffsets: offsets,
    };
  }, [renderedSectionIndices, resolvedSections]);

  // Reset overrides and section index when a brand-new document loads
  useEffect(() => {
    setActiveSectionIndex(0);
    setSectionOverrides({});
    lastScrollTopRef.current = 0;
    speech.stop();
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  // Scroll to active section when switching from Paginated -> Scroll
  const handleSwitchViewMode = (nextMode: ViewMode) => {
    setViewMode(nextMode);
    if (nextMode === 'scroll') {
      requestAnimationFrame(() => {
        const target = sectionRefs.current[safeSectionIndex];
        target?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (selectedJargon || drawerOpen || simplifyOpen) return;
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
          speech.stop();
          setActiveSectionIndex((p) => Math.min(totalSections - 1, p + 1));
        } else if (e.key === 'ArrowLeft') {
          speech.stop();
          setActiveSectionIndex((p) => {
            if (p > 0) onReReadDetected();
            return Math.max(0, p - 1);
          });
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    profile.focusRulerEnabled,
    viewMode,
    totalSections,
    selectedJargon,
    drawerOpen,
    simplifyOpen,
    onReReadDetected,
    speech,
  ]);

  const activeSectionText = resolvedSections[safeSectionIndex]?.rawText ?? text;
  const targetSourceText =
    simplifyScope === 'full' ? text : activeSectionText || text;

  const targetKeyPrefix = useMemo(() => {
    const src = targetSourceText;
    const scopeTag = simplifyScope === 'full' ? 'full' : `s${safeSectionIndex}`;
    return `${scopeTag}:${src.length}:${src.slice(0, 40)}:${src.slice(-20)}`;
  }, [targetSourceText, simplifyScope, safeSectionIndex]);

  const activeCacheKey = `${targetKeyPrefix}::${simplifyMode}`;
  const activeSimplifyResult = simplifyCache[activeCacheKey] ?? null;

  const cachedModes: Record<DrawerTabMode, boolean> = {
    plain: Boolean(simplifyCache[`${targetKeyPrefix}::plain`]),
    bullets: Boolean(simplifyCache[`${targetKeyPrefix}::bullets`]),
    analogy: Boolean(simplifyCache[`${targetKeyPrefix}::analogy`]),
  };

  const runSimplify = async (
    mode: DrawerTabMode,
    forceRefresh = false,
    overrideScope?: SimplifyScope,
  ) => {
    const effectiveScope = overrideScope ?? simplifyScope;
    const src =
      effectiveScope === 'full'
        ? text
        : (resolvedSections[safeSectionIndex]?.rawText ?? text);
    const scopeTag = effectiveScope === 'full' ? 'full' : `s${safeSectionIndex}`;
    const prefix = `${scopeTag}:${src.length}:${src.slice(0, 40)}:${src.slice(-20)}`;
    const targetKey = `${prefix}::${mode}`;

    setSimplifyMode(mode);
    if (overrideScope) setSimplifyScope(overrideScope);
    setSimplifyOpen(true);

    if (!forceRefresh && simplifyCache[targetKey]) {
      setSimplifyLoading(false);
      return;
    }

    simplifyAbortRef.current?.abort();
    const controller = new AbortController();
    simplifyAbortRef.current = controller;

    setSimplifyLoading(true);
    try {
      const res = await simplifyWithHybridAI({
        mode,
        text: src,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setSimplifyCache((prev) => ({
          ...prev,
          [targetKey]: res,
        }));
      }
    } catch {
      // Aborted when user switched tab/scope or closed drawer
    } finally {
      if (simplifyAbortRef.current === controller) {
        setSimplifyLoading(false);
      }
    }
  };

  const handleApplySimplified = (output: string) => {
    if (simplifyScope === 'section' && totalSections > 1) {
      setSectionOverrides((prev) => ({
        ...prev,
        [safeSectionIndex]: output,
      }));
    } else {
      onReplaceText(output);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!profile.focusRulerEnabled || !scrollBodyRef.current) return;
    const rect = scrollBodyRef.current.getBoundingClientRect();
    setRulerY(e.clientY - rect.top + scrollBodyRef.current.scrollTop);
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const currentTop = container.scrollTop;

    if (lastScrollTopRef.current - currentTop > 110) {
      onReReadDetected();
      lastScrollTopRef.current = currentTop;
    } else if (currentTop > lastScrollTopRef.current) {
      lastScrollTopRef.current = currentTop;
    }

    // Keep activeSectionIndex synced while scrolling in Scroll mode
    if (viewMode === 'scroll' && totalSections > 1) {
      const containerTop = container.getBoundingClientRect().top;
      let closestIdx = 0;
      let closestDist = Infinity;
      for (let i = 0; i < totalSections; i += 1) {
        const el = sectionRefs.current[i];
        if (!el) continue;
        const d = Math.abs(el.getBoundingClientRect().top - containerTop - 40);
        if (d < closestDist) {
          closestDist = d;
          closestIdx = i;
        }
      }
      if (closestIdx !== activeSectionIndex) {
        setActiveSectionIndex(closestIdx);
      }
    }
  };

  const rulerBandHalf = Math.max(24, profile.fontSizePx * profile.lineHeight * 0.85);
  const anySectionSimplified = Object.keys(sectionOverrides).length > 0;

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
          <div className="flex items-center gap-2">
            {assessment.recommendation.suggestPlainEnglish && (
              <button
                type="button"
                onClick={() => void runSimplify('plain')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold bg-indigo-500 text-white hover:bg-indigo-400 transition cursor-pointer"
              >
                <Sparkles className="w-3 h-3" /> Simplify Now
              </button>
            )}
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
        </div>
      )}

      {/* Main Self-Contained Reading Card */}
      <article
        className={`flex-1 min-h-[460px] flex flex-col overflow-hidden rounded-2xl border transition-colors duration-300 shadow-2xl ${tint.surfaceClass} ${tint.textClass} ${tint.borderClass}`}
      >
        {/* Crisp Un-Dimmed Card Header */}
        <div
          className={`shrink-0 px-4 sm:px-5 py-2.5 border-b ${tint.borderClass} flex flex-wrap items-center justify-between gap-2 text-xs ${tint.mutedClass}`}
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <strong className={tint.textClass}>{profile.name}</strong>
            </span>
            {totalSections > 1 && (
              <span className="text-[11px] px-2 py-0.5 rounded-md bg-black/10 font-medium tabular-nums">
                Section {safeSectionIndex + 1}/{totalSections}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {speech.supported && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-black/15 dark:border-white/10 px-1.5 py-0.5 bg-black/5">
                {!speech.isSpeaking ? (
                  <button
                    type="button"
                    onClick={() => speech.play(visibleSpeechText)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold text-cyan-500 hover:bg-cyan-500/15 cursor-pointer"
                    title="Listen with live word-by-word highlighting"
                  >
                    <Play className="w-3 h-3" /> Listen
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={speech.isPaused ? speech.resume : speech.pause}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold text-cyan-500 hover:bg-cyan-500/15 cursor-pointer"
                    >
                      {speech.isPaused ? (
                        <Play className="w-3 h-3" />
                      ) : (
                        <Pause className="w-3 h-3" />
                      )}
                      {speech.isPaused ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      type="button"
                      onClick={speech.stop}
                      className="p-1 rounded text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      title="Stop speech"
                    >
                      <Square className="w-3 h-3" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const speeds = [0.85, 1.0, 1.2, 1.4];
                    const next = speeds[(speeds.indexOf(speech.rate) + 1) % speeds.length] ?? 1.0;
                    speech.setRate(next);
                  }}
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono opacity-80 hover:opacity-100 cursor-pointer"
                  title="Cycle voice speed"
                >
                  <Volume2 className="w-3 h-3 inline mr-0.5" />
                  {speech.rate}x
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => void runSimplify(simplifyMode)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-400/35 hover:bg-cyan-500/25 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Simplify
            </button>

            <div className="inline-flex items-center rounded-lg border border-black/15 dark:border-white/10 p-0.5 bg-black/5">
              <button
                type="button"
                onClick={() => handleSwitchViewMode('paginated')}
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
                onClick={() => handleSwitchViewMode('scroll')}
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
            {renderedSectionIndices.map((sIdx) => {
              const sec = resolvedSections[sIdx];
              if (!sec) return null;
              const blockStarts = sectionBlockOffsets[sIdx] ?? [];
              const showDashedDivider =
                (viewMode === 'scroll' && (sIdx > 0 || sec.isSimplified)) ||
                sec.isSimplified;

              return (
                <div
                  key={sIdx}
                  ref={(el) => {
                    sectionRefs.current[sIdx] = el;
                  }}
                  onClick={() => setActiveSectionIndex(sIdx)}
                  className={
                    sec.isSimplified
                      ? 'mb-6 rounded-2xl border-2 border-dashed border-cyan-400/55 bg-cyan-500/[0.06] p-4 sm:p-5'
                      : viewMode === 'scroll' && totalSections > 1
                        ? 'mb-6'
                        : ''
                  }
                >
                  {/* Dashed Indicator Header — Shows clearly where AI Simplified vs Original Text */}
                  {showDashedDivider && (
                    <div
                      className={`mb-3 pb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans ${
                        sec.isSimplified
                          ? 'border-b border-dashed border-cyan-400/40 text-cyan-400'
                          : `border-t border-dashed ${tint.borderClass} pt-3 ${tint.mutedClass}`
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide">
                        {sec.isSimplified ? (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            Section {sIdx + 1}/{totalSections} • AI Simplified
                          </>
                        ) : (
                          <>
                            Section {sIdx + 1}/{totalSections} • Original Text
                            {anySectionSimplified ? ' (Continues from above)' : ''}
                          </>
                        )}
                      </span>

                      <div className="flex items-center gap-2">
                        {sec.isSimplified ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSectionOverrides((prev) => {
                                const next = { ...prev };
                                delete next[sIdx];
                                return next;
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-medium cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Restore Original
                          </button>
                        ) : (
                          viewMode === 'scroll' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveSectionIndex(sIdx);
                                void runSimplify(simplifyMode, false, 'section');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-400 font-medium cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" /> Simplify Section {sIdx + 1}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {sec.blocks.map((block, bIdx) => {
                    const tokens = tokenizeBionic(block, {
                      fixationRatio: profile.bionicFixation,
                      syllableAssist: profile.syllableAssist,
                    });
                    const blockStart = blockStarts[bIdx] ?? 0;
                    let localCursor = 0;

                    return (
                      <p
                        key={`${sIdx}-${bIdx}-${block.slice(0, 10)}`}
                        className={
                          profile.microChunking
                            ? `mb-4 last:mb-0 p-4 rounded-xl border ${tint.borderClass} bg-black/[0.03]`
                            : 'mb-5 last:mb-0'
                        }
                      >
                        {tokens.map((tok, tIdx) => {
                          const globalStart = blockStart + localCursor;
                          const globalEnd = globalStart + tok.raw.length;
                          localCursor += tok.raw.length;

                          if (tok.type !== 'word') {
                            return <span key={tIdx}>{tok.raw}</span>;
                          }

                          const isSpokenActive =
                            speech.isSpeaking &&
                            speech.activeCharIndex !== null &&
                            speech.activeCharIndex >= globalStart &&
                            speech.activeCharIndex < globalEnd + 1;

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

                          const spokenClass = isSpokenActive
                            ? 'bg-cyan-400/35 ring-2 ring-cyan-400/60 rounded px-0.5 transition-colors'
                            : '';

                          if (jargon) {
                            return (
                              <button
                                key={tIdx}
                                type="button"
                                onClick={() => setSelectedJargon(jargon)}
                                title="Click for instant plain-English definition"
                                className={`inline underline decoration-dotted decoration-indigo-400 underline-offset-4 hover:bg-indigo-500/20 rounded px-0.5 transition cursor-pointer ${spokenClass}`}
                              >
                                {content}
                              </button>
                            );
                          }

                          if (
                            profile.syllableAssist &&
                            tok.syllableHint &&
                            tok.syllableHint !== tok.raw
                          ) {
                            return (
                              <span
                                key={tIdx}
                                title={`Syllables: ${tok.syllableHint}`}
                                className={spokenClass}
                              >
                                {content}
                              </span>
                            );
                          }

                          return (
                            <span key={tIdx} className={spokenClass}>
                              {content}
                            </span>
                          );
                        })}
                      </p>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Crisp Footer Bar */}
        <div
          className={`shrink-0 px-5 py-2.5 border-t ${tint.borderClass} flex flex-wrap items-center justify-between gap-2 text-xs ${tint.mutedClass}`}
        >
          <span>
            {speech.isSpeaking
              ? 'Reading aloud with synchronized word highlighting'
              : profile.focusRulerEnabled
                ? 'Focus Ruler: move cursor or ↑ / ↓ keys'
                : 'Click any underlined word to decode its meaning'}
          </span>

          {viewMode === 'paginated' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeSectionIndex === 0}
                onClick={() => {
                  speech.stop();
                  onReReadDetected();
                  setActiveSectionIndex((p) => Math.max(0, p - 1));
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-black/15 disabled:opacity-35 hover:bg-indigo-500/15 transition cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <span className="font-medium tabular-nums">
                Section {safeSectionIndex + 1} / {totalSections}
              </span>
              <button
                type="button"
                disabled={safeSectionIndex >= totalSections - 1}
                onClick={() => {
                  speech.stop();
                  setActiveSectionIndex((p) => Math.min(totalSections - 1, p + 1));
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-black/15 disabled:opacity-35 hover:bg-indigo-500/15 transition cursor-pointer disabled:cursor-not-allowed"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            totalSections > 1 && (
              <span className="font-medium tabular-nums">
                Reading Section {safeSectionIndex + 1} / {totalSections}
              </span>
            )
          )}
        </div>
      </article>

      <JargonOverlay
        selectedWord={selectedJargon}
        passageContext={activeSectionText}
        allHits={jargonHits}
        drawerOpen={drawerOpen}
        onSelectWord={(hit) => setSelectedJargon(hit)}
        onCloseWord={() => setSelectedJargon(null)}
        onCloseDrawer={() => setDrawerOpen(false)}
      />

      <SimplifyDrawer
        isOpen={simplifyOpen}
        mode={simplifyMode}
        scope={simplifyScope}
        activeSectionNumber={safeSectionIndex + 1}
        totalSections={totalSections}
        loading={simplifyLoading}
        result={activeSimplifyResult}
        cachedModes={cachedModes}
        onSelectMode={(m) => void runSimplify(m, false)}
        onSelectScope={(s) => void runSimplify(simplifyMode, false, s)}
        onRefreshActiveMode={() => void runSimplify(simplifyMode, true)}
        onClose={() => {
          simplifyAbortRef.current?.abort();
          setSimplifyLoading(false);
          setSimplifyOpen(false);
        }}
        onSpeakOutput={(out) => speech.play(out)}
        onApplyToReader={handleApplySimplified}
      />
    </div>
  );
}
