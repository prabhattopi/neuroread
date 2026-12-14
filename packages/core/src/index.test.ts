import { describe, expect, it } from 'vitest';
import { getCoreHealth } from './index';

describe('@neuroread/core health', () => {
  it('reports engine ready status', () => {
    const status = getCoreHealth();
    expect(status.engine).toBe('neuroread-core');
    expect(status.ready).toBe(true);
  });
});
