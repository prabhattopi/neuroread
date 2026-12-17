import type { FontFamilyId, TintId } from '@neuroread/core';

export interface SampleDocument {
  id: string;
  title: string;
  tag: string;
  content: string;
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'quantum',
    title: 'Quantum Decoherence & Qubits',
    tag: 'Physics • Dense',
    content: `Quantum computing exploits superposition and entanglement to evaluate high-dimensional computational spaces simultaneously. Unlike classical binary bits that remain strictly deterministic, a quantum bit occupies a fragile probabilistic state until external observation collapses its wavefunction.

However, environmental decoherence remains the ubiquitous engineering obstacle preventing large-scale fault-tolerant processors. Even microscopic thermal vibrations or stray electromagnetic fields can perturb phase coherence, introducing stochastic errors faster than error-correction heuristics can mitigate them.

Researchers increasingly synthesize topological qubit architectures to ameliorate these instabilities. By encoding information into non-local braiding properties rather than isolated particles, hardware teams hope to corroborate theoretical thresholds for exponential speedups in molecular simulation and cryptography.`,
  },
  {
    id: 'neuroscience',
    title: 'Neuroplasticity & Reading Load',
    tag: 'Neuroscience • Academic',
    content: `Human reading requires rapid phonological decoding alongside simultaneous orthographic pattern recognition across dense visual fields. For students with dyslexia or attention variability, tight typographic crowding induces visual stress and halation, forcing repeated eye saccade regressions across the same sentence.

Through neuroplasticity, the brain continuously adapts its reading pathways when given structured visual anchors and reduced working-memory strain. Breaking monolithic paragraphs into predictable micro-chunks lowers cognitive load and restores homeostasis between visual fixation speed and semantic comprehension.

Instead of treating accessibility as a static font toggle, adaptive interfaces can monitor subtle behavioral cues—such as sustained squinting or frequent re-read loops—and dynamically widen spacing before cognitive exhaustion sets in.`,
  },
  {
    id: 'fiduciary-ai',
    title: 'Algorithmic Fairness & Law',
    tag: 'Law & Ethics • Technical',
    content: `As algorithmic decision systems become ubiquitous across university admissions, credit scoring, and medical triage, legal scholars debate whether automated platforms owe a fiduciary duty to affected individuals. When opaque neural networks generate ambiguous classifications, citizens struggle to corroborate or challenge outcomes that shape their livelihoods.

A unilateral deployment of uncalibrated models often reflects historical disparities embedded within training datasets. Policymakers propose mandatory algorithmic audits to mitigate disparate impact and ensure immutable audit trails for high-stakes predictions.

Without clear epistemological standards for explainability, institutions risk a sharp dichotomy between rapid computational efficiency and basic procedural fairness.`,
  },
];

export const TINT_STYLES: Record<
  TintId,
  {
    label: string;
    swatchClass: string;
    surfaceClass: string;
    textClass: string;
    mutedClass: string;
    borderClass: string;
    rulerShade: string;
  }
> = {
  none: {
    label: 'Paper White',
    swatchClass: 'bg-white border-slate-300',
    surfaceClass: 'bg-white',
    textClass: 'text-slate-900',
    mutedClass: 'text-slate-500',
    borderClass: 'border-slate-200',
    rulerShade: 'rgba(255, 255, 255, 0.72)',
  },
  cream: {
    label: 'Warm Cream',
    swatchClass: 'bg-[#FDF6E3] border-amber-300',
    surfaceClass: 'bg-[#FDF6E3]',
    textClass: 'text-[#2B261E]',
    mutedClass: 'text-[#6B6252]',
    borderClass: 'border-[#E9DEC2]',
    rulerShade: 'rgba(253, 246, 227, 0.76)',
  },
  mint: {
    label: 'Irlen Mint',
    swatchClass: 'bg-[#EAF4EC] border-emerald-300',
    surfaceClass: 'bg-[#EAF4EC]',
    textClass: 'text-[#1B2A22]',
    mutedClass: 'text-[#4D6457]',
    borderClass: 'border-[#CCE2D1]',
    rulerShade: 'rgba(234, 244, 236, 0.76)',
  },
  sky: {
    label: 'Calm Sky',
    swatchClass: 'bg-[#EBF3FA] border-sky-300',
    surfaceClass: 'bg-[#EBF3FA]',
    textClass: 'text-[#172536]',
    mutedClass: 'text-[#4B617A]',
    borderClass: 'border-[#CBE0F2]',
    rulerShade: 'rgba(235, 243, 250, 0.76)',
  },
  night: {
    label: 'Night Slate',
    swatchClass: 'bg-[#11182B] border-slate-600',
    surfaceClass: 'bg-[#11182B]',
    textClass: 'text-[#E2E8F0]',
    mutedClass: 'text-[#94A3B8]',
    borderClass: 'border-slate-800',
    rulerShade: 'rgba(11, 16, 32, 0.72)',
  },
};

export const FONT_CLASS_MAP: Record<FontFamilyId, { label: string; className: string }> = {
  sans: { label: 'Inter (Clean)', className: 'font-neuro-sans' },
  lexend: { label: 'Lexend (Reading Flow)', className: 'font-neuro-lexend' },
  opendyslexic: { label: 'OpenDyslexic', className: 'font-neuro-opendyslexic' },
  atkinson: { label: 'Atkinson Hyperlegible', className: 'font-neuro-atkinson' },
  mono: { label: 'JetBrains Mono', className: 'font-neuro-mono' },
};
