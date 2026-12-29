# ねこと英語

中1〜中3の英語を、猫といっしょに1回3分で学ぶアプリ。

- 問題：`data/`（中1 `j1.js`、中2 `j2.js`、中3 `j3.js`）。英語のつづり・id・文法問題の並び順は記録の目印なので、変えずに後ろへ足す
- 本体：`app.js` / 見た目：`style.css` / 設定：`config.js`（GASのURL）
- 記録の控えと報告の受付：`gas/Code.gs`（スプレッドシートのApps Scriptに貼り付ける）
- 確認用の道具：`dev/`（作業時は、アプリ一式を `app/` に置いて使う）
- ファイルを変えたら `sw.js` の `V` も変える（変えないと、前の版が表示され続ける）

APIキーや個人情報は入れない。フォントは Zen Maru Gothic（SIL Open Font License、`fonts/OFL.txt`）。
