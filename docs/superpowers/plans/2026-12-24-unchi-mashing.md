# うんち連打ゲーム Implementation Plan

**Goal:** 秒数を選んで連打し、自己ベストを更新するブラウザゲームを作る。
**Architecture:** 純粋ロジック(logic.js)・音(sound.js)・描画(effects.js)・画面進行(main.js)に分ける。`file://` でも開けるよう、ES Modules ではなく通常の script として読み込む。
**Tech Stack:** HTML / CSS / JavaScript, Canvas 2D, Web Audio, node:test（依存パッケージなし）
**Spec:** docs/superpowers/specs/2026-12-24-unchi-mashing-design.md

## Review Focus
- localStorage が使えない・値が壊れている → ベスト0として遊べる（単体テスト）
- 複数の指の同時タップ → 指の数だけ数える（ブラウザ確認）
- スペース長押し → 1回だけ数える（ブラウザ確認）
- 時間切れ後のタップ → 数えない（ブラウザ確認）
- プレイ中にタブが裏へ回る → ゲームを中断してホームへ戻る（ブラウザ確認）

## Task 1: ロジック
Files: `js/logic.js`, `tests/logic.test.js`
- [x] `tierOf(count): 0|1|2`（10の倍数=1、100の倍数=2）、`perSecond(count, seconds): string`（小数1桁）、`createBestStore(storage)` の `get(seconds): number` / `submit(seconds, count): boolean` のテストを書き、失敗を確認する
- [x] 実装し、`node --test` が通ることを確認する

## Task 2: 音と描画
Files: `js/sound.js`, `js/effects.js`
- [x] `Sound.unlock/tap(tier)/count/go/finish/setMuted`
- [x] `Effects.burst(x, y, tier, count)/clear`。パーティクル数に上限を設け、動いていない間は描画ループを止める

## Task 3: 画面と進行
Files: `index.html`, `style.css`, `js/main.js`, `README.md`
- [x] ホーム → カウントダウン → プレイ → 結果。終了後1秒はボタンを無効にする
- [x] PC幅とスマホ幅のブラウザで、全画面の表示と Review Focus の各項目を確認する
