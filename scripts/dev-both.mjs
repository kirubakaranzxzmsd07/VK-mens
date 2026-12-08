import { spawn } from "node:child_process";
import { getCleanNpmEnv } from "./clean-npm-env.mjs";

const isWin = process.platform === "win32";
const apps = [
  { name: "store", label: "[STORE :3000]", color: "\x1b[36m" },
  { name: "admin", label: "[ADMIN :3001]", color: "\x1b[33m" },
];
const reset = "\x1b[0m";
const children = [];
let shuttingDown = false;

function pipeLines(stream, prefix, dest) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.length > 0) dest.write(`${prefix} ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) dest.write(`${prefix} ${buffer}\n`);
  });
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed && child.pid) {
      if (isWin) {
        spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
          stdio: "ignore",
        });
      } else {
        child.kill("SIGTERM");
      }
    }
  }
  setTimeout(() => process.exit(code), 350);
}

const devEnv = getCleanNpmEnv();

for (const app of apps) {
  const child = isWin
    ? spawn("cmd.exe", ["/d", "/s", "/c", `npm --workspace=${app.name} run dev`], {
        stdio: ["ignore", "pipe", "pipe"],
        env: devEnv,
      })
    : spawn("npm", [`--workspace=${app.name}`, "run", "dev"], {
        stdio: ["ignore", "pipe", "pipe"],
        env: devEnv,
      });

  const prefix = `${app.color}${app.label}${reset}`;
  pipeLines(child.stdout, prefix, process.stdout);
  pipeLines(child.stderr, prefix, process.stderr);

  child.on("exit", (code) => {
    if (!shuttingDown && code && code !== 0) {
      console.error(`${prefix} exited unexpectedly with code ${code}`);
      shutdown(code);
    }
  });

  children.push(child);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
