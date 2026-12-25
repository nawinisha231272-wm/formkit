export function releaseVersion({ milestone, date, sha }) {
  const match = /^M(\d{2})([a-z]?)$/i.exec(milestone);
  if (!match) throw new Error(`Invalid milestone label: ${milestone}`);
  if (!/^\d{8}$/.test(date)) throw new Error(`Invalid UTC date: ${date}`);
  if (!/^[0-9a-f]{40}$/i.test(sha))
    throw new Error("A full commit SHA is required");
  const minor = Number(match[1]);
  const suffix = (match[2] ?? "").toLowerCase();
  const label = `m${String(minor).padStart(2, "0")}${suffix}`;
  return `0.${minor}.0-${label}-dev-${date}+${sha.slice(0, 7).toLowerCase()}`;
}

export function stampBuildMetadata(build, { milestone, date, sha }) {
  if (build.sha !== sha)
    throw new Error(
      "Build metadata SHA does not match the selected source SHA",
    );
  return { ...build, version: releaseVersion({ milestone, date, sha }) };
}
