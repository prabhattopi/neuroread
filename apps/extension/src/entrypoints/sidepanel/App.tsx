import {
  READING_PRESETS,
  type JargonHit,
  type PresetId,
  type ReadingProfile,
  type TintId,
} from '@neuroread/core';
import {
  Activity,
  BookMarked,
  Brain,
  Camera,
  CameraOff,
  ExternalLink,
  Focus,
  KeyRound,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useExtCognitiveTracker } from '../../hooks/useExtCognitiveTracker';
import { useSpeechReader } from '../../hooks/useSpeechReader';
import type { ExtensionMessage, ScanPageResponse } from '../../types/messages';
import { simplifyPageWithAI, type ExtSimplifyResult } from '../../utils/extAiEngine';

type PanelTab = 'lens' | 'ai' | 'focus' | 'glossary';
type AiMode = 'plain' | 'bullets' | 'analogy';

const TINTS: { id: TintId; label: string; swatch: string }[] = [
  { id: 'none', label: 'None', swatch: 'bg-white border-slate-400' },
  { id: 'cream', label: 'Cream', swatch: 'bg-[#FDF6E3] border-amber-300' },
  { id: 'mint', label: 'Mint', swatch: 'bg-[#EAF4EC] border-emerald-300' },
  { id: 'sky', label: 'Sky', swatch: 'bg-[#EBF3FA] border-sky-300' },
  { id: 'night', label: 'Night', swatch: 'bg-[#11182B] border-slate-600' },
];

async function sendToActiveTab<T = { ok: boolean }>(msg: ExtensionMessage): Promise<T | null> {
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return null;
    return (await browser.tabs.sendMessage(tab.id, msg)) as T;
  } catch {
    return null;
  }
}

export default function App() {
  const [tab, setTab] = useState<PanelTab>('lens');
  const [profile, setProfile] = useState<ReadingProfile>(READING_PRESETS.dyslexia_comfort);
  const [scan, setScan] = useState<ScanPageResponse | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('Ready to adapt this webpage');

  // AI Simplifier state with per-tab persistence
  const [aiMode, setAiMode] = useState<AiMode>('plain');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiCache, setAiCache] = useState<Record<string, ExtSimplifyResult>>({});
  const [savedKey, setSavedKey] = useState('');
  const [showKeyBox, setShowKeyBox] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Glossary state
  const [selectedJargon, setSelectedJargon] = useState<JargonHit | null>(null);
  const [jargonAiNote, setJargonAiNote] = useState<string | null>(null);
  const [jargonLoading, setJargonLoading] = useState(false);

  // Focus AI & Speech
  const tracker = useExtCognitiveTracker();
  const [autoAdaptPage, setAutoAdaptPage] = useState(true);
  const speech = useSpeechReader();

  useEffect(() => {
    void browser.storage.local
      .get(['neuroread_gemini_key'])
      .then((res) => {
        if (typeof res.neuroread_gemini_key === 'string') {
          setSavedKey(res.neuroread_gemini_key);
        }
      })
      .catch(() => undefined);
  }, []);

  const saveGeminiKey = (val: string) => {
    setSavedKey(val);
    void browser.storage.local.set({ neuroread_gemini_key: val.trim() }).catch(() => undefined);
  };

  const scanActivePage = useCallback(async () => {
    const res = await sendToActiveTab<ScanPageResponse>({ type: 'SCAN_PAGE' });
    if (res?.ok) {
      setScan(res);
      setStatusMsg(
        res.fromSelection
          ? `Scanned highlighted selection on ${res.url}`
          : `Scanned ${res.url || 'active tab'}`,
      );
    } else {
      setStatusMsg('Open a normal website (e.g. Wikipedia) to scan');
    }
  }, []);

  useEffect(() => {
    void scanActivePage();
  }, [scanActivePage]);

  const applyProfileToTab = useCallback(async (next: ReadingProfile) => {
    setProfile(next);
    const res = await sendToActiveTab({ type: 'APPLY_PROFILE', profile: next });
    setStatusMsg(
      res?.ok
        ? `Applied "${next.name}" to active tab`
        : 'Cannot inject on chrome:// pages — try any website!',
    );
  }, []);

  // Auto-adapt active webpage when Focus AI detects mild_strain or overload
  useEffect(() => {
    if (!autoAdaptPage || tracker.assessment.state === 'optimal') return;
    const rec = tracker.assessment.recommendation;
    const adapted: ReadingProfile = {
      ...profile,
      lineHeight: Math.max(profile.lineHeight, rec.lineHeight),
      letterSpacingEm: Math.max(profile.letterSpacingEm, rec.letterSpacingEm),
      focusRulerEnabled: profile.focusRulerEnabled || rec.enableFocusRuler,
      bionicEnabled: profile.bionicEnabled || rec.enableBionic,
    };
    void applyProfileToTab(adapted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAdaptPage, tracker.assessment.state]);

  const resetTab = async () => {
    const res = await sendToActiveTab({ type: 'RESET_PAGE' });
    setStatusMsg(res?.ok ? 'Original webpage restored cleanly' : 'No active webpage to reset');
  };

  const excerptKey = useMemo(() => {
    const ex = scan?.excerpt ?? '';
    return `${ex.length}:${ex.slice(0, 32)}`;
  }, [scan?.excerpt]);

  const activeAiKey = `${excerptKey}::${aiMode}`;
  const activeAiResult = aiCache[activeAiKey] ?? null;

  const runAiSimplify = async (mode: AiMode, forceRefresh = false) => {
    setAiMode(mode);
    const excerpt = scan?.excerpt?.trim();
    if (!excerpt) {
      await scanActivePage();
      return;
    }

    const key = `${excerptKey}::${mode}`;
    if (!forceRefresh && aiCache[key]) {
      setAiLoading(false);
      return;
    }

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setAiLoading(true);
    try {
      const res = await simplifyPageWithAI({
        mode,
        text: excerpt,
        apiKey: savedKey,
        signal: ctrl.signal,
      });
      if (!ctrl.signal.aborted) {
        setAiCache((prev) => ({ ...prev, [key]: res }));
      }
    } catch {
      // aborted cleanly
    } finally {
      if (abortRef.current === ctrl) setAiLoading(false);
    }
  };

  const handleExplainJargonAi = async () => {
    if (!selectedJargon) return;
    setJargonLoading(true);
    try {
      const res = await simplifyPageWithAI({
        mode: 'term',
        term: selectedJargon.word,
        text: scan?.excerpt ?? selectedJargon.word,
        apiKey: savedKey,
      });
      setJargonAiNote(res.output);
    } finally {
      setJargonLoading(false);
    }
  };

  const batteryColor =
    tracker.assessment.state === 'overload'
      ? 'bg-rose-500'
      : tracker.assessment.state === 'mild_strain'
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-[#0B1020] text-slate-100">
      {/* Header */}
      <header className="shrink-0 px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
            <Brain className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-xs font-bold text-white">NeuroRead Lens</h1>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold ${
                  tracker.assessment.state === 'overload'
                    ? 'bg-rose-500/20 text-rose-300'
                    : tracker.assessment.state === 'mild_strain'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {tracker.assessment.cognitiveBattery}%
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate max-w-[190px]">{statusMsg}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void scanActivePage()}
          title="Re-scan active webpage or selection"
          className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* 4 Tabs */}
      <nav className="shrink-0 p-1.5 border-b border-slate-800 grid grid-cols-4 gap-1 bg-slate-950/60">
        {(
          [
            ['lens', 'Lens', Focus],
            ['ai', 'AI + TTS', Sparkles],
            ['focus', 'Focus AI', Activity],
            ['glossary', 'Glossary', BookMarked],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`py-1.5 px-1 rounded-xl text-[10px] font-semibold flex flex-col items-center gap-0.5 transition cursor-pointer ${
              tab === id
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </nav>

      {/* Scrollable Inner Panel */}
      <main className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {tab === 'lens' && (
          <>
            {scan?.report && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 flex items-center justify-between text-[11px]">
                <span className="text-slate-300">
                  {scan.report.wordCount}w • ~{scan.report.estimatedMinutes}m
                </span>
                <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 font-medium">
                  Grade {scan.report.fleschKincaidGrade} ({scan.report.difficulty})
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              {(Object.keys(READING_PRESETS) as PresetId[]).map((id) => {
                const p = READING_PRESETS[id];
                const active = profile.id === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => void applyProfileToTab(p)}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                      active
                        ? 'bg-indigo-500/20 border-indigo-400/60 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold">{p.name}</div>
                    <div className="text-[10px] text-slate-400 line-clamp-1">{p.description}</div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-3 space-y-2.5 text-xs">
              <label className="flex items-center justify-between cursor-pointer">
                <span>Bionic Fixation Anchors</span>
                <input
                  type="checkbox"
                  checked={profile.bionicEnabled}
                  onChange={(e) =>
                    void applyProfileToTab({ ...profile, bionicEnabled: e.target.checked })
                  }
                  className="accent-indigo-500 h-4 w-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span>Focus Reading Ruler</span>
                <input
                  type="checkbox"
                  checked={profile.focusRulerEnabled}
                  onChange={(e) =>
                    void applyProfileToTab({ ...profile, focusRulerEnabled: e.target.checked })
                  }
                  className="accent-indigo-500 h-4 w-4 cursor-pointer"
                />
              </label>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Line Spacing</span>
                  <span>{profile.lineHeight.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={1.4}
                  max={2.3}
                  step={0.05}
                  value={profile.lineHeight}
                  onChange={(e) =>
                    void applyProfileToTab({ ...profile, lineHeight: Number(e.target.value) })
                  }
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">Irlen Anti-Glare Tint</div>
                <div className="flex items-center gap-2">
                  {TINTS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      title={t.label}
                      onClick={() => void applyProfileToTab({ ...profile, tint: t.id })}
                      className={`h-7 w-7 rounded-full border-2 cursor-pointer ${t.swatch} ${
                        profile.tint === t.id ? 'ring-2 ring-indigo-400 scale-105' : ''
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void resetTab()}
                className="w-full py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore Original Webpage
              </button>
            </div>
          </>
        )}

        {tab === 'ai' && (
          <div className="space-y-3">
            {/* Audio TTS Bar */}
            {speech.supported && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {!speech.isSpeaking ? (
                    <button
                      type="button"
                      onClick={() =>
                        speech.play(activeAiResult?.output ?? scan?.excerpt ?? 'Scan a webpage first.')
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" /> Listen
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={speech.isPaused ? speech.resume : speech.pause}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/20 text-cyan-300 cursor-pointer"
                      >
                        {speech.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        {speech.isPaused ? 'Resume' : 'Pause'}
                      </button>
                      <button
                        type="button"
                        onClick={speech.stop}
                        className="p-1.5 rounded-lg text-rose-400 bg-rose-500/15 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const speeds = [0.85, 1.0, 1.2, 1.4];
                    speech.setRate(speeds[(speeds.indexOf(speech.rate) + 1) % speeds.length] ?? 1.0);
                  }}
                  className="px-2 py-1 rounded-lg text-[11px] font-mono bg-slate-950 border border-slate-800 text-slate-300 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3 inline mr-1" />
                  {speech.rate}x
                </button>
              </div>
            )}

            {/* Mode Buttons + Per-Tab Cache */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['plain', 'Plain'],
                  ['bullets', '3 Bullets'],
                  ['analogy', 'Analogy'],
                ] as const
              ).map(([mId, label]) => (
                <button
                  key={mId}
                  type="button"
                  onClick={() => void runAiSimplify(mId, false)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                    aiMode === mId && activeAiResult
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span>{label}</span>
                  {aiCache[`${excerptKey}::${mId}`] && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  )}
                </button>
              ))}
            </div>

            {/* Active Result or Prompt */}
            {aiLoading ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 text-center space-y-2">
                <Sparkles className="w-5 h-5 text-indigo-400 mx-auto animate-spin" />
                <p className="text-xs text-slate-300">Simplifying webpage excerpt...</p>
              </div>
            ) : activeAiResult ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span
                    className={`px-2 py-0.5 rounded-full border ${
                      activeAiResult.source === 'gemini'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-200 border-amber-500/30'
                    }`}
                  >
                    {activeAiResult.source === 'gemini'
                      ? `Gemini (${activeAiResult.model})`
                      : `Offline (${activeAiResult.model})`}
                  </span>
                  <button
                    type="button"
                    onClick={() => void runAiSimplify(aiMode, true)}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>
                <div className="text-xs text-slate-100 leading-relaxed whitespace-pre-line">
                  {activeAiResult.output}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void runAiSimplify(aiMode, false)}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow cursor-pointer"
              >
                Simplify This Webpage Excerpt
              </button>
            )}

            {/* Optional Direct Gemini API Key Setting */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowKeyBox((v) => !v)}
                className="text-[11px] text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <KeyRound className="w-3 h-3" />
                {savedKey ? 'Gemini Key Saved (Local)' : 'Optional: Add Gemini API Key'}
              </button>
              {showKeyBox && (
                <input
                  type="password"
                  value={savedKey}
                  onChange={(e) => saveGeminiKey(e.target.value)}
                  placeholder="Paste free Gemini API key (stored locally)"
                  className="mt-2 w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              )}
            </div>
          </div>
        )}

        {tab === 'focus' && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2.5 flex items-start gap-2 text-[11px] text-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>100% On-Device MediaPipe FaceLandmarker. Zero video leaves your browser.</span>
            </div>

            {tracker.mode === 'webcam' ? (
              <div className="space-y-2">
                <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-black aspect-[4/3]">
                  <video
                    ref={tracker.videoRef}
                    muted
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/70 text-white flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        tracker.faceDetected ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    {tracker.faceDetected ? `Locked • EAR ${tracker.liveEar}` : 'Looking Away'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={tracker.stopWebcam}
                  className="w-full py-2 rounded-xl text-xs font-semibold bg-rose-500/20 text-rose-200 border border-rose-500/40 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CameraOff className="w-3.5 h-3.5" /> Stop Webcam
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={tracker.initializing}
                onClick={() => void tracker.startWebcam()}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {tracker.initializing ? 'Loading MediaPipe...' : 'Enable Webcam Fatigue Tracker'}
              </button>
            )}

            {tracker.cameraError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-2.5 space-y-2 text-[11px] text-rose-200">
                <p>{tracker.cameraError}</p>
                {tracker.needsTabPermission && (
                  <button
                    type="button"
                    onClick={() =>
                      void browser.tabs.create({ url: browser.runtime.getURL('/sidepanel.html') })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" /> Grant Camera Permission in Tab
                  </button>
                )}
              </div>
            )}

            {/* Battery Meter */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Cognitive Battery</span>
                <span className="font-bold text-white capitalize">
                  {tracker.assessment.cognitiveBattery}% ({tracker.assessment.state.replace('_', ' ')})
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${batteryColor}`}
                  style={{ width: `${tracker.assessment.cognitiveBattery}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] text-center">
                <div className="rounded-lg bg-slate-950 p-1.5 border border-slate-800">
                  <div className="text-slate-400">Blinks</div>
                  <div className="font-semibold">{tracker.telemetry.blinkRatePerMin}/m</div>
                </div>
                <div className="rounded-lg bg-slate-950 p-1.5 border border-slate-800">
                  <div className="text-slate-400">Squint</div>
                  <div className="font-semibold">
                    {Math.round(tracker.telemetry.squintRatio * 100)}%
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950 p-1.5 border border-slate-800">
                  <div className="text-slate-400">Drift</div>
                  <div className="font-semibold">{tracker.telemetry.headDriftDeg}°</div>
                </div>
              </div>
            </div>

            <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2 cursor-pointer">
              <span className="text-xs font-medium">Auto-Adapt Active Webpage</span>
              <input
                type="checkbox"
                checked={autoAdaptPage}
                onChange={(e) => setAutoAdaptPage(e.target.checked)}
                className="accent-indigo-500 h-4 w-4 cursor-pointer"
              />
            </label>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => tracker.applySimulationPreset('optimal')}
                className="py-1.5 rounded-lg text-[11px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-pointer"
              >
                Fresh
              </button>
              <button
                type="button"
                onClick={() => tracker.applySimulationPreset('mild')}
                className="py-1.5 rounded-lg text-[11px] bg-amber-500/15 text-amber-300 border border-amber-500/30 cursor-pointer"
              >
                Strain
              </button>
              <button
                type="button"
                onClick={() => tracker.applySimulationPreset('overload')}
                className="py-1.5 rounded-lg text-[11px] bg-rose-500/15 text-rose-300 border border-rose-500/30 cursor-pointer"
              >
                Overload
              </button>
            </div>
          </div>
        )}

        {tab === 'glossary' && (
          <div className="space-y-3">
            {selectedJargon && (
              <div className="rounded-xl bg-indigo-500/15 border border-indigo-400/40 p-3 space-y-2 text-xs">
                <div className="font-bold text-white">{selectedJargon.word}</div>
                <p className="text-slate-200 leading-relaxed">
                  {jargonAiNote ?? selectedJargon.plainMeaning}
                </p>
                <button
                  type="button"
                  disabled={jargonLoading}
                  onClick={() => void handleExplainJargonAi()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  {jargonLoading ? 'Asking AI...' : 'Explain Deeper with AI'}
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {(scan?.report?.jargonHits ?? []).map((hit) => (
                <button
                  key={hit.word}
                  type="button"
                  onClick={() => {
                    setSelectedJargon(hit);
                    setJargonAiNote(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer ${
                    selectedJargon?.word === hit.word
                      ? 'bg-indigo-600 text-white border-indigo-400'
                      : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-indigo-400/50'
                  }`}
                >
                  {hit.word}
                </button>
              ))}
              {(!scan?.report || scan.report.jargonHits.length === 0) && (
                <p className="text-xs text-slate-400">
                  No complex jargon found on this page—click Refresh after opening an article.
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
