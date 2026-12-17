import {
  READING_PRESETS,
  type CognitiveAssessment,
  type CognitiveTelemetryInput,
  type EmpathySimulationOptions,
  type FontFamilyId,
  type PresetId,
  type ReadingProfile,
  type TintId,
} from '@neuroread/core';
import {
  Activity,
  Camera,
  CameraOff,
  Eye,
  Focus,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Type,
} from 'lucide-react';
import type { RefObject } from 'react';
import { FONT_CLASS_MAP, TINT_STYLES } from '../data/samples';
import type { TrackerMode } from '../hooks/useCognitiveTracker';

export type SidebarTab = 'assist' | 'style' | 'focus' | 'empathy';

interface ControlsSidebarProps {
  activeTab: SidebarTab;
  onChangeTab: (tab: SidebarTab) => void;
  profile: ReadingProfile;
  onSelectPreset: (id: PresetId) => void;
  onUpdateProfile: (patch: Partial<ReadingProfile>) => void;
  empathy: EmpathySimulationOptions;
  onUpdateEmpathy: (patch: Partial<EmpathySimulationOptions>) => void;
  // Phase 4 Cognitive Telemetry Props
  videoRef: RefObject<HTMLVideoElement | null>;
  trackerMode: TrackerMode;
  webcamInitializing: boolean;
  cameraError: string | null;
  faceDetected: boolean;
  liveEar: number;
  telemetry: CognitiveTelemetryInput;
  assessment: CognitiveAssessment;
  autoAdapt: boolean;
  onToggleAutoAdapt: (val: boolean) => void;
  onStartWebcam: () => void;
  onStopWebcam: () => void;
  onSimulatePreset: (preset: 'optimal' | 'mild' | 'overload') => void;
  onOpenEyeReset: () => void;
}

export function ControlsSidebar({
  activeTab,
  onChangeTab,
  profile,
  onSelectPreset,
  onUpdateProfile,
  empathy,
  onUpdateEmpathy,
  videoRef,
  trackerMode,
  webcamInitializing,
  cameraError,
  faceDetected,
  liveEar,
  telemetry,
  assessment,
  autoAdapt,
  onToggleAutoAdapt,
  onStartWebcam,
  onStopWebcam,
  onSimulatePreset,
  onOpenEyeReset,
}: ControlsSidebarProps) {
  const batteryColor =
    assessment.state === 'overload'
      ? 'bg-rose-500'
      : assessment.state === 'mild_strain'
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  return (
    <aside className="rounded-2xl border border-slate-800 bg-slate-900/80 flex flex-col lg:h-full overflow-hidden">
      {/* 4 Compact Tabs */}
      <div className="p-1.5 border-b border-slate-800 grid grid-cols-4 gap-1 bg-slate-950/50 shrink-0">
        <button
          type="button"
          onClick={() => onChangeTab('assist')}
          className={`py-2 px-1.5 rounded-xl text-[11px] font-semibold flex flex-col items-center gap-0.5 transition cursor-pointer ${
            activeTab === 'assist'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Profiles
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('style')}
          className={`py-2 px-1.5 rounded-xl text-[11px] font-semibold flex flex-col items-center gap-0.5 transition cursor-pointer ${
            activeTab === 'style'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          Style
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('focus')}
          className={`py-2 px-1.5 rounded-xl text-[11px] font-semibold flex flex-col items-center gap-0.5 transition cursor-pointer ${
            activeTab === 'focus'
              ? 'bg-indigo-600 text-white shadow'
              : trackerMode === 'webcam'
                ? 'text-emerald-300 bg-emerald-500/10'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Focus AI
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('empathy')}
          className={`py-2 px-1.5 rounded-xl text-[11px] font-semibold flex flex-col items-center gap-0.5 transition cursor-pointer ${
            activeTab === 'empathy'
              ? empathy.intensity > 0
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'bg-indigo-600 text-white shadow'
              : empathy.intensity > 0
                ? 'text-amber-300 bg-amber-500/10'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          Empathy
        </button>
      </div>

      {/* Scrollable Inner Panel */}
      <div className="p-4 overflow-y-auto flex-1 space-y-4">
        {activeTab === 'assist' && (
          <>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Accessibility Profiles
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectPreset('standard')}
                  className="text-[11px] text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {(Object.keys(READING_PRESETS) as PresetId[]).map((id) => {
                  const preset = READING_PRESETS[id];
                  const active = profile.id === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectPreset(id)}
                      className={`text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                        active
                          ? 'bg-indigo-500/15 border-indigo-400/60 text-white'
                          : 'bg-slate-950/40 border-slate-800/80 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold">{preset.name}</div>
                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Focus className="w-3.5 h-3.5 text-cyan-400" />
                Cognitive Assists
              </h2>

              <div className="space-y-2.5 text-xs">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-200">Bionic Fixation Anchors</span>
                  <input
                    type="checkbox"
                    checked={profile.bionicEnabled}
                    onChange={(e) => onUpdateProfile({ bionicEnabled: e.target.checked })}
                    className="accent-indigo-500 h-4 w-4 cursor-pointer"
                  />
                </label>

                {profile.bionicEnabled && (
                  <div className="pl-2 border-l-2 border-indigo-500/40 space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Fixation Strength</span>
                      <span>{Math.round(profile.bionicFixation * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={0.65}
                      step={0.05}
                      value={profile.bionicFixation}
                      onChange={(e) =>
                        onUpdateProfile({ bionicFixation: Number(e.target.value) })
                      }
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>
                )}

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-200">Line Focus Ruler (Mouse / ↑↓)</span>
                  <input
                    type="checkbox"
                    checked={profile.focusRulerEnabled}
                    onChange={(e) => onUpdateProfile({ focusRulerEnabled: e.target.checked })}
                    className="accent-indigo-500 h-4 w-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-200">Long-Word Syllable Hints</span>
                  <input
                    type="checkbox"
                    checked={profile.syllableAssist}
                    onChange={(e) => onUpdateProfile({ syllableAssist: e.target.checked })}
                    className="accent-indigo-500 h-4 w-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-200">2-Sentence Micro-Chunking</span>
                  <input
                    type="checkbox"
                    checked={profile.microChunking}
                    onChange={(e) => onUpdateProfile({ microChunking: e.target.checked })}
                    className="accent-indigo-500 h-4 w-4 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </>
        )}

        {activeTab === 'style' && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Typeface
              </label>
              <select
                value={profile.fontFamily}
                onChange={(e) => onUpdateProfile({ fontFamily: e.target.value as FontFamilyId })}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
              >
                {(Object.keys(FONT_CLASS_MAP) as FontFamilyId[]).map((fId) => (
                  <option key={fId} value={fId}>
                    {FONT_CLASS_MAP[fId].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Irlen Anti-Glare Tint ({TINT_STYLES[profile.tint].label})
              </label>
              <div className="flex items-center gap-2.5">
                {(Object.keys(TINT_STYLES) as TintId[]).map((tId) => (
                  <button
                    key={tId}
                    type="button"
                    title={TINT_STYLES[tId].label}
                    onClick={() => onUpdateProfile({ tint: tId })}
                    className={`h-8 w-8 rounded-full border-2 transition cursor-pointer ${
                      TINT_STYLES[tId].swatchClass
                    } ${
                      profile.tint === tId
                        ? 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-slate-900 scale-105'
                        : ''
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Font Size</span>
                  <span className="text-slate-200 font-medium">{profile.fontSizePx}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={28}
                  step={1}
                  value={profile.fontSizePx}
                  onChange={(e) => onUpdateProfile({ fontSizePx: Number(e.target.value) })}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Line Height</span>
                  <span className="text-slate-200 font-medium">
                    {profile.lineHeight.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1.35}
                  max={2.4}
                  step={0.05}
                  value={profile.lineHeight}
                  onChange={(e) => onUpdateProfile({ lineHeight: Number(e.target.value) })}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Letter Spacing</span>
                  <span className="text-slate-200 font-medium">
                    {profile.letterSpacingEm.toFixed(2)}em
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.14}
                  step={0.01}
                  value={profile.letterSpacingEm}
                  onChange={(e) => onUpdateProfile({ letterSpacingEm: Number(e.target.value) })}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Word Spacing</span>
                  <span className="text-slate-200 font-medium">
                    {profile.wordSpacingEm.toFixed(2)}em
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.28}
                  step={0.01}
                  value={profile.wordSpacingEm}
                  onChange={(e) => onUpdateProfile({ wordSpacingEm: Number(e.target.value) })}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {/* Phase 4: On-Device MediaPipe Cognitive Tracker */}
        {activeTab === 'focus' && (
          <div className="space-y-3.5 text-xs">
            {/* Privacy Banner */}
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2.5 flex items-start gap-2 text-[11px] text-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>100% On-Device Vision:</strong> MediaPipe FaceLandmarker runs locally in
                WebAssembly. Zero video ever leaves your device.
              </span>
            </div>

            {/* Webcam Control + Preview */}
            {trackerMode === 'webcam' ? (
              <div className="space-y-2">
                <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-black aspect-[4/3]">
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/70 text-white flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        faceDetected ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    {faceDetected ? `Face Locked • EAR ${liveEar}` : 'Looking Away'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onStopWebcam}
                  className="w-full py-2 rounded-xl text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CameraOff className="w-3.5 h-3.5" /> Stop Webcam Sensor
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={webcamInitializing}
                onClick={onStartWebcam}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white inline-flex items-center justify-center gap-1.5 shadow cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {webcamInitializing
                  ? 'Loading MediaPipe FaceLandmarker...'
                  : 'Enable On-Device Webcam Tracker'}
              </button>
            )}

            {cameraError && (
              <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2">
                {cameraError}
              </p>
            )}

            {/* Cognitive Battery Gauge */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Cognitive Battery</span>
                <span className="font-bold text-white capitalize">
                  {assessment.cognitiveBattery}% ({assessment.state.replace('_', ' ')})
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${batteryColor}`}
                  style={{ width: `${assessment.cognitiveBattery}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="rounded-lg bg-slate-900 p-2 border border-slate-800">
                  <div className="text-slate-400">Blinks / min</div>
                  <div className="font-semibold text-slate-200">{telemetry.blinkRatePerMin}</div>
                </div>
                <div className="rounded-lg bg-slate-900 p-2 border border-slate-800">
                  <div className="text-slate-400">Squint Ratio</div>
                  <div className="font-semibold text-slate-200">
                    {Math.round(telemetry.squintRatio * 100)}%
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900 p-2 border border-slate-800">
                  <div className="text-slate-400">Head Drift</div>
                  <div className="font-semibold text-slate-200">{telemetry.headDriftDeg}°</div>
                </div>
                <div className="rounded-lg bg-slate-900 p-2 border border-slate-800">
                  <div className="text-slate-400">Re-read Loops</div>
                  <div className="font-semibold text-slate-200">{telemetry.reReadScrollLoops}</div>
                </div>
              </div>
            </div>

            {/* Auto-Adapt Toggle */}
            <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-200">Auto-Adapt Reading UI</div>
                <div className="text-[10px] text-slate-400">
                  Widens spacing &amp; enables ruler on strain
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoAdapt}
                onChange={(e) => onToggleAutoAdapt(e.target.checked)}
                className="accent-indigo-500 h-4 w-4 cursor-pointer"
              />
            </label>

            {/* Demo Simulation Presets (Works even without a webcam) */}
            <div className="space-y-1.5 pt-1 border-t border-slate-800">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Simulate Strain (No-Cam Demo)
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSimulatePreset('optimal')}
                  className="py-1.5 rounded-lg text-[11px] font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 cursor-pointer"
                >
                  Fresh
                </button>
                <button
                  type="button"
                  onClick={() => onSimulatePreset('mild')}
                  className="py-1.5 rounded-lg text-[11px] font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 cursor-pointer"
                >
                  Strain
                </button>
                <button
                  type="button"
                  onClick={() => onSimulatePreset('overload')}
                  className="py-1.5 rounded-lg text-[11px] font-medium bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 cursor-pointer"
                >
                  Overload
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenEyeReset}
              className="w-full py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
            >
              Launch 20-20-20 Eye Reset
            </button>
          </div>
        )}

        {activeTab === 'empathy' && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                Visual Stress Simulator
              </h2>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200">
                Demo
              </span>
            </div>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              Experience how dense typography, letter mirroring, and visual crowding fatigue
              learners—then hit <strong>Fix with NeuroRead</strong> in the top bar.
            </p>

            <div className="space-y-3 text-xs pt-1">
              <div>
                <div className="flex justify-between text-[11px] text-amber-200/90 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Sliders className="w-3 h-3" /> Stress Intensity
                  </span>
                  <span>{Math.round(empathy.intensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={empathy.intensity}
                  onChange={(e) => onUpdateEmpathy({ intensity: Number(e.target.value) })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-amber-100/90 cursor-pointer">
                <span>Swap Middle Letters</span>
                <input
                  type="checkbox"
                  checked={empathy.swapMiddleLetters}
                  onChange={(e) => onUpdateEmpathy({ swapMiddleLetters: e.target.checked })}
                  className="accent-amber-400 h-4 w-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-amber-100/90 cursor-pointer">
                <span>Mirror b/d/p/q Pairs</span>
                <input
                  type="checkbox"
                  checked={empathy.mirrorConfusablePairs}
                  onChange={(e) => onUpdateEmpathy({ mirrorConfusablePairs: e.target.checked })}
                  className="accent-amber-400 h-4 w-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-amber-100/90 cursor-pointer">
                <span>Visual Crowding &amp; Jitter</span>
                <input
                  type="checkbox"
                  checked={empathy.visualCrowding}
                  onChange={(e) => onUpdateEmpathy({ visualCrowding: e.target.checked })}
                  className="accent-amber-400 h-4 w-4 cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
