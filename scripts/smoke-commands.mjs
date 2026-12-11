// Calls every plugin command in an isolated child process with empty text,
// network/exec blocked. Prints a summary and fails on load errors, throws and
// timeouts. Usage: node scripts/smoke-commands.mjs [--json out.json]
import { readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { dirname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFile, rm, access } from "node:fs/promises";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const pluginsDir = join(root, "plugins");
const CONCURRENCY = Number(process.env.SMOKE_CONCURRENCY || 8);
const CHILD_TIMEOUT = Number(process.env.SMOKE_CHILD_TIMEOUT || 30000);

const args = process.argv.slice(2);
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;

const tempDir = join(root, "temp");
const hadTempDir = await access(tempDir).then(() => true).catch(() => false);

const files = (await readdir(pluginsDir)).filter((f) => f.endsWith(".js")).sort();

function runOne(file) {
    return new Promise((resolve) => {
        const child = spawn(process.execPath, [join(__dirname, "smoke-plugin-child.mjs"), join(pluginsDir, file)], {
            cwd: root,
            env: { ...process.env, SMOKE: "1" },
            stdio: ["ignore", "pipe", "pipe"],
        });
        let out = "";
        let err = "";
        const timer = setTimeout(() => child.kill("SIGKILL"), CHILD_TIMEOUT);
        child.stdout.on("data", (d) => (out += d));
        child.stderr.on("data", (d) => (err += d));
        child.on("close", () => {
            clearTimeout(timer);
            const line = out.trim().split("\n").filter(Boolean).pop();
            try {
                resolve(JSON.parse(line));
            } catch {
                resolve({ file, loadError: "child produced no result", stderr: err.slice(0, 300) });
            }
        });
    });
}

const queue = [...files];
const reports = [];
async function worker() {
    while (queue.length) {
        const file = queue.shift();
        reports.push(await runOne(file));
    }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const bad = [];
let commands = 0;
for (const r of reports) {
    if (r.loadError) {
        bad.push({ file: r.file, command: "-", status: "load", error: r.loadError });
        continue;
    }
    for (const res of r.results || []) {
        if (res.command === "(no-command)") continue;
        commands++;
        // "msg" = the plugin threw a user-facing string on purpose.
        if (res.status !== "ok" && res.status !== "msg") bad.push({ file: r.file, ...res });
    }
}

console.log(`plugins:   ${reports.length}`);
console.log(`commands:  ${commands}`);
console.log(`failures:  ${bad.length}`);
for (const b of bad.sort((a, b) => a.file.localeCompare(b.file))) {
    console.log(`  ${b.status.toUpperCase().padEnd(7)} ${basename(b.file)} :: ${b.command} :: ${b.error}`);
}

// A few plugins dump backups into ./temp while running; leave the tree clean.
if (!hadTempDir) await rm(tempDir, { recursive: true, force: true });

if (jsonOut) {
    await writeFile(jsonOut, JSON.stringify({ reports, failures: bad }, null, 1));
    console.log(`report: ${jsonOut}`);
}

process.exit(bad.length ? 1 : 0);
