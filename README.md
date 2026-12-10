# trap-search-skills

東京科学大学デジタル創作同好会 traP の読み取り専用検索 MCP（`https://search.trap.show/mcp`）を、AI クライアントに導入して使いこなすための非公式スキル集です。

## 収録スキル

| スキル | 役割 |
| --- | --- |
| [`trap-member-search`](skills/trap-member-search/SKILL.md) | 検索 MCP の初期接続確認、貼られた URL の読解、前後文脈・引用の追跡、横断検索の手順を扱う。 |
| [`trap-member-guide`](skills/trap-member-guide/SKILL.md) | 班・プロジェクト・役員・集会や部内サービスの構造から、記録の置き場所・検索語・鮮度の解釈を判断する（詳細は `references/services.md` を参照）。 |

## AI に導入を頼む指示例

プロジェクトを開いた AI に次の1文を渡すと、スキル導入と検索 MCP の接続確認まで進められます。

```text
https://github.com/howard12721/trap-search-skills をこのプロジェクトに導入して、traP 検索 MCP でチャンネルを1件取得できるところまで確認して
```

## 導入と接続手順

導入を依頼された AI は、現在のプロジェクトルートで自身のクライアント向けの2コマンドを順に実行します。スキルはプロジェクト単位で導入されます（[vercel-labs/skills](https://github.com/vercel-labs/skills)）。

`scripts/connect.mjs` は、接続先名 `trap-search`・URL `https://search.trap.show/mcp`（Streamable HTTP）をクライアント標準の CLI で登録し、必要なら OAuth ログインを開始します。同名の `trap-search` が別の URL で登録済みの場合は上書きしません。

### Codex

標準 CLI による MCP 登録はユーザー設定に保存されます（[Codex MCP ドキュメント](https://developers.openai.com/codex/mcp/)）。

```sh
npx --yes skills add https://github.com/howard12721/trap-search-skills --skill trap-member-guide trap-member-search --agent codex -y
node .agents/skills/trap-member-search/scripts/connect.mjs codex
```

### Claude Code

標準 CLI による MCP 登録は `local` scope として、このプロジェクトの本人用設定に保存されます（[Claude Code MCP ドキュメント](https://code.claude.com/docs/en/mcp)）。

```sh
npx --yes skills add https://github.com/howard12721/trap-search-skills --skill trap-member-guide trap-member-search --agent claude-code -y
node .claude/skills/trap-member-search/scripts/connect.mjs claude-code
```

### その他のクライアント

対応エージェント名を指定して両スキルを導入し、クライアントの MCP 設定画面で `https://search.trap.show/mcp`（Streamable HTTP）を登録して OAuth 認可を行います（[vercel-labs/skills](https://github.com/vercel-labs/skills)）。登録後は下の完了条件と同じ確認を行います。

## 認証と完了条件

1. ブラウザが開いたら、利用者が traQ でログインしてアクセスを許可します。既に接続して使える状態なら再認可は不要です。
2. AI は `trap-search` の `tools/list` で `search`・`read_entry`・`list_channels` が取得できることを確認し、`list_channels({"limit":1})` が正常応答するまで確かめます。ここまで確認できたら導入完了です。

現在のセッションで新しいツールを列挙できない場合は、クライアントを再接続または再読み込みしてから確認してください。

`401` エラーや認証の期限切れが起きた場合は、クライアントごとに再認証してから再試行します。

- Codex は `codex mcp login trap-search --scopes openid` を実行する
- Claude Code は `claude mcp login trap-search`（非対応版は `/mcp` で認証）を実行する

## 検索対象の範囲

`https://search.trap.show/mcp` が対象とするのは、`traQ` の部内公開チャンネルとインデックス済みの `Wiki`・`CodiMD` です。`traQ` の DM や、`knoQ`・`Jomon`・`booQ` などの専用サービスの情報は対象外のため、各サービスの公式画面で確認します。
