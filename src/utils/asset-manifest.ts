import type { AssetManifestEntry } from '@/types/asset-manifest';

/** Whether an image may be requested: `pending` until the manifest has loaded. */
export type AssetAvailability = 'available' | 'missing' | 'pending';

/**
 * The manifest key of an asset URL (`boss/portrait/x.png`), or undefined when
 * the URL is not under the asset base, such as a site file or a data URL.
 */
export function assetManifestPath(
  src: string,
  assetBase: string,
): string | undefined {
  if (!assetBase || !src.startsWith(assetBase)) return undefined;
  const path = src.slice(assetBase.length).split(/[?#]/, 1)[0];
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

export interface AssetManifestState {
  assets: Record<string, AssetManifestEntry>;
  loading: boolean;
  error: Error | null;
}

/**
 * Asset URLs are built from naming patterns, so the published manifest is what
 * says whether a file exists. URLs outside the asset base are always tried, and
 * so is everything when the manifest could not be loaded.
 */
export function assetAvailability(
  path: string | undefined,
  manifest: AssetManifestState,
): AssetAvailability {
  if (path === undefined || manifest.error) return 'available';
  if (manifest.loading) return 'pending';
  return Object.hasOwn(manifest.assets, path) ? 'available' : 'missing';
}
