import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { getCleanNpmEnv } from "./clean-npm-env.mjs";

const scriptName = process.argv[2];
if (!scriptName) {
  console.error("Usage: node scripts/run-workspaces.mjs <script-name>");
  process.exit(1);
}

const isWin = process.platform === "win32";
const workspaces = ["store", "admin"];

for (const ws of workspaces) {
  const pkgPath = path.join(process.cwd(), ws, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  if (!pkg.scripts || !pkg.scripts[scriptName]) {
    console.log(`Skipping ${ws}: no "${scriptName}" script defined.`);
    continue;
  }

  console.log(`\n=== [${ws}] npm run ${scriptName} ===`);
  const env = getCleanNpmEnv();
  const result = isWin
    ? spawnSync("cmd.exe", ["/d", "/s", "/c", `npm --workspace=${ws} run ${scriptName}`], {
        stdio: "inherit",
        env,
      })
    : spawnSync("npm", [`--workspace=${ws}`, "run", scriptName], {
        stdio: "inherit",
        env,
      });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
