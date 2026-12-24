// Is the hub's firmware older or newer than the app's own copy? (D-029 point 10)
import type { HubUpdate } from "../../shared/hub";

function numbers(version: unknown): number[] | null {
  return typeof version === "string" && /^\d+(\.\d+)*$/.test(version) ? version.split(".").map(Number) : null;
}

export function compareVersions(hub: unknown, app: unknown): HubUpdate {
  const a = numbers(hub);
  const b = numbers(app);
  if (!a || !b) return "unknown";
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference) return difference > 0 ? "hub-newer" : "hub-older";
  }
  return "same";
}

/** The version in hub-version.json, or null. */
export function versionIn(json: string): string | null {
  try {
    const { version } = JSON.parse(json) as { version?: unknown };
    return typeof version === "string" ? version : null;
  } catch {
    return null;
  }
}

/** The newest app on GitHub Releases, if it is newer than this one. The compiler packs are releases too, so only tags like "v1.2.0" count. */
export function newestVersion(releases: unknown, current: string): string | null {
  let newest: string | null = null;
  for (const { tag_name: tag, draft, prerelease } of Array.isArray(releases) ? releases : []) {
    if (draft || prerelease || !/^v\d+(\.\d+)*$/.test(String(tag))) continue;
    const version = String(tag).slice(1);
    if (compareVersions(version, newest ?? current) === "hub-newer") newest = version;
  }
  return newest;
}
