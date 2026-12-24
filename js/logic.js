// 画面に依存しないゲームのルール。ブラウザでは window.Logic、テストでは require で使う。
(function (root) {
  'use strict';

  const DURATIONS = [10, 20, 30, 45, 60];

  // 先頭が初期値
  const BACKGROUNDS = [
    { id: 'toilet', label: 'トイレ' },
    { id: 'battlefield', label: '戦場' },
    { id: 'ring', label: 'ボクシングのリング' },
    { id: 'dojo', label: '道場' },
  ];
  const POOPS = [
    { id: 'normal', label: 'ノーマル' },
    { id: 'otaku', label: 'オタク風' },
    { id: 'gal', label: 'ギャル風' },
    { id: 'elder', label: 'お年寄り風' },
  ];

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

  // options の中から1つを選んで覚えておく
  function createChoiceStore(storage, name, options) {
    const key = `unchi-mashing.${name}`;
    const isValid = (id) => options.some((option) => option.id === id);

    let current = options[0].id;
    try {
      const saved = storage.getItem(key);
      if (isValid(saved)) current = saved;
    } catch {
      // 読み込めないときは初期値のまま
    }

    function set(id) {
      if (!isValid(id)) return;
      current = id;
      try {
        storage.setItem(key, id);
      } catch {
        // 保存できなくても今回の選択は効く
      }
    }

    return { get: () => current, set };
  }

  const Logic = {
    DURATIONS, BACKGROUNDS, POOPS, tierOf, perSecond, createBestStore, createChoiceStore,
  };
  if (typeof module !== 'undefined') module.exports = Logic;
  else root.Logic = Logic;
})(globalThis);
