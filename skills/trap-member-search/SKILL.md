---
name: trap-member-search
description: "q.trap.jp・wiki.trap.jp・md.trap.jpのURL（リンクのみの貼り付けを含む）の内容確認、前後の文脈や引用の追跡、traQ・Wiki・CodiMDの横断検索を行うときに使う。"
---

# traP 部内検索（traQ・Wiki・CodiMD）

## 接続と読み取り範囲

読み取り専用のMCPエンドポイント `https://search.trap.show/mcp`（Streamable HTTP、traQ の OAuth/OIDC 認証）を利用する。このスキルは手順のガイドのみで、MCPの登録やアクセス権の付与は行わない。

未接続や認証要求エラーが返った場合はクライアントから接続・再認証する。通常のWeb取得でログイン画面が出ただけでは読めない根拠にならず、認証の迂回やHTTPの近道は使わない。[trap.jp](https://trap.jp/about/) などの公開情報は直接参照してよい。

対象は部内公開の `traQ` チャンネルと部員向けインデックス済み文書に限られ、DMは読めない。未ヒットや権限不足は存在しない証拠にならない。クライアント側でツール名にプレフィックスが付く場合は、先に `tools/list` で実名と引数スキーマを確認する。

## URL・IDからの直接取得（`read_entry`）

`?message=<UUID>` のないチャンネルURL単体（架空例 `https://q.trap.jp/channels/example/project`）は `read_entry` に入れず、URL末尾のパス（`example/project`）を `channel` 引数（`"#example/project"`）へ変換して `search({"source": "traQ", "channel": "#example/project", "order": "newest"})` のように呼ぶ（`query` 不要）。

投稿・文書のURLやIDが渡されたら（リンクだけ貼られた場合を含む）、 `read_entry` の `ref` に完全な `https://` URLまたはIDを渡す。対応形式は `https://q.trap.jp/messages/<UUID>`、`https://q.trap.jp/channels/<path>?message=<UUID>`、`https://wiki.trap.jp/<path>`（ページパスまたはページID）、`https://md.trap.jp/<NOTE_ID>`（正規IDを持つ `/s/`・`/p/` URLを含む）。

```text
read_entry({"ref": "https://q.trap.jp/messages/<UUID>"})
```

長文で応答に `nextOffset` が返ったら、その値をそのまま `offset` に渡して同じ `ref` で続きを読む。

## 検索条件とページ送り（`search`）

次ページを取得するときは、応答の `nextCursor` を `cursor` に渡し、同じ条件のまま再実行する（例 `search({"source": "traQ", "channel": "<CHANNEL_ID>", "order": "newest", "cursor": "<NEXT_CURSOR>"})`）。

| 引数 | 指定できる値 | 補足 |
| --- | --- | --- |
| `query` | 検索キーワード文字列 | 本文などの検索語。`traQ` でチャンネル絞り込み等のみを行う場合は省略できる。 |
| `source` | `"traQ"` / `"Wiki"` / `"MD"` | 省略時はキーワードだけなら3ソースを横断し、`channel` や `author` など `traQ` 専用条件があれば `traQ` のみを対象にする。 |
| `channel` | `"#example/project"`（架空例）またはチャンネルID | `traQ` 専用。チャンネルパスかIDで絞り込む。 |
| `author` | `"@username"`（架空例）またはユーザーUUID | `traQ` 専用。投稿者で絞り込む。 |
| `citation` | メッセージUUID | `traQ` 専用。起点メッセージを引用している投稿を探す。 |
| `before` / `after` | RFC3339形式の日時 | `traQ` 専用。 |
| `order` | `"newest"` / `"oldest"` | 並び順を指定する。 |

呼び出し例（`#event`・`#example/project`・`@username` はいずれも架空例）。

- Wikiを古い順に検索する例　`search({"query":"新歓","source":"Wiki","order":"oldest"})`
- 投稿者で絞り込む例　`search({"author":"@username","query":"議事録"})`
- 具体的なチャンネル名が不明なときは、`list_channels({"prefix":"#event"})` で公開チャンネルの実在パスやIDを取得してから `search` の `channel` に渡す

`Wiki` を時系列順で検索する場合はキーワード指定が必要で、更新日時（なければ作成日時）順に並ぶ。対象はインデックス済みの現行公開版のみで、過去リビジョン取得やキーワードなしの全Wiki一覧はできない。

## 前後文脈と引用の追跡

起点メッセージに `read_entry` を呼んで投稿日時と `channelId` を取得したら、同じチャンネルに対しキーワードなしの `search` を2回に分けて呼ぶ（`before` と `"newest"` で直前、`after` と `"oldest"` で直後）。時刻フィルタでは同時刻の隣接投稿が漏れることがある点に注意する。

```text
search({"source": "traQ", "channel": "<CHANNEL_ID>", "before": "2026-01-15T12:00:00Z", "order": "newest"})
search({"source": "traQ", "channel": "<CHANNEL_ID>", "after": "2026-01-15T12:00:00Z", "order": "oldest"})
```

起点メッセージを引用している投稿を探す場合は、`search({"source": "traQ", "citation": "<UUID>"})` を追加で呼ぶ。

## 根拠の確認と回答のまとめ方

決定事項を答えるときは根拠URLと会議日または文書の日付を添え、提案や途中案を確定扱いしない。`Wiki` は対象年度・パス・更新日を、`CodiMD` は本文中の開催日と編集日の差や後日の訂正を確かめる。1つの一次情報で質問に答えられるなら、全サービスから無理に裏付けを集めない。

[部内サービス紹介](https://trap.jp/post/2154/)
