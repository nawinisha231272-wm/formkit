import { spawn, spawnSync } from "node:child_process";
import { e2ePorts } from "./e2e-ports.mjs";

const serverNames = [
  "playground",
  "preview",
  "vanilla",
  "react",
  "angular",
  "angular21",
  "scriptTag",
  "angularCli",
];
const repoRoot = process.cwd();
const processSnapshot = () => {
  const result = spawnSync("ps", ["-axo", "pid=,ppid=,command="], {
    encoding: "utf8",
  });
  if (result.status !== 0)
    throw new Error(`Unable to snapshot processes: ${result.stderr}`);
  return new Map(
    result.stdout.split("\n").flatMap((line) => {
      const match = line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/);
      return match
        ? [[Number(match[1]), { parent: Number(match[2]), command: match[3] }]]
        : [];
    }),
  );
};
const originalProcesses = processSnapshot();

const child = spawn(
  "pnpm",
  ["exec", "playwright", "test", ...process.argv.slice(2)],
  {
    stdio: "inherit",
    detached: process.platform !== "win32",
    shell: process.platform === "win32",
  },
);
let interrupted;
let closed = false;

function forward(signal) {
  if (interrupted || closed) return;
  interrupted = signal;
  try {
    if (process.platform === "win32") child.kill(signal);
    // Playwright webServer children can create their own process groups. Signal
    // the runner, then clean only newly-created OurForm listeners on its ports.
    else process.kill(-child.pid, signal);
  } catch (error) {
    if (error?.code !== "ESRCH") throw error;
  }
}

function cleanOwnedServers() {
  if (process.platform === "win32") return;
  const current = processSnapshot();
  for (const name of serverNames) {
    const port = e2ePorts[name];
    if (port === undefined) continue;
    const listeners = spawnSync(
      "lsof",
      ["-t", `-iTCP:${port}`, "-sTCP:LISTEN"],
      { encoding: "utf8" },
    );
    let pids = [];
    if (
      !listeners.error &&
      (listeners.status === 0 || listeners.status === 1)
    ) {
      pids = listeners.stdout
        .split(/\s+/)
        .map(Number)
        .filter((pid) => Number.isInteger(pid) && pid > 0);
    } else {
      const fallback = spawnSync("ss", ["-ltnp", `sport = :${port}`], {
        encoding: "utf8",
      });
      if (!fallback.error && fallback.status === 0)
        pids = [...fallback.stdout.matchAll(/pid=(\d+)/g)].map((match) =>
          Number(match[1]),
        );
      else {
        console.error(
          `[e2e] unable to identify listeners on port ${port}; leaving them untouched`,
        );
        continue;
      }
    }
    for (const pid of new Set(pids)) {
      if (!Number.isInteger(pid) || pid <= 0 || originalProcesses.has(pid))
        continue;
      const packageName = {
        playground: "playground",
        preview: "playground",
        vanilla: "vanilla-example",
        react: "react-example",
        angular: "angular-example",
        angular21: "angular21-example",
        scriptTag: "script-tag-example",
        angularCli: "angular-cli-example",
      }[name];
      let owner = current.get(pid);
      let owned = false;
      const visited = new Set();
      while (owner && !visited.has(owner)) {
        visited.add(owner);
        const { parent, command } = owner;
        if (
          command.includes(repoRoot) ||
          command.includes(`--filter @ourform/${packageName}`)
        ) {
          owned = true;
          break;
        }
        if (parent === null || originalProcesses.has(parent)) break;
        owner = current.get(parent);
      }
      if (!owned) {
        console.error(
          `[e2e] leaving port ${port} listener PID ${pid}; ownership is unproven`,
        );
        continue;
      }
      try {
        process.kill(pid, "SIGTERM");
        console.error(`[e2e] stopped owned server PID ${pid} on port ${port}`);
      } catch (error) {
        if (error?.code !== "ESRCH") throw error;
      }
    }
  }
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
  process.on(signal, () => forward(signal));

child.on("error", (error) => {
  closed = true;
  console.error(`[e2e] unable to start Playwright: ${error.message}`);
  process.exitCode = 1;
});

child.on("close", (code, signal) => {
  closed = true;
  process.exitCode = interrupted
    ? 128 + ({ SIGINT: 2, SIGTERM: 15, SIGHUP: 1 }[interrupted] ?? 1)
    : (code ?? 1);
  if (signal && !interrupted)
    console.error(`[e2e] Playwright exited on ${signal}`);
  if (interrupted) {
    try {
      cleanOwnedServers();
    } catch (error) {
      console.error(
        `[e2e] cleanup failed without stopping unverified processes: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
});
