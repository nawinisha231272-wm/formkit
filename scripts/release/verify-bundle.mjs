import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

export async function verifyBundle(directory, expectedSha) {
  const root = resolve(directory);
  const manifest = JSON.parse(
    await readFile(resolve(root, "manifest.json"), "utf8"),
  );
  const build = JSON.parse(await readFile(resolve(root, "build.json"), "utf8"));
  const archive = await readFile(resolve(root, manifest.buildZip.path));
  if (manifest.sourceSha !== expectedSha || build.sha !== expectedSha)
    throw new Error("Bundle source SHA does not match the selected Verify SHA");
  if (hash(archive) !== manifest.buildZip.sha256)
    throw new Error("Build ZIP SHA-256 does not match manifest");
  if (!build.version || !build.verifyRun || build.gates?.verify !== "success")
    throw new Error(
      "Build metadata is missing stamped version or successful Verify evidence",
    );
  const extracted = spawnSync(
    "python3",
    [
      "-c",
      "import io,json,sys,zipfile; z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())); print(json.dumps({'n':z.namelist(), 'b':json.loads(z.read('build.json'))}))",
    ],
    {
      input: archive,
      encoding: "utf8",
      maxBuffer: archive.byteLength + 1024 * 1024,
    },
  );
  if (extracted.status !== 0)
    throw new Error(extracted.stderr || "Unable to inspect static bundle ZIP");
  const contents = JSON.parse(extracted.stdout);
  const entries = new Set(contents.n);
  if (entries.size !== manifest.files.length)
    throw new Error("ZIP entry count does not match file manifest");
  if (contents.b.sha !== build.sha || contents.b.version !== build.version)
    throw new Error("Archived build.json does not match the external metadata");
  const check = spawnSync(
    "python3",
    [
      "-c",
      "import hashlib,io,json,sys,zipfile; z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())); m=json.loads(sys.argv[1]); bad=[x['path'] for x in m if x['path'] not in z.namelist() or hashlib.sha256(z.read(x['path'])).hexdigest()!=x['sha256']]; print(json.dumps(bad)); sys.exit(bool(bad))",
      JSON.stringify(manifest.files),
    ],
    {
      input: archive,
      encoding: "utf8",
      maxBuffer: archive.byteLength + 1024 * 1024,
    },
  );
  if (check.status !== 0)
    throw new Error(`File manifest mismatch: ${check.stdout || check.stderr}`);
  return { build, manifest, sha256: hash(archive) };
}

if (process.argv[1]?.endsWith("verify-bundle.mjs")) {
  const [, , directory, sha] = process.argv;
  if (!directory || !sha)
    throw new Error("Usage: verify-bundle.mjs <bundle-dir> <full-sha>");
  const result = await verifyBundle(directory, sha);
  console.log(
    JSON.stringify({
      verifiedSha: result.build.sha,
      version: result.build.version,
      zipSha256: result.sha256,
    }),
  );
}
