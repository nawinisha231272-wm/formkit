import { execFileSync, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { e2ePorts } from "./e2e-ports.mjs";

export function verifyTestPorts({
  ports = e2ePorts,
  isolated = Boolean(process.env.CI || process.env.OURFORM_ISOLATE_E2E_SERVERS),
  findListeners = (port) => {
    const query = spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN"], {
      encoding: "utf8",
    });
    if (!query.error && (query.status === 0 || query.status === 1))
      return query.status === 0 ? query.stdout.trim() : "";
    const fallback = spawnSync("ss", ["-ltnp", `sport = :${port}`], {
      encoding: "utf8",
    });
    if (!fallback.error && fallback.status === 0) {
      const rows = fallback.stdout.trim().split("\n").slice(1);
      return rows.filter((row) => row.includes(`:${port}`)).join("\n");
    }
    const probe = spawnSync(
      process.execPath,
      [
        "-e",
        'const s=require("node:net").connect({host:"127.0.0.1",port:Number(process.argv[1])});s.setTimeout(500,()=>process.exit(2));s.once("connect",()=>process.exit(0));s.once("error",e=>process.exit(e.code==="ECONNREFUSED"?1:2));',
        String(port),
      ],
      { encoding: "utf8", timeout: 1_000 },
    );
    if (!probe.error && probe.status === 1) return "";
    throw new Error(`Cannot identify the process using TCP port ${port}`);
  },
  log = console.log,
  warn = console.warn,
} = {}) {
  const namesByPort = new Map();
  for (const [name, port] of Object.entries(ports))
    namesByPort.set(port, [...(namesByPort.get(port) ?? []), name]);
  const duplicated = [...namesByPort]
    .filter(([, names]) => names.length > 1)
    .map(([port, names]) => `${names.join(", ")} all use ${port}`);
  if (duplicated.length)
    throw new Error(
      `[verify preflight] E2E port assignments must be unique: ${duplicated.join("; ")}`,
    );
  const collisions = [];
  for (const [name, port] of Object.entries(ports)) {
    const owner = findListeners(port);
    if (!owner) {
      log(`[verify preflight] test port ${name}=${port} is free.`);
      continue;
    }
    const message = `[verify preflight] test port ${name}=${port} is occupied:\n${owner}`;
    if (isolated) collisions.push(message);
    else
      warn(`${message}\nExisting-server reuse is enabled for this local run.`);
  }
  if (collisions.length)
    throw new Error(
      `${collisions.join("\n")}\nChoose free ports with OURFORM_E2E_PORT_<NAME>; no process was stopped.`,
    );
}

/** Read-only host evidence; warnings never change power settings or test deadlines. */
export function verifyPreflight({
  platform = process.platform,
  read = (args) =>
    execFileSync("pmset", args, {
      encoding: "utf8",
      timeout: 5_000,
      stdio: ["ignore", "pipe", "pipe"],
    }),
  now = () => new Date().toISOString(),
  log = console.log,
  warn = console.warn,
} = {}) {
  log(`[verify preflight] ${now()} platform=${platform}`);
  if (platform !== "darwin") {
    log("[verify preflight] macOS power probe not applicable.");
    return;
  }
  const evidence = new Map();
  for (const args of [["-g"], ["-g", "batt"], ["-g", "assertions"]]) {
    const command = `pmset ${args.join(" ")}`;
    try {
      const output = read(args);
      evidence.set(command, output);
      log(`[verify preflight] ${command}\n${output.trim()}`);
    } catch (error) {
      warn(
        `[verify preflight] WARNING: ${command} unavailable; power state is unknown: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  const active = evidence.get("pmset -g") ?? "";
  const setting = (name) =>
    active.match(new RegExp(`^\\s*${name}\\s+(\\d+)\\b`, "m"))?.[1];
  const lowPower = setting("lowpowermode");
  log(
    `[verify preflight] Active Low Power Mode: ${lowPower === "1" ? "ON" : lowPower === "0" ? "OFF" : "UNKNOWN"}; idle sleep=${setting("sleep") ?? "unknown"} min; display sleep=${setting("displaysleep") ?? "unknown"} min.`,
  );
  if (lowPower === "1")
    warn(
      "[verify preflight] WARNING: Low Power Mode is ON before long browser runs; reduced host performance may contribute to timeouts. Record this state when diagnosing failures.",
    );
  else if (lowPower !== "0")
    warn(
      "[verify preflight] WARNING: cannot determine Low Power Mode before long browser runs.",
    );
  const assertions = evidence.get("pmset -g assertions") ?? "";
  const held = (name) =>
    new RegExp(`^\\s*${name}\\s+1\\s*$`, "m").test(assertions);
  for (const [name, prevented] of [
    ["sleep", held("PreventUserIdleSystemSleep") || held("PreventSystemSleep")],
    ["displaysleep", held("PreventUserIdleDisplaySleep")],
  ]) {
    const minutes = setting(name);
    if (minutes !== undefined && Number(minutes) > 0 && !prevented)
      warn(
        `[verify preflight] WARNING: ${name} is configured after ${minutes} idle minutes with no recorded prevention assertion; sleep can interrupt long browser runs.`,
      );
  }
  log(
    "[verify preflight] Read-only snapshot; settings, assertions, deadlines and retries are unchanged.",
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  verifyPreflight();
  verifyTestPorts();
}
