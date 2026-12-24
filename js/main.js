// 画面の切り替えとゲームの進行。
(function () {
  'use strict';

  const {
    DURATIONS, BACKGROUNDS, POOPS, tierOf, perSecond, createBestStore, createChoiceStore,
  } = window.Logic;
  const COUNTDOWN_STEP_MS = 800;
  const GO_VISIBLE_MS = 600;
  const RESULT_LOCK_MS = 1000;
  const MUTE_KEY = 'unchi-mashing.muted';
  const HOME_MESSAGE = '何秒間、連打する？';

  const $ = (id) => document.getElementById(id);
  const screens = { home: $('home'), settings: $('settings'), play: $('play'), result: $('result') };
  const countEl = $('count');
  const cueEl = $('cue');
  const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 設定によっては localStorage に触れるだけで例外になる
  let storage = null;
  try {
    storage = window.localStorage;
  } catch {
    storage = null;
  }
  const best = createBestStore(storage);
  const background = createChoiceStore(storage, 'background', BACKGROUNDS);
  const poop = createChoiceStore(storage, 'poop', POOPS);

  let phase = 'home'; // home ⇄ settings、home → countdown → playing → result
  let seconds = DURATIONS[0];
  let count = 0;
  let endAt = 0;
  let timers = [];
  let countAnimation = null;

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function show(name) {
    for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  }

  // --- ホーム ---

  function showHome(message = HOME_MESSAGE) {
    clearTimers();
    phase = 'home';
    Effects.clear();
    $('home-message').textContent = message;
    for (const button of $('durations').querySelectorAll('button')) {
      const value = best.get(Number(button.dataset.seconds));
      button.querySelector('.best').textContent = value ? `ベスト ${value}回` : '';
    }
    show('home');
  }

  function buildDurations() {
    const longest = DURATIONS[DURATIONS.length - 1];
    for (const value of DURATIONS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'strip';
      button.dataset.seconds = value;
      button.style.setProperty('--length', `${58 + (42 * value) / longest}%`);
      button.innerHTML =
        '<span class="paper"></span><span class="roll"></span>' +
        `<span class="seconds">${value}秒</span><span class="best"></span>`;
      button.addEventListener('click', () => startCountdown(value));
      const item = document.createElement('li');
      item.append(button);
      $('durations').append(item);
    }
  }

  // --- 設定 ---

  function applyBackground() {
    $('backdrop').dataset.bg = background.get();
  }

  function applyPoop() {
    Effects.setDesign(poop.get());
    Poop.draw($('mascot'), 0, poop.get());
  }

  function buildOptions(container, name, options, store, createPreview, apply) {
    for (const { id, label } of options) {
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = id;
      input.checked = store.get() === id;
      input.addEventListener('change', () => {
        store.set(id);
        apply();
      });
      const text = document.createElement('span');
      text.textContent = label;
      const option = document.createElement('label');
      option.className = 'option';
      option.append(input, createPreview(id), text);
      container.append(option);
    }
  }

  function backgroundPreview(id) {
    const preview = document.createElement('div');
    preview.className = 'preview';
    preview.dataset.bg = id;
    return preview;
  }

  function poopPreview(id) {
    const preview = document.createElement('canvas');
    preview.className = 'preview';
    preview.width = preview.height = 240;
    Poop.draw(preview, 0, id);
    return preview;
  }

  function showSettings() {
    phase = 'settings';
    show('settings');
    screens.settings.scrollTop = 0;
    $('settings-title').focus();
  }

  // --- カウントダウン ---

  function setCue(text, className) {
    cueEl.textContent = text;
    cueEl.className = 'cue';
    void cueEl.offsetWidth; // 同じアニメーションを最初から再生させる
    if (className) cueEl.classList.add(className);
  }

  function startCountdown(value) {
    clearTimers();
    Effects.clear();
    Sound.unlock();
    seconds = value;
    count = 0;
    phase = 'countdown';
    countEl.textContent = '0';
    countEl.style.visibility = 'hidden';
    renderTimer(seconds * 1000);
    show('play');

    [3, 2, 1].forEach((n, i) => {
      later(() => {
        setCue(String(n), 'show');
        Sound.count();
      }, i * COUNTDOWN_STEP_MS);
    });
    later(startPlaying, 3 * COUNTDOWN_STEP_MS);
  }

  // --- プレイ ---

  function startPlaying() {
    phase = 'playing';
    endAt = performance.now() + seconds * 1000;
    countEl.style.visibility = '';
    setCue('GO!', 'go');
    Sound.go();
    later(() => setCue(''), GO_VISIBLE_MS);
    later(finish, seconds * 1000);
    requestAnimationFrame(tick);
  }

  function renderTimer(remainingMs) {
    const remaining = Math.ceil(remainingMs / 1000);
    $('timer-text').textContent = remaining;
    $('timer-text').classList.toggle('hurry', remaining <= 3);
    const used = 1 - remainingMs / (seconds * 1000);
    $('timer-paper').style.transform = `translateX(${-used * 100}%)`;
  }

  function tick() {
    if (phase !== 'playing') return;
    renderTimer(Math.max(0, endAt - performance.now()));
    requestAnimationFrame(tick);
  }

  function hit(x, y) {
    if (phase !== 'playing') return;
    // タイマーの発火が遅れても、時間切れ後のタップは数えない
    if (performance.now() >= endAt) {
      finish();
      return;
    }
    count += 1;
    const tier = tierOf(count);
    countEl.textContent = count;
    bumpCount(tier);
    // 拡大アニメーションの影響を受けない offset で下端を求める
    Effects.burst(x, y, tier, count, countEl.offsetTop + countEl.offsetHeight * 1.15);
    Sound.unlock();
    Sound.tap(tier);
  }

  function bumpCount(tier) {
    if (calmMotion.matches || !countEl.animate) return;
    countAnimation?.cancel();
    const scale = [1.06, 1.2, 1.35][tier];
    countAnimation = countEl.animate(
      [{ transform: `scale(${scale})` }, { transform: 'scale(1)' }],
      { duration: [90, 260, 500][tier], easing: 'ease-out' },
    );
  }

  // --- 結果 ---

  function finish() {
    if (phase !== 'playing') return;
    clearTimers();
    phase = 'result';
    const previous = best.get(seconds);
    const isBest = best.submit(seconds, count);

    screens.result.classList.toggle('is-best', isBest);
    $('result-title').textContent = isBest ? '自己ベスト更新！' : `${seconds}秒、おしまい！`;
    $('score').textContent = count;
    $('result-best').textContent = isBest
      ? previous ? `前のベスト ${previous}回より +${count - previous}回` : `${seconds}秒の初記録`
      : `${seconds}秒のベスト ${previous}回`;
    $('result-pace').textContent = `1秒あたり ${perSecond(count, seconds)}回`;

    // 連打の勢いでボタンを押してしまうのを防ぐ
    const buttons = [$('retry'), $('back')];
    buttons.forEach((b) => { b.disabled = true; });
    later(() => buttons.forEach((b) => { b.disabled = false; }), RESULT_LOCK_MS);

    show('result');
    $('result-title').focus();
    Sound.finish(isBest);
    if (isBest) {
      [[0.25, 0.3], [0.75, 0.25], [0.5, 0.2]].forEach(([x, y], i) => {
        later(() => Effects.burst(innerWidth * x, innerHeight * y, 2), i * 180);
      });
    }
  }

  // --- 入力 ---

  // pointerdown は指ごとに発火するので、複数の指の連打も数えられる
  screens.play.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    hit(event.clientX, event.clientY);
  });
  // iOS の拡大・虫眼鏡を防ぐ
  screens.play.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (event) => event.preventDefault());
  screens.play.addEventListener('contextmenu', (event) => event.preventDefault());

  document.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || (phase !== 'playing' && phase !== 'countdown')) return;
    event.preventDefault();
    if (event.repeat) return;
    hit(
      innerWidth * (0.25 + Math.random() * 0.5),
      innerHeight * (0.35 + Math.random() * 0.4),
    );
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (phase === 'playing' || phase === 'countdown')) {
      showHome('画面が切り替わったので中断しました');
    }
  });

  $('retry').addEventListener('click', () => startCountdown(seconds));
  $('back').addEventListener('click', () => showHome());

  $('open-settings').addEventListener('click', showSettings);
  $('close-settings').addEventListener('click', () => showHome());

  // --- 消音 ---

  const SPEAKER = '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>';
  const icon = (extra) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${SPEAKER}${extra}</svg>`;

  function setMuted(muted) {
    Sound.setMuted(muted);
    const button = $('mute');
    button.dataset.muted = muted;
    button.setAttribute('aria-label', muted ? '音を出す' : '音を消す');
    button.innerHTML = icon(muted ? '<path d="M16.5 9.5l5 5m0-5l-5 5"/>' : '<path d="M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>');
  }

  $('mute').addEventListener('click', () => {
    const muted = $('mute').dataset.muted !== 'true';
    setMuted(muted);
    try {
      storage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // 保存できなくても今回の設定は効く
    }
    $('mute').blur(); // 次のスペースキーで切り替わらないようにする
  });

  let savedMute = false;
  try {
    savedMute = storage.getItem(MUTE_KEY) === '1';
  } catch {
    savedMute = false;
  }

  applyBackground();
  applyPoop();
  buildOptions($('background-options'), 'background', BACKGROUNDS, background, backgroundPreview, applyBackground);
  buildOptions($('poop-options'), 'poop', POOPS, poop, poopPreview, applyPoop);
  buildDurations();
  setMuted(savedMute);
  showHome();
})();
