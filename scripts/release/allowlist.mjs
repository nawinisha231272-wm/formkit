export const RELEASE_ALLOWLIST = Object.freeze([
  /^\.github\/workflows\/(?:ci|dev-release)\.yml$/,
  /^scripts\/release\//,
  /^docs\/release\//,
]);

export function disallowedReleasePaths(paths) {
  return [...new Set(paths)].filter(
    (path) => !RELEASE_ALLOWLIST.some((pattern) => pattern.test(path)),
  );
}

export function assertReleaseAllowlist(paths) {
  const disallowed = disallowedReleasePaths(paths);
  if (disallowed.length)
    throw new Error(
      `Infrastructure-only release change contains disallowed paths:\n${disallowed.map((path) => `- ${path}`).join("\n")}`,
    );
}
