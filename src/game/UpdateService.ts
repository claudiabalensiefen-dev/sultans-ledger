export const GITHUB_RELEASE_API_URL =
  'https://api.github.com/repos/claudiabalensiefen-dev/sultans-ledger/releases/tags/latest-apk';

export const DEFAULT_APK_DOWNLOAD_URL =
  'https://github.com/claudiabalensiefen-dev/sultans-ledger/releases/download/latest-apk/the-sultans-ledger-night1.apk';

const CHECK_THROTTLE_MS = 60_000;
const REQUEST_TIMEOUT_MS = 8_000;

export type UpdateStatus = 'idle' | 'checking' | 'available' | 'current' | 'offline';

export interface ReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

export interface ReleaseMetadata {
  buildSha: string | null;
  buildNumber: number | null;
}

export interface UpdateSnapshot {
  status: UpdateStatus;
  localBuildNumber: number;
  remoteBuildNumber: number | null;
  downloadUrl: string;
  lastCheckedAt: number;
}

type UpdateListener = (snapshot: UpdateSnapshot) => void;

export function parseReleaseMetadata(body: string): ReleaseMetadata {
  if (!body) {
    return { buildSha: null, buildNumber: null };
  }

  const shaMatch = body.match(/build_sha=([0-9a-f]{7,40})/i);
  const numMatch = body.match(/build_number=(\d+)/i);

  const buildSha = shaMatch ? shaMatch[1].toLowerCase() : null;
  const parsedNum = numMatch ? Number.parseInt(numMatch[1], 10) : NaN;
  const buildNumber = Number.isFinite(parsedNum) && parsedNum > 0 ? parsedNum : null;

  return { buildSha, buildNumber };
}

export function extractApkDownloadUrl(assets?: ReleaseAsset[]): string {
  if (!Array.isArray(assets)) {
    return DEFAULT_APK_DOWNLOAD_URL;
  }

  const apk = assets.find(
    (asset) =>
      typeof asset?.browser_download_url === 'string' &&
      asset.browser_download_url.startsWith('https://') &&
      ((typeof asset.name === 'string' && asset.name.toLowerCase().endsWith('.apk')) ||
        asset.browser_download_url.toLowerCase().endsWith('.apk')),
  );

  return apk?.browser_download_url ?? DEFAULT_APK_DOWNLOAD_URL;
}

export function isRemoteUpdateNewer(
  localSha: string,
  localBuildNumber: number,
  remoteSha: string | null,
  remoteBuildNumber: number | null,
): boolean {
  if (remoteBuildNumber !== null && localBuildNumber > 0) {
    return remoteBuildNumber > localBuildNumber;
  }

  const normalizedLocal = localSha.trim().toLowerCase();
  const normalizedRemote = remoteSha?.trim().toLowerCase() ?? '';
  if (normalizedRemote && normalizedLocal && normalizedLocal !== 'local-dev') {
    const matchesSame =
      normalizedLocal === normalizedRemote ||
      normalizedLocal.startsWith(normalizedRemote) ||
      normalizedRemote.startsWith(normalizedLocal);
    return !matchesSame;
  }

  return false;
}

function getBuildSha(): string {
  return typeof __APP_BUILD_SHA__ === 'string' && __APP_BUILD_SHA__.trim().length > 0
    ? __APP_BUILD_SHA__.trim()
    : 'local-dev';
}

function getBuildNumber(): number {
  return typeof __APP_BUILD_NUMBER__ === 'number' && Number.isFinite(__APP_BUILD_NUMBER__)
    ? __APP_BUILD_NUMBER__
    : 0;
}

function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export class UpdateService {
  private readonly localSha: string;
  private readonly localBuildNumber: number;
  private readonly listeners = new Set<UpdateListener>();
  private inFlight: Promise<UpdateSnapshot> | null = null;
  private snapshot: UpdateSnapshot;

  constructor(localSha = getBuildSha(), localBuildNumber = getBuildNumber()) {
    this.localSha = localSha;
    this.localBuildNumber = localBuildNumber;
    this.snapshot = {
      status: 'idle',
      localBuildNumber,
      remoteBuildNumber: null,
      downloadUrl: DEFAULT_APK_DOWNLOAD_URL,
      lastCheckedAt: 0,
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          void this.checkForUpdate(false);
        }
      });
    }
  }

  getSnapshot(): UpdateSnapshot {
    return { ...this.snapshot };
  }

  subscribe(listener: UpdateListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(patch: Partial<UpdateSnapshot>): UpdateSnapshot {
    this.snapshot = { ...this.snapshot, ...patch };
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
    return snap;
  }

  async checkForUpdate(force = false): Promise<UpdateSnapshot> {
    if (this.inFlight) {
      return this.inFlight;
    }

    const now = Date.now();
    if (!force && this.snapshot.lastCheckedAt > 0 && now - this.snapshot.lastCheckedAt < CHECK_THROTTLE_MS) {
      return this.getSnapshot();
    }

    if (typeof fetch !== 'function') {
      return this.emit({ status: 'offline', lastCheckedAt: now });
    }

    this.emit({ status: 'checking' });

    const run = (async (): Promise<UpdateSnapshot> => {
      const controller = new AbortController();
      const timeoutId = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const res = await fetch(GITHUB_RELEASE_API_URL, {
          method: 'GET',
          headers: { Accept: 'application/vnd.github+json' },
          cache: 'no-store',
          signal: controller.signal,
        });

        if (!res.ok) {
          return this.emit({
            status: 'offline',
            lastCheckedAt: Date.now(),
          });
        }

        const data = (await res.json()) as { body?: string; assets?: ReleaseAsset[] };
        const meta = parseReleaseMetadata(typeof data?.body === 'string' ? data.body : '');
        const downloadUrl = extractApkDownloadUrl(data?.assets);
        const newer = isRemoteUpdateNewer(
          this.localSha,
          this.localBuildNumber,
          meta.buildSha,
          meta.buildNumber,
        );

        return this.emit({
          status: newer ? 'available' : 'current',
          remoteBuildNumber: meta.buildNumber,
          downloadUrl,
          lastCheckedAt: Date.now(),
        });
      } catch (error) {
        console.warn('[UpdateService] GitHub release check failed.', error);
        return this.emit({
          status: 'offline',
          lastCheckedAt: Date.now(),
        });
      } finally {
        globalThis.clearTimeout(timeoutId);
        this.inFlight = null;
      }
    })();

    this.inFlight = run;
    return run;
  }

  openApkDownload(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const url = this.snapshot.downloadUrl || DEFAULT_APK_DOWNLOAD_URL;
    if (isCapacitorNative()) {
      // Capacitor BridgeWebViewClient.shouldOverrideUrlLoading delegates non-app origins to ACTION_VIEW.
      window.location.assign(url);
      return;
    }

    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened && typeof document !== 'undefined') {
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.click();
    }
  }
}

export const updateService = new UpdateService();
