# trap-member-skills

東京科学大学デジタル創作同好会traPの部員とエージェント向けのスキル集です（非公式です）。公開情報とMCP仕様をもとに、部内サービスの使い分けと検索手順をまとめています。

## 収録スキル

| スキル | 用途 |
| --- | --- |
| [`trap-member-guide`](skills/trap-member-guide/SKILL.md) | 班・プロジェクト・役員・集会などの活動構造を把握し、話す・記録する・調整する目的に応じて部内サービスを選ぶガイド（補助資料 `references/services.md` を含む）。 |
| [`trap-member-search`](skills/trap-member-search/SKILL.md) | `q.trap.jp`・`wiki.trap.jp`・`md.trap.jp` のURL読解、前後文脈や引用の追跡、横断検索を行うための単独ガイド。 |

## エージェントに導入を頼む一文

新しいエージェントに導入を任せたいときは、次の一文をそのまま貼り付けて指示してください。

```text
https://github.com/howard12721/trap-member-skills の README に従って、現在のプロジェクトに trap-member-guide と trap-member-search の両方を自分のクライアント向けにインストールしてください。
```

## インストール手順

現在のプロジェクトに両スキルを導入します。

```sh
npx --yes skills@1.10.1 add https://github.com/howard12721/trap-member-skills --skill trap-member-guide trap-member-search --agent codex -y
```

Claude Code では `--agent claude-code` を指定します。その他の対応クライアントは [vercel-labs/skills](https://github.com/vercel-labs/skills) にあるエージェント名を使ってください。導入後にスキルが認識されない場合は、クライアントを再読み込みまたは再起動してください。

## 認証とMCPサーバーの扱い

導入に認証情報や追加スクリプトは不要です。スキルはガイドのみで、MCPサーバーの自動登録や権限付与は行いません。

ツール未接続でもガイドとして使え、[trap.jp](https://trap.jp/about/) などの公開情報はそのまま参照できます。部内限定の投稿や文書を読むときだけ、読み取り専用のMCPエンドポイント `https://search.trap.show/mcp`（Streamable HTTP、traQ の OAuth/OIDC 認証）をクライアント側で接続してください。

この検索MCPの対象は `traQ`・`Wiki`・`CodiMD` に限られます。`knoQ` や `Jomon` などの他の部内サービスは通常のWeb UIから確認します。
