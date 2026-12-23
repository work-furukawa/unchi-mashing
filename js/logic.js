// 画面に依存しないゲームのルール。ブラウザでは window.Logic、テストでは require で使う。
(function (root) {
  'use strict';

  const DURATIONS = [10, 20, 30, 45, 60];

  // 0: 通常 / 1: 10の倍数 / 2: 100の倍数
  function tierOf(count) {
    if (count <= 0) return 0;
    if (count % 100 === 0) return 2;
    if (count % 10 === 0) return 1;
    return 0;
  }

  function perSecond(count, seconds) {
    return (count / seconds).toFixed(1);
  }

  // storage が使えない環境でも、ページを開いている間は session に残す。
  function createBestStore(storage) {
    const session = new Map();
    const keyOf = (seconds) => `unchi-mashing.best.${seconds}`;

    function get(seconds) {
      if (session.has(seconds)) return session.get(seconds);
      try {
        const value = Number(storage.getItem(keyOf(seconds)));
        return Number.isSafeInteger(value) && value > 0 ? value : 0;
      } catch {
        return 0;
      }
    }

    function submit(seconds, count) {
      if (count <= get(seconds)) return false;
      session.set(seconds, count);
      try {
        storage.setItem(keyOf(seconds), String(count));
      } catch {
        // 保存できなくてもゲームは続けられる
      }
      return true;
    }

    return { get, submit };
  }

  const Logic = { DURATIONS, tierOf, perSecond, createBestStore };
  if (typeof module !== 'undefined') module.exports = Logic;
  else root.Logic = Logic;
})(globalThis);
