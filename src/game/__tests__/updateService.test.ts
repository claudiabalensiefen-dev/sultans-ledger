import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_APK_DOWNLOAD_URL,
  UpdateService,
  extractApkDownloadUrl,
  isRemoteUpdateNewer,
  parseReleaseMetadata,
} from '../UpdateService';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('UpdateService helpers', () => {
  it('parses build_sha and build_number from release notes', () => {
    const notes = 'Automated debug APK build from night1.\n\nbuild_sha=085b91106d332afbfe8b03cb0a7bd914fb79a75a\nbuild_number=14';
    expect(parseReleaseMetadata(notes)).toEqual({
      buildSha: '085b91106d332afbfe8b03cb0a7bd914fb79a75a',
      buildNumber: 14,
    });
    expect(parseReleaseMetadata('')).toEqual({ buildSha: null, buildNumber: null });
    expect(parseReleaseMetadata('no metadata here')).toEqual({ buildSha: null, buildNumber: null });
  });

  it('compares build numbers first and falls back to SHA when localBuildNumber is 0', () => {
    expect(isRemoteUpdateNewer('abc1234', 10, 'abc1234', 11)).toBe(true);
    expect(isRemoteUpdateNewer('abc1234', 10, 'def5678', 10)).toBe(false);
    expect(isRemoteUpdateNewer('abc1234', 10, 'def5678', 9)).toBe(false);

    expect(isRemoteUpdateNewer('085b91106d', 0, 'abcdef1234', null)).toBe(true);
    expect(isRemoteUpdateNewer('085b91106d', 0, '085b91106d332af', null)).toBe(false);
    expect(isRemoteUpdateNewer('local-dev', 0, 'abcdef1234', 5)).toBe(false);
  });

  it('extracts .apk browser_download_url or falls back to default', () => {
    expect(extractApkDownloadUrl(undefined)).toBe(DEFAULT_APK_DOWNLOAD_URL);
    expect(extractApkDownloadUrl([{ name: 'notes.txt', browser_download_url: 'https://example.com/notes.txt' }])).toBe(
      DEFAULT_APK_DOWNLOAD_URL,
    );
    expect(
      extractApkDownloadUrl([
        {
          name: 'the-sultans-ledger-night1.apk',
          browser_download_url: 'https://github.com/org/repo/releases/download/latest-apk/game.apk',
        },
      ]),
    ).toBe('https://github.com/org/repo/releases/download/latest-apk/game.apk');
  });
});

describe('UpdateService.checkForUpdate', () => {
  it('detects available, current, and offline states cleanly', async () => {
    const newerFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          body: 'build_sha=deadbeef123456\nbuild_number=7',
          assets: [
            {
              name: 'the-sultans-ledger-night1.apk',
              browser_download_url: 'https://github.com/org/repo/releases/download/latest-apk/new.apk',
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const svc = new UpdateService('085b911', 5);
    const available = await svc.checkForUpdate(true);
    expect(newerFetch).toHaveBeenCalledTimes(1);
    expect(available.status).toBe('available');
    expect(available.remoteBuildNumber).toBe(7);
    expect(available.downloadUrl).toBe('https://github.com/org/repo/releases/download/latest-apk/new.apk');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          body: 'build_sha=085b911\nbuild_number=5',
          assets: [],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    const current = await svc.checkForUpdate(true);
    expect(current.status).toBe('current');

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network offline'));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const offline = await svc.checkForUpdate(true);
    expect(offline.status).toBe('offline');
    expect(warnSpy).toHaveBeenCalled();
  });
});
