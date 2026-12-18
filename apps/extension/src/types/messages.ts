import type { ReadingProfile, ReadabilityReport } from '@neuroread/core';

export type ExtensionMessage =
  | { type: 'APPLY_PROFILE'; profile: ReadingProfile }
  | { type: 'RESET_PAGE' }
  | { type: 'SCAN_PAGE' };

export interface ScanPageResponse {
  ok: boolean;
  title: string;
  url: string;
  excerpt: string;
  fromSelection: boolean;
  report: ReadabilityReport | null;
}
