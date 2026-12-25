import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { resolve, relative, sep, extname, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { stampBuildMetadata } from "./version.mjs";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const python = fileURLToPath(new URL("./zip-static.py", import.meta.url));
const localReference = (value) => {
  if (/^(?:https?:|data:|#|javascript:)/i.test(value)) return null;
  const clean = value.split(/[?#]/, 1)[0];
  return clean || null;
};
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

function argsFrom(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!key?.startsWith("--") || value === undefined)
      throw new Error(
        "Usage: package-static.mjs --source DIR --out DIR --sha SHA --run-url URL --built-at ISO --milestone MNN",
      );
    result[key.slice(2)] = value;
  }
  return result;
}

async function filesUnder(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await filesUnder(path)));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

function references(source) {
  const found = new Set();
  const patterns = [
    /(?:src|href)=["']([^"']+)["']/gi,
    /(?:from\s*|import\s*\(|import\s*)["']([^"']+)["']/g,
    /(?:url\s*\(\s*["']?)([^\s"')]+)["']?\s*\)/gi,
    /["']((?:\.?\/?assets\/)[^"']+)["']/g,
  ];
  for (const pattern of patterns)
    for (const match of source.matchAll(pattern)) {
      const path = localReference(match[1]);
      if (path) found.add(path);
    }
  return [...found];
}

function resolveAsset(sourcePath, reference) {
  const normalized = reference.replace(/^\//, "");
  const path = reference.startsWith("/")
    ? posix.normalize(normalized)
    : posix.normalize(posix.join(posix.dirname(sourcePath), normalized));
  if (path.startsWith("../") || path.includes("/../"))
    throw new Error(
      `Static builder asset escapes its output root: ${reference}`,
    );
  return path;
}

async function collectBuilderFiles(sourceDir) {
  const source = resolve(sourceDir);
  const htmlPath = resolve(source, "builder.html");
  const html = await readFile(htmlPath, "utf8");
  const all = new Set(
    (await filesUnder(source)).map((path) =>
      relative(source, path).replaceAll(sep, "/"),
    ),
  );
  const selected = new Set(["builder.html"]);
  const queue = references(html).map((reference) =>
    resolveAsset("builder.html", reference),
  );
  while (queue.length) {
    const path = queue.pop();
    if (!path || selected.has(path)) continue;
    if (path.endsWith(".map"))
      throw new Error(`Source map must not ship: ${path}`);
    if (!all.has(path)) {
      if (path === "favicon.svg" && all.has(path)) continue;
      throw new Error(
        `Referenced builder asset is missing from Vite output: ${path}`,
      );
    }
    selected.add(path);
    const extension = extname(path).toLowerCase();
    if ([".js", ".css", ".html", ".svg"].includes(extension)) {
      const text = await readFile(resolve(source, path), "utf8");
      for (const reference of references(text)) {
        const dependency = resolveAsset(path, reference);
        if (all.has(dependency) && !selected.has(dependency))
          queue.push(dependency);
      }
    }
  }
  return [...selected].sort();
}

export async function packageStatic({
  source,
  out,
  sha,
  runUrl,
  milestone,
  now = new Date(),
}) {
  if (!/^[0-9a-f]{40}$/i.test(sha))
    throw new Error("--sha must be a full commit SHA");
  const date = now.toISOString().slice(0, 10).replaceAll("-", "");
  const output = resolve(out);
  const sourceDir = resolve(source);
  await rm(output, { recursive: true, force: true });
  await mkdir(resolve(output, "site"), { recursive: true });
  const paths = await collectBuilderFiles(sourceDir);
  for (const path of paths)
    await cp(resolve(sourceDir, path), resolve(output, "site", path));
  const build = stampBuildMetadata(
    {
      sha: sha.toLowerCase(),
      builtAt: now.toISOString(),
      verifyRun: runUrl,
      gates: { verify: "success" },
    },
    { milestone, date, sha: sha.toLowerCase() },
  );
  await writeFile(
    resolve(output, "site/build.json"),
    `${JSON.stringify(build, null, 2)}\n`,
  );
  const fileManifest = [];
  for (const path of [...paths, "build.json"].sort()) {
    const bytes = await readFile(resolve(output, "site", path));
    fileManifest.push({ path, size: bytes.byteLength, sha256: hash(bytes) });
  }
  const zipPath = resolve(output, "build.zip");
  const zip = spawnSync(
    "python3",
    [python, "--source", resolve(output, "site"), "--out", zipPath],
    {
      encoding: "utf8",
    },
  );
  if (zip.status !== 0) throw new Error(zip.stderr || "zip-static.py failed");
  const zipSha256 = hash(await readFile(zipPath));
  const manifest = {
    schemaVersion: 1,
    sourceSha: sha.toLowerCase(),
    buildZip: {
      path: "build.zip",
      size: (await readFile(zipPath)).byteLength,
      sha256: zipSha256,
    },
    files: fileManifest,
  };
  await writeFile(
    resolve(output, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  await writeFile(
    resolve(output, "build.json"),
    `${JSON.stringify(build, null, 2)}\n`,
  );
  return { build, manifest, pathCount: fileManifest.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const options = argsFrom(process.argv.slice(2));
  const builtAt = options["built-at"]
    ? new Date(options["built-at"])
    : new Date();
  if (!Number.isFinite(builtAt.getTime()))
    throw new Error("--built-at must be a valid ISO timestamp");
  const summary = await packageStatic({
    source: resolve(root, options.source),
    out: resolve(root, options.out),
    sha: options.sha,
    runUrl: options["run-url"],
    milestone: options.milestone,
    now: builtAt,
  });
  console.log(
    JSON.stringify({
      version: summary.build.version,
      files: summary.pathCount,
      sha256: summary.manifest.buildZip.sha256,
    }),
  );
}
