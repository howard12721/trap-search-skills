# 導入と接続手順

導入を依頼された AI は、導入先の指定がなければ他のディレクトリからも使える**ユーザー単位**で導入します。プロジェクト単位を明示された場合だけ、対象のプロジェクトルートで**プロジェクト単位**の手順を実行してください。[skills CLI](https://github.com/vercel-labs/skills)

各クライアントの2コマンド目にある `scripts/connect.mjs` は、接続先名 `trap-search`・URL `https://search.trap.show/mcp`（Streamable HTTP）をクライアント標準の CLI で登録し、必要なら OAuth ログインを開始します。同名の `trap-search` が別の URL で登録済みの場合は上書きしません。カスタムの導入先を使っている場合は、標準パスの代わりに `skills add` が表示したディレクトリ内の `scripts/connect.mjs` を実行してください。コマンド実行後は、ブラウザで traQ のアクセスを許可し、`list_channels({"limit":1})` でチャンネルを1件取得できることを確認します。

## ユーザー単位（デフォルト）

他のディレクトリでもそのまま検索スキルを使える導入方法です。`skills add` と `scripts/connect.mjs` の両方に `--global` を付けます。

### Codex

標準 CLI による MCP 登録はユーザー設定に保存されます（[Codex MCP ドキュメント](https://developers.openai.com/codex/mcp/)）。

```sh
npx --yes skills add https://github.com/howard12721/trap-search-skills --skill trap-guide trap-search --agent codex --global -y
node ~/.agents/skills/trap-search/scripts/connect.mjs codex --global
```

### Claude Code

標準 CLI による MCP 登録は `user` scope としてユーザー設定に保存されます（[Claude Code MCP ドキュメント](https://code.claude.com/docs/en/mcp)）。

```sh
npx --yes skills add https://github.com/howard12721/trap-search-skills --skill trap-guide trap-search --agent claude-code --global -y
node ~/.claude/skills/trap-search/scripts/connect.mjs claude-code --global
```

## プロジェクト単位

プロジェクト単位での導入を明示された場合だけ、プロジェクトルートで実行します。

### Codex

スキルは現在のプロジェクトに導入され、標準 CLI による MCP 登録はユーザー単位と同じくユーザー設定に保存されます（[Codex MCP ドキュメント](https://developers.openai.com/codex/mcp/)）。

```sh
npx --yes skills add https://github.com/howard12721/trap-search-skills --skill trap-guide trap-search --agent codex -y
node .agents/skills/trap-search/scripts/connect.mjs codex
```

### Claude Code

スキルは現在のプロジェクトに導入され、標準 CLI による MCP 登録は `local` scope としてこのプロジェクトの本人用設定に保存されます（[Claude Code MCP ドキュメント](https://code.claude.com/docs/en/mcp)）。

```sh
npx --yes skills add https://github.com/howard12721/trap-search-skills --skill trap-guide trap-search --agent claude-code -y
node .claude/skills/trap-search/scripts/connect.mjs claude-code
```

## その他のクライアント

対応エージェント名を指定して両スキルを導入し（ユーザー単位なら `--global` を付与）、クライアントの MCP 設定画面で `https://search.trap.show/mcp`（Streamable HTTP）を登録して OAuth 認可を行います（[vercel-labs/skills](https://github.com/vercel-labs/skills)）。登録後の確認方法は [初期接続と認証](../SKILL.md#初期接続と認証) を参照してください。
