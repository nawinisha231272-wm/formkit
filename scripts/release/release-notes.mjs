async function apiJson(url, token, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "x-github-api-version": "2022-11-28",
    },
  });
  if (!response.ok)
    throw new Error(`GitHub API returned ${response.status} for ${url}`);
  return response.json();
}

export async function releaseNotes({
  owner,
  repo,
  baseSha,
  headSha,
  token,
  fetchImpl = fetch,
}) {
  if (!baseSha || !headSha) throw new Error("baseSha and headSha are required");
  const compare = await apiJson(
    `https://api.github.com/repos/${owner}/${repo}/compare/${baseSha}...${headSha}`,
    token,
    fetchImpl,
  );
  const commitLines = (compare.commits ?? []).map(
    (entry) => entry.commit.message.split("\n", 1)[0],
  );
  const prIds = [
    ...new Set(
      commitLines.flatMap((line) =>
        [...line.matchAll(/(?:#|pull\/)(\d+)/g)].map((match) =>
          Number(match[1]),
        ),
      ),
    ),
  ];
  const merged = [];
  for (const number of prIds) {
    const pull = await apiJson(
      `https://api.github.com/repos/${owner}/${repo}/pulls/${number}`,
      token,
      fetchImpl,
    );
    if (pull.merged_at && pull.base?.ref === "next")
      merged.push({ number, title: pull.title, url: pull.html_url });
  }
  const lines = [
    `# Dev release notes`,
    "",
    `Range: \`${baseSha.slice(0, 7)}..${headSha.slice(0, 7)}\``,
    "",
    "## Merged pull requests",
  ];
  if (merged.length)
    lines.push(
      ...merged.map((pull) => `- [#${pull.number} ${pull.title}](${pull.url})`),
    );
  else lines.push("- No merged PR references found in this range.");
  const unlinked = commitLines.filter((line) => !/(?:#|pull\/)\d+/.test(line));
  const changeNotes = [];
  for (const file of (compare.files ?? []).filter((entry) =>
    /^\.changeset\/[^/]+\.md$/.test(entry.filename),
  )) {
    const path = file.filename.split("/").map(encodeURIComponent).join("/");
    const detail = await apiJson(
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${headSha}`,
      token,
      fetchImpl,
    );
    const content = Buffer.from(detail.content ?? "", "base64").toString(
      "utf8",
    );
    const body = content
      .split(/^---\s*$/m)
      .slice(2)
      .join("---")
      .trim();
    if (body) changeNotes.push(body);
  }
  if (changeNotes.length)
    lines.push(
      "",
      "## Changeset notes",
      ...changeNotes.map((note) => `- ${note.replaceAll("\n", " ")}`),
    );
  if (unlinked.length) {
    lines.push("", "## Other commits", ...unlinked.map((line) => `- ${line}`));
  }
  return `${lines.join("\n")}\n`;
}

if (process.argv[1]?.endsWith("release-notes.mjs")) {
  const [baseSha, headSha] = process.argv.slice(2);
  const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
  const notes = await releaseNotes({
    owner,
    repo,
    baseSha,
    headSha,
    token: process.env.GITHUB_TOKEN ?? "",
  });
  process.stdout.write(notes);
}
