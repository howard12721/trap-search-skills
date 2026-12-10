---
name: trap-search
description: "traP 検索 MCP（https://search.trap.show/mcp）の初期接続確認、q.trap.jp・wiki.trap.jp・md.trap.jp のURL（リンクのみの貼り付けを含む）の読解、前後文脈・引用の追跡、traQ・Wiki・CodiMD の横断検索を行うときに使う。"
---

# traP 検索 MCP の操作ガイド

`https://search.trap.show/mcp` を使って、貼られた URL の直接読解、検索条件の組み立て、前後文脈・引用の追跡、記録の鮮度判定を行うためのスキル。

## 初期接続と認証

インストールを依頼された場合は、[導入手順](references/install.md)に沿って両方のスキルを導入する。初期接続ではクライアント（`codex` または `claude-code`）に応じて [scripts/connect.mjs](scripts/connect.mjs) を実行し、ブラウザでの traQ 認可後に接続確認まで進める。

- ユーザー単位（指定がない場合のデフォルト）は `codex --global` または `claude-code --global` を渡して実行する（MCP 登録先は Codex がユーザー設定、Claude Code が `user` scope）。
- プロジェクト単位（明示された場合）はプロジェクトルートで `codex` または `claude-code` のみを渡して実行する（MCP 登録先は Codex がユーザー設定、Claude Code が `local` scope の本人用設定）。

完了条件は、このサーバーの `tools/list` で `search`・`read_entry`・`list_channels` が取得でき、`list_channels({"limit":1})` が正常応答すること。既に同名の `trap-search` が別の URL で登録されている場合は上書きせず利用者に報告する。

通常の検索依頼で `trap-search` が既に使える状態なら、接続スクリプトや再認可を行わず直接ツールを呼ぶ。新規登録直後にこのセッションでツールを列挙できない場合は、クライアントの再接続・再読み込み後に確認する。`401` やトークン期限切れが返ったら、Codex は `codex mcp login trap-search --scopes openid`、Claude Code は `claude mcp login trap-search`（非対応版は `/mcp` で認証）を実行してから再試行する。

## 検索対象の範囲

読み取り対象は `traQ` の部内公開チャンネルと、インデックス済みの `Wiki`・`CodiMD`（現行公開版）に限られる。DM や、`knoQ`・`Jomon` などの専用サービスの情報は対象外であり、各サービスの公式画面で確認する。

通常の Web 取得でログイン画面が出ただけでは情報が存在しない根拠にならず、未ヒットや権限不足も同様である。認証の迂回や HTTP の近道は使わない。公開ページは直接参照してよい（[trap.jp](https://trap.jp/about/)）。クライアント側でツール名にプレフィックスが付く場合は、先に `tools/list` で実名と引数スキーマを確かめる。

## URL・ID からの直接取得（`read_entry`）

投稿や文書の URL・ID が渡されたら、リンクだけが貼られた場合も `read_entry` の `ref` に完全な `https://` URL または ID を渡して内容を読む。

対応する主な形式は次の通り。

- `https://q.trap.jp/messages/<UUID>`
- `https://q.trap.jp/channels/<path>?message=<UUID>`
- `https://wiki.trap.jp/<path>`（ページパスまたはページ ID）
- `https://md.trap.jp/<NOTE_ID>`（正規 ID を持つ `/s/`・`/p/` URL を含む）

```text
read_entry({"ref": "https://q.trap.jp/messages/<UUID>"})
```

`?message=<UUID>` のないチャンネル URL 単体（架空例 `https://q.trap.jp/channels/example/project`）は `read_entry` に渡さず、末尾のパスを `channel` 引数（`"#example/project"`）に変換して `search({"source": "traQ", "channel": "#example/project", "order": "newest"})` のように呼ぶ（`query` 不要）。

長文で応答に `nextOffset` が返ったら、その値をそのまま `offset` に渡して同じ `ref` で続きを読む。

## 検索条件とページ送り（`search`）

次ページを取得するときは、応答の `nextCursor` を `cursor` に渡し、同じ条件のまま再実行する。

```text
search({"source": "traQ", "channel": "<CHANNEL_ID>", "order": "newest", "cursor": "<NEXT_CURSOR>"})
```

| 引数 | 指定できる値 | 補足 |
| --- | --- | --- |
| `query` | 検索キーワード文字列 | 本文などの検索語。`traQ` でチャンネル絞り込み等のみを行う場合は省略できる。 |
| `source` | `"traQ"` / `"Wiki"` / `"MD"` | 省略時はキーワードのみなら3ソースを横断し、`channel` や `author` など `traQ` 専用条件があれば `traQ` のみを対象にする。 |
| `channel` | `"#example/project"`（架空例）またはチャンネル ID | `traQ` 専用。チャンネルパスか ID で絞り込む。 |
| `author` | `"@username"`（架空例）またはユーザー UUID | `traQ` 専用。投稿者で絞り込む。 |
| `citation` | メッセージ UUID | `traQ` 専用。起点メッセージを引用している投稿を探す。 |
| `before` / `after` | RFC3339 形式の日時 | `traQ` 専用。 |
| `order` | `"newest"` / `"oldest"` | 並び順を指定する。 |

実行例（`#event`・`#example/project`・`@username` は架空例）。

- チャンネル名が曖昧なときは `list_channels({"prefix": "#event"})` で実在パスと ID を取得してから `search` の `channel` に渡す
- `Wiki` を古い順に検索する例 `search({"query": "新歓", "source": "Wiki", "order": "oldest"})`
- 投稿者で絞り込む例 `search({"author": "@username", "query": "議事録"})`

`Wiki` を時系列順で検索するときは `query` の指定が必要で、更新日時（なければ作成日時）順に並ぶ。`Wiki`・`CodiMD` ともに検索対象はインデックス済みの現行公開版のみで、過去リビジョンの取得やキーワードなしの全 Wiki 一覧取得はできない。

## 前後文脈と引用の追跡

起点メッセージに `read_entry` を呼んで投稿日時と `channelId` を得たら、同じチャンネルに対してキーワードなしの `search` を2回に分けて呼び、直前（`before` と `"newest"`）と直後（`after` と `"oldest"`）を読む。時刻フィルタでは同時刻の隣接投稿が漏れることがある点に注意する。

```text
search({"source": "traQ", "channel": "<CHANNEL_ID>", "before": "2026-01-15T12:00:00Z", "order": "newest"})
search({"source": "traQ", "channel": "<CHANNEL_ID>", "after": "2026-01-15T12:00:00Z", "order": "oldest"})
```

起点メッセージを引用している投稿を追う場合は、`search({"source": "traQ", "citation": "<UUID>"})` を追加で呼ぶ。

## 根拠の確認と回答のまとめ方

決定事項を伝えるときは根拠 URL と会議日または文書の日付を添え、提案や途中案を確定扱いしない。`Wiki` は対象年度・パス・更新日を、`CodiMD` は本文の開催日と編集日の差や後日の訂正を確かめる。1つの一次情報で十分に答えられるなら、全サービスから無理に裏付けを集めない（[部内サービス紹介](https://trap.jp/post/2154/)）。
