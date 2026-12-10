import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const server = "trap-search";
const url = "https://search.trap.show/mcp";
const [client, ...options] = process.argv.slice(2);

function run(command, args, capture = false, cwd) {
  const result = spawnSync(command, ["mcp", ...args], {
    cwd,
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
    env: { ...process.env, NO_COLOR: "1" },
  });
  if (result.error) throw result.error;
  if (result.status !== 0 && !capture) {
    throw new Error(`${command} mcp ${args[0]} を完了できませんでした。`);
  }
  return result;
}

function codexEntry(cwd) {
  const list = run("codex", ["list", "--json"], true, cwd);
  if (list.status !== 0) throw new Error("codex mcp list --json で登録状況を確認してください。");
  const entry = JSON.parse(list.stdout).find((entry) => entry.name === server);
  if (!entry) return null;
  if (entry.transport?.type !== "streamable_http" || entry.transport.url !== url) {
    throw new Error("Codex の trap-search の接続先を確認してください。");
  }
  if (!entry.enabled) throw new Error("Codex の設定で trap-search を有効にしてください。");
  return entry;
}

function codex(cwd) {
  let entry = codexEntry(cwd);
  if (!entry) {
    // Codex can start OAuth during 'add'. Recheck before requesting login.
    run("codex", ["add", server, "--url", url], false, cwd);
    entry = codexEntry(cwd);
    if (!entry) throw new Error("Codex で trap-search の登録を確認できませんでした。");
  }
  const status = entry.auth_status?.replaceAll("_", "").toLowerCase();
  if (status !== "oauth" && status !== "bearertoken") {
    run("codex", ["login", server, "--scopes", "openid"], false, cwd);
  }
}

function claudeEntry(cwd) {
  const entry = run("claude", ["get", server], true, cwd);
  if (entry.status !== 0) {
    if (/No MCP server named ["']trap-search["']/.test(entry.stdout + entry.stderr)) return null;
    throw new Error("claude mcp get trap-search で登録状況を確認してください。");
  }
  const fields = entry.stdout.split(/\r?\n/).map((line) => line.trim());
  if (!fields.includes("URL: " + url) || !fields.includes("Type: http")) {
    throw new Error("Claude Code の trap-search の接続先を確認してください。");
  }
  return fields;
}

function claude(cwd, scope = "local") {
  let entry = claudeEntry(cwd);
  if (!entry) {
    run("claude", ["add", "--scope", scope, "--transport", "http", server, url], false, cwd);
    entry = claudeEntry(cwd);
    if (!entry) throw new Error("Claude Code で trap-search の登録を確認できませんでした。");
  }
  if (!entry.some((field) => /^Status:\s*[✓✔✅]?\s*Connected\b/i.test(field))) {
    if (run("claude", ["login", "--help"], true, cwd).status !== 0) {
      throw new Error("Claude Code の /mcp から trap-search を選び、認証を開始してください。");
    }
    run("claude", ["login", server], false, cwd);
  }
}

function connect() {
  const global = options.length === 1 && options[0] === "--global";
  if (!["codex", "claude-code"].includes(client) || (options.length > 0 && !global)) {
    throw new Error("Usage: node connect.mjs codex|claude-code [--global]");
  }
  const register = client === "codex" ? codex : claude;
  if (!global) return register();

  // Check for a conflicting project override, then configure the user entry
  // outside this project so a matching local entry cannot hide a missing user entry.
  if (client === "codex") codexEntry();
  else claudeEntry();
  const cwd = mkdtempSync(join(tmpdir(), "trap-search-"));
  try {
    register(cwd, "user");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

try {
  connect();
  console.log('クライアントで trap-search の list_channels({"limit":1}) を呼び出して接続を確認してください。');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
