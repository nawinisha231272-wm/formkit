import { spawn, spawnSync } from "node:child_process";
import { e2ePorts } from "./e2e-ports.mjs";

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

function stopOwnedServers() {
  const rows = spawnSync("ps", ["-axo", "pid=,command="], {
    encoding: "utf8",
  });
  if (rows.error || rows.status !== 0) return;
  for (const line of rows.stdout.split("\n")) {
    const match = line.trim().match(/^(\d+)\s+(.+)$/);
    if (!match) continue;
    const [, rawPid, command] = match;
    const portMatch = command.match(/(?:--port\s+)(\d+)/);
    if (!portMatch || !Object.values(e2ePorts).includes(Number(portMatch[1])))
      continue;
    if (!/(?:vite(?:\.js)?|ng serve|pnpm.*--filter @ourform\/)/.test(command))
      continue;
    try {
      process.kill(Number(rawPid), "SIGTERM");
    } catch (error) {
      if (error?.code !== "ESRCH") throw error;
    }
  }
}

function forward(signal) {
  if (interrupted || closed) return;
  interrupted = signal;
  try {
    if (process.platform === "win32") child.kill(signal);
    else process.kill(-child.pid, signal);
  } catch (error) {
    if (error?.code !== "ESRCH") throw error;
  }
  stopOwnedServers();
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
  if (interrupted) stopOwnedServers();
  process.exitCode = interrupted
    ? 128 + ({ SIGINT: 2, SIGTERM: 15, SIGHUP: 1 }[interrupted] ?? 1)
    : (code ?? 1);
  if (signal && !interrupted)
    console.error(`[e2e] Playwright exited on ${signal}`);
});
