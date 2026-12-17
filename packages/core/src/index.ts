export * from './types';
export * from './bionic';
export * from './readability';
export * from './fatigue';
export * from './simulator';
export * from './presets';

export interface HealthStatus {
  engine: 'neuroread-core';
  version: string;
  ready: boolean;
}

export function getCoreHealth(): HealthStatus {
  return {
    engine: 'neuroread-core',
    version: '0.2.0',
    ready: true,
  };
}
