import { spawnSync } from "node:child_process";

const server = "trap-search";
const url = "https://search.trap.show/mcp";
const [client] = process.argv.slice(2);

function run(command, args, capture = false) {
  const result = spawnSync(command, ["mcp", ...args], {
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

function codex() {
  function find() {
    const list = run("codex", ["list", "--json"], true);
    if (list.status !== 0) throw new Error("codex mcp list --json で登録状況を確認してください。");
    return JSON.parse(list.stdout).find((entry) => entry.name === server);
  }

  let entry = find();
  if (!entry) {
    // Codex can start OAuth as part of 'add'. Read its state before requesting login.
    run("codex", ["add", server, "--url", url]);
    entry = find();
  }
  if (entry?.transport?.type !== "streamable_http" || entry.transport.url !== url) {
    throw new Error("Codex の trap-search の接続先を確認してください。");
  }
  if (!entry.enabled) throw new Error("Codex の設定で trap-search を有効にしてください。");
  const status = entry.auth_status?.replaceAll("_", "").toLowerCase();
  if (status !== "oauth" && status !== "bearertoken") {
    run("codex", ["login", server, "--scopes", "openid"]);
  }
}

function claude() {
  function get() {
    return run("claude", ["get", server], true);
  }

  let entry = get();
  if (entry.status !== 0 && /No MCP server named ["']trap-search["']/.test(entry.stdout + entry.stderr)) {
    run("claude", ["add", "--scope", "local", "--transport", "http", server, url]);
    entry = get();
  }
  if (entry.status !== 0) throw new Error("claude mcp get trap-search で登録状況を確認してください。");
  const fields = entry.stdout.split(/\r?\n/).map((line) => line.trim());
  if (!fields.includes("URL: " + url) || !fields.includes("Type: http")) {
    throw new Error("Claude Code の trap-search の接続先を確認してください。");
  }
  if (!fields.some((field) => /^Status:\s*[✓✔✅]?\s*Connected\b/i.test(field))) {
    if (run("claude", ["login", "--help"], true).status !== 0) {
      throw new Error("Claude Code の /mcp から trap-search を選び、認証を開始してください。");
    }
    run("claude", ["login", server]);
  }
}

try {
  if (client === "codex") codex();
  else if (client === "claude-code") claude();
  else throw new Error("Usage: node connect.mjs codex|claude-code");
  console.log('クライアントで trap-search の list_channels({"limit":1}) を呼び出して接続を確認してください。');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
