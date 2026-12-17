import { describe, expect, it } from 'vitest';
import { getCoreHealth, READING_PRESETS } from './index';

describe('@neuroread/core health', () => {
  it('reports engine ready status and exposes all 5 reading presets', () => {
    const status = getCoreHealth();
    expect(status.engine).toBe('neuroread-core');
    expect(status.version).toBe('0.2.0');
    expect(status.ready).toBe(true);
    expect(Object.keys(READING_PRESETS)).toHaveLength(5);
  });
});
