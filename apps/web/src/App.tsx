import {
  analyzeReadability,
  READING_PRESETS,
  type EmpathySimulationOptions,
  type PresetId,
  type ReadingProfile,
} from '@neuroread/core';
import { useEffect, useMemo, useState } from 'react';
import { ControlsSidebar, type SidebarTab } from './components/ControlsSidebar';
import { ExtensionModal } from './components/ExtensionModal';
import { EyeResetModal } from './components/EyeResetModal';
import { HeaderBar } from './components/HeaderBar';
import { ReaderCanvas } from './components/ReaderCanvas';
import { TextInputModal } from './components/TextInputModal';
import { SAMPLE_DOCUMENTS } from './data/samples';
import { useCognitiveTracker } from './hooks/useCognitiveTracker';

export default function App() {
  const [activeSampleId, setActiveSampleId] = useState<string>(SAMPLE_DOCUMENTS[0]!.id);
  const [text, setText] = useState<string>(SAMPLE_DOCUMENTS[0]!.content);
  const [profile, setProfile] = useState<ReadingProfile>(READING_PRESETS.night_calm);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('assist');
  const [autoAdapt, setAutoAdapt] = useState<boolean>(true);
  const [autoAdaptedNotice, setAutoAdaptedNotice] = useState<boolean>(false);
  const [empathy, setEmpathy] = useState<EmpathySimulationOptions>({
    intensity: 0,
    swapMiddleLetters: true,
    mirrorConfusablePairs: true,
    visualCrowding: true,
  });
  const [inputModalOpen, setInputModalOpen] = useState(false);
  const [extensionModalOpen, setExtensionModalOpen] = useState(false);
  const [eyeResetOpen, setEyeResetOpen] = useState(false);

  const tracker = useCognitiveTracker();
  const readability = useMemo(() => analyzeReadability(text), [text]);

  // Auto-adapt reading typography cleanly when fatigue crosses into mild_strain or overload
  useEffect(() => {
    if (!autoAdapt || tracker.assessment.state === 'optimal') {
      setAutoAdaptedNotice(false);
      return;
    }

    const rec = tracker.assessment.recommendation;
    setProfile((prev) => ({
      ...prev,
      lineHeight: Math.max(prev.lineHeight, rec.lineHeight),
      letterSpacingEm: Math.max(prev.letterSpacingEm, rec.letterSpacingEm),
      focusRulerEnabled: prev.focusRulerEnabled || rec.enableFocusRuler,
      bionicEnabled: prev.bionicEnabled || rec.enableBionic,
      microChunking: prev.microChunking || rec.enableMicroChunking,
    }));
    setAutoAdaptedNotice(true);
  }, [autoAdapt, tracker.assessment]);

  const handleSelectSample = (id: string) => {
    const found = SAMPLE_DOCUMENTS.find((d) => d.id === id);
    if (!found) return;
    setActiveSampleId(found.id);
    setText(found.content);
  };

  const handleSelectPreset = (id: PresetId) => {
    setProfile(READING_PRESETS[id]);
  };

  const handleUpdateProfile = (patch: Partial<ReadingProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateEmpathy = (patch: Partial<EmpathySimulationOptions>) => {
    setEmpathy((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleEmpathy = () => {
    setEmpathy((prev) => ({
      ...prev,
      intensity: prev.intensity > 0 ? 0 : 0.8,
    }));
  };

  const handleApplyNeuroFix = () => {
    setEmpathy((prev) => ({ ...prev, intensity: 0 }));
    setProfile(READING_PRESETS.dyslexia_comfort);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#0B1020] text-slate-100">
      <HeaderBar
        activeSampleId={activeSampleId}
        onSelectSample={handleSelectSample}
        onOpenInputModal={() => setInputModalOpen(true)}
        onOpenExtensionModal={() => setExtensionModalOpen(true)}
        readability={readability}
        assessment={tracker.assessment}
        webcamActive={tracker.mode === 'webcam'}
        onOpenFocusTab={() => setSidebarTab('focus')}
        empathyActive={empathy.intensity > 0}
        onToggleEmpathy={handleToggleEmpathy}
        onApplyNeuroFix={handleApplyNeuroFix}
      />

      <main className="flex-1 min-h-0 max-w-[1440px] w-full mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 xl:col-span-3 lg:h-full lg:min-h-0">
          <ControlsSidebar
            activeTab={sidebarTab}
            onChangeTab={setSidebarTab}
            profile={profile}
            onSelectPreset={handleSelectPreset}
            onUpdateProfile={handleUpdateProfile}
            empathy={empathy}
            onUpdateEmpathy={handleUpdateEmpathy}
            videoRef={tracker.videoRef}
            trackerMode={tracker.mode}
            webcamInitializing={tracker.initializing}
            cameraError={tracker.cameraError}
            faceDetected={tracker.faceDetected}
            liveEar={tracker.liveEar}
            telemetry={tracker.telemetry}
            assessment={tracker.assessment}
            autoAdapt={autoAdapt}
            onToggleAutoAdapt={setAutoAdapt}
            onStartWebcam={tracker.startWebcam}
            onStopWebcam={tracker.stopWebcam}
            onSimulatePreset={tracker.applySimulationPreset}
            onOpenEyeReset={() => setEyeResetOpen(true)}
          />
        </div>

        <div className="lg:col-span-8 xl:col-span-9 lg:h-full lg:min-h-0">
          <ReaderCanvas
            text={text}
            profile={profile}
            empathy={empathy}
            jargonHits={readability.jargonHits}
            assessment={tracker.assessment}
            autoAdaptedNotice={autoAdaptedNotice}
            onApplyNeuroFix={handleApplyNeuroFix}
            onReReadDetected={tracker.recordReReadLoop}
            onOpenEyeReset={() => setEyeResetOpen(true)}
            onReplaceText={(newText) => {
              setActiveSampleId('simplified');
              setText(newText);
            }}
          />
        </div>
      </main>

      {inputModalOpen && (
        <TextInputModal
          isOpen={inputModalOpen}
          initialText={text}
          onClose={() => setInputModalOpen(false)}
          onApplyText={(newText) => {
            setActiveSampleId('custom');
            setText(newText);
          }}
        />
      )}

      <ExtensionModal
        isOpen={extensionModalOpen}
        onClose={() => setExtensionModalOpen(false)}
      />

      <EyeResetModal
        isOpen={eyeResetOpen}
        onClose={() => setEyeResetOpen(false)}
        onCompleteReset={tracker.resetFrictionCounters}
      />
    </div>
  );
}
