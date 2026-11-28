# Echo Show 5 My Home

![Vibecoded by GPT-6-Astra](https://img.shields.io/badge/Vibecoded--by-GPT--6--Astra-red)

Echo Show 5第3世代向けの時計・1週間の予定。Vue / Vize / Vite+、型チェックはtsrs content mapper。

## 起動

`.env.example` を `.env` にコピーし、`caldav-iphone-sync` の `PUBLIC_URL`、`CALDAV_USER`、`CALDAV_PASSWORD` を設定します。URLはDockerコンテナから到達可能なホスト名/IPを指定してください（localhostはコンテナ自身です）。

```sh
docker compose up -d --build
```

Echo ShowのSilkで `http://サーバーのIP:4568` を開き、一度タップしてください。keep-silk-openの無音音声で常時表示を試みます。第3世代実機での長時間動作は未検証です。

閲覧認証はありません。信頼できる自宅LANだけに公開してください。CalDAV資格情報はバックエンドのみが使用します。

iPhoneからの同期は `../caldav-iphone-sync` の既存ショートカットを使用します。このアプリは読み取り専用です。30秒ごとに再取得し、日付はAsia/Tokyoで判定します。今日から7日間の終日・進行中・これからの予定を日付ごとに表示します。今日以外は予定がある日のみ表示します。表示の「取得」はCalDAV取得時刻であり、iPhoneの最終同期時刻ではありません。

CalDAVの期間検索ではfloating日時がUTCとして処理されるため、全件取得してクライアント側で今日から7日間を抽出します。取得失敗時には画面上の前回データを維持しますが、ページ再読み込み後のオフライン表示はありません。永続保存はCalDAVサーバーが担当します。

## 開発

```sh
vp install
vp run server # 別ターミナル
vp dev
vp run typecheck
vp run fmt
vp build
```

keep-silk-openの出典・固定コミットは `public/keep-silk-open/SOURCE`、MITライセンスは同ディレクトリの `LICENSE` にあります。

## ライセンス

MIT Licenseで提供されています。
