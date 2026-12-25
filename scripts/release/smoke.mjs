import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "@playwright/test";

const csp =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'";
const types = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

function options(argv) {
  const parsed = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!key?.startsWith("--") || value === undefined)
      throw new Error(
        "Usage: smoke.mjs --url URL --sha SHA --manifest FILE [--local-root DIR]",
      );
    parsed[key.slice(2)] = value;
  }
  return parsed;
}

function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  let different = 0;
  for (let index = 0; index < left.length; index++)
    different |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return different === 0;
}

async function localServer(root, user, password) {
  const expected = `Basic ${Buffer.from(`${user}:${password}`).toString("base64")}`;
  const server = createServer(async (request, response) => {
    if (!constantTimeEqual(request.headers.authorization ?? "", expected)) {
      response.writeHead(401, {
        "www-authenticate": 'Basic realm="OurForm preview"',
      });
      response.end();
      return;
    }
    const pathname = decodeURIComponent(
      new URL(request.url ?? "/", "http://local").pathname,
    );
    const file = resolve(root, `.${pathname}`);
    if (
      file !== resolve(root, ".") &&
      !file.startsWith(`${resolve(root)}${sep}`)
    ) {
      response.writeHead(404).end();
      return;
    }
    try {
      if (!(await stat(file)).isFile()) throw new Error("not a file");
      response.writeHead(200, {
        "content-type": types[extname(file)] ?? "application/octet-stream",
        "cache-control": "private, no-store",
        "content-security-policy": csp,
        "referrer-policy": "no-referrer",
        "strict-transport-security": "max-age=31536000; includeSubDomains",
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        "x-robots-tag": "noindex, nofollow",
      });
      createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolveListen, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolveListen);
  });
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("Could not start local smoke server");
  return { server, url: `http://127.0.0.1:${address.port}/` };
}

function assertSecurityHeaders(response, route) {
  const policy = response.headers.get("content-security-policy") ?? "";
  if (
    !policy.includes("script-src 'self'") ||
    policy.includes("unsafe-eval") ||
    !policy.includes("frame-ancestors 'none'")
  )
    throw new Error(`Required CSP is missing or unsafe on ${route}`);
  const expected = [
    ["x-robots-tag", /noindex/i],
    ["x-frame-options", /^DENY$/i],
    ["x-content-type-options", /^nosniff$/i],
    ["referrer-policy", /^no-referrer$/i],
    ["cache-control", /private/i],
    ["cache-control", /no-store/i],
    ["strict-transport-security", /max-age=\d+/i],
  ];
  for (const [header, pattern] of expected)
    if (!pattern.test(response.headers.get(header) ?? ""))
      throw new Error(`${header} is missing or invalid on ${route}`);
}

async function request(url, authorization) {
  return fetch(url, {
    redirect: "manual",
    headers: authorization ? { authorization } : {},
  });
}

export async function smoke({
  baseUrl,
  expectedSha,
  manifest,
  username,
  password,
}) {
  const origin = new URL(baseUrl).origin;
  const auth = `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`;
  const sample = manifest.files.find((file) =>
    file.path.startsWith("assets/"),
  )?.path;
  if (!sample)
    throw new Error("Manifest has no builder asset for the smoke check");
  const routes = [
    "builder.html?empty",
    "builder.html?approved",
    "build.json",
    sample,
  ];
  for (const route of routes) {
    const response = await request(new URL(route, baseUrl), "");
    if (response.status !== 401)
      throw new Error(
        `Unauthenticated route did not return 401: ${route} (${response.status})`,
      );
  }
  const buildResponse = await request(new URL("build.json", baseUrl), auth);
  if (!buildResponse.ok)
    throw new Error(
      `Authenticated build.json returned ${buildResponse.status}`,
    );
  const build = await buildResponse.json();
  if (build.sha !== expectedSha)
    throw new Error("Deployed build.json SHA does not match selected release");
  if (!build.version)
    throw new Error("Deployed build.json has no release version");
  assertSecurityHeaders(buildResponse, "build.json");
  for (const route of routes) {
    const response = await request(new URL(route, baseUrl), auth);
    if (!response.ok)
      throw new Error(
        `Authenticated route failed: ${route} (${response.status})`,
      );
    assertSecurityHeaders(response, route);
  }
  const browserResults = [];
  const browserErrors = [];
  const externalRequests = [];
  for (const [name, browserType] of [
    ["chromium", chromium],
    ["firefox", firefox],
    ["webkit", webkit],
  ]) {
    const browser = await browserType.launch();
    try {
      const context = await browser.newContext({
        httpCredentials: { username, password },
      });
      const page = await context.newPage();
      page.on("request", (requestEvent) => {
        if (new URL(requestEvent.url()).origin !== origin)
          externalRequests.push(requestEvent.url());
      });
      page.on("pageerror", (error) =>
        browserErrors.push(`${name}: ${error.message}`),
      );
      for (const route of ["builder.html?empty", "builder.html?approved"]) {
        await page.goto(new URL(route, baseUrl).href, {
          waitUntil: "domcontentloaded",
        });
        await page
          .locator('[data-builder-part="canvas"]')
          .waitFor({ state: "visible", timeout: 30_000 });
        await page.getByRole("tab", { name: "JSON", exact: true }).click();
        const jsonEditor = page.getByRole("textbox", {
          name: "Form JSON",
          exact: true,
        });
        await jsonEditor.waitFor({ state: "visible" });
        const definition = JSON.parse(await jsonEditor.inputValue());
        if (!definition || !Array.isArray(definition.components))
          throw new Error(`${name}: JSON export shape is invalid`);
        browserResults.push({
          browser: name,
          route,
          rendered: true,
          exportedComponents: definition.components.length,
        });
      }
      await context.close();
    } finally {
      await browser.close();
    }
  }
  if (externalRequests.length)
    throw new Error(
      `External requests observed: ${externalRequests.join(", ")}`,
    );
  if (browserErrors.length)
    throw new Error(`Browser page errors: ${browserErrors.join("; ")}`);
  return {
    sha: build.sha,
    version: build.version,
    unauthorizedRoutes: routes.length,
    browserResults,
    externalRequests: externalRequests.length,
  };
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const parsed = options(process.argv.slice(2));
  const manifest = JSON.parse(await readFile(resolve(parsed.manifest), "utf8"));
  const expectedSha = parsed.sha;
  const username =
    process.env.OURFORM_SMOKE_USER ??
    (parsed["local-root"] ? "local-review" : "");
  const password =
    process.env.OURFORM_SMOKE_PASSWORD ??
    (parsed["local-root"] ? "local-only" : "");
  if (!username || !password)
    throw new Error(
      "OURFORM_SMOKE_USER and OURFORM_SMOKE_PASSWORD are required; values are never printed",
    );
  let server;
  let baseUrl = parsed.url;
  if (parsed["local-root"]) {
    const started = await localServer(
      resolve(parsed["local-root"]),
      username,
      password,
    );
    server = started.server;
    baseUrl = started.url;
  }
  if (!baseUrl)
    throw new Error("--url is required unless --local-root is used");
  try {
    const result = await smoke({
      baseUrl,
      expectedSha,
      manifest,
      username,
      password,
    });
    console.log(JSON.stringify(result));
  } finally {
    if (server) await new Promise((done) => server.close(done));
  }
}
