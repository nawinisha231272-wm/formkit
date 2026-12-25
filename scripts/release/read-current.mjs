export async function readCurrentBuild({
  baseUrl,
  username,
  password,
  fetchImpl = fetch,
}) {
  if (!baseUrl || !username || !password)
    throw new Error("Preview URL and protected read credentials are required");
  const url = new URL(
    "build.json",
    baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`,
  );
  const authorization = `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`;
  const response = await fetchImpl(url, {
    headers: { authorization },
    redirect: "manual",
  });
  // A fresh protected Amplify branch has no build.json until its first manual
  // deployment. Treat only that exact absence as an empty current release;
  // authentication and all other HTTP failures remain fatal.
  if (response.status === 404) return null;
  if (!response.ok)
    throw new Error(`Protected build.json returned ${response.status}`);
  const build = await response.json();
  if (!/^[0-9a-f]{40}$/i.test(build.sha ?? "") || !build.version)
    throw new Error("Protected build.json is missing a valid SHA or version");
  return { sha: build.sha.toLowerCase(), version: build.version };
}

if (process.argv[1]?.endsWith("read-current.mjs")) {
  const result = await readCurrentBuild({
    baseUrl: process.env.OURFORM_PREVIEW_URL ?? "",
    username: process.env.OURFORM_SMOKE_USER ?? "",
    password: process.env.OURFORM_SMOKE_PASSWORD ?? "",
  });
  if (process.env.GITHUB_OUTPUT)
    await (
      await import("node:fs/promises")
    ).appendFile(
      process.env.GITHUB_OUTPUT,
      `sha=${result?.sha ?? ""}\nversion=${result?.version ?? ""}\n`,
    );
  console.log(JSON.stringify(result ?? { status: "no-current-deployment" }));
}
