export interface HealthStatus {
  engine: 'neuroread-core';
  version: string;
  ready: boolean;
}

export function getCoreHealth(): HealthStatus {
  return {
    engine: 'neuroread-core',
    version: '0.1.0',
    ready: true,
  };
}
