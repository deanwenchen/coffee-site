(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const screenshotMode = params.get('screenshot') === '1';
  const forcedP = params.has('p') ? clamp(parseFloat(params.get('p')), 0, 1) : null;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = params.get('reducedMotion') === '1' || reducedMotionQuery.matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

  const loader = document.getElementById('stage-loader');
  const header = document.getElementById('corner-header');
  const brandHome = document.getElementById('brand-home');

  // Bilingual UI: zh-CN is the default; brand wordmark stays untranslated.
  const I18N = {
    zh: {
      docTitle: 'Kumo Roastery · 京都小批量直火手冲咖啡馆',
      coverSub: '京都鸭川西 · 小批量直火手冲',
      navMenu: '当季豆单',
      navReserve: '预约品鉴',
      backToTop: '回到顶部',
      menuTitle: '当季直火手冲豆单',
      bean1Title: '耶加雪菲 · 沃卡村日晒',
      bean2Title: '粉红波旁 · 薇拉高原水洗',
      bean3Title: '波奎特 · 高海拔水洗艺伎',
      bean4Title: '京都冬日 · 町家季节拼配',
    },
    ja: {
      docTitle: 'Kumo Roastery · 京都・小ロット直火ハンドドリップの珈琲店',
      coverSub: '京都・鴨川西岸 ／ 小ロット直火ハンドドリップ',
      navMenu: '今季の豆',
      navReserve: '試飲のご予約',
      backToTop: 'ページ上部へ',
      menuTitle: '今季の直火ハンドドリップ豆',
      bean1Title: 'イルガチェフェ・ウォカ村 ナチュラル',
      bean2Title: 'ピンクブルボン・ウィラ高原 ウォッシュド',
      bean3Title: 'ボケテ・高標高ウォッシュド ゲイシャ',
      bean4Title: '京都の冬・町家シーズナルブレンド',
    },
  };
  const LANG_STORAGE_KEY = 'kumo.lang';
  const SUPPORTED_LANGS = ['zh', 'ja'];
  const HTML_LANG = { zh: 'zh-CN', ja: 'ja' };

  const i18nNodes = Array.from(document.querySelectorAll('[data-i18n]'));
  // Attribute-only labels (e.g. aria-label) translated without touching textContent.
  const i18nAriaNodes = Array.from(document.querySelectorAll('[data-i18n-aria]'));
  // Subtrees that stay Chinese in this phase; in ja mode they get an explicit lang="zh-CN".
  const zhSubtreeNodes = Array.from(document.querySelectorAll('[data-zh-subtree]'));
  const langButtons = Array.from(document.querySelectorAll('.lang-btn'));

  function getStoredLang() {
    try {
      const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
      return SUPPORTED_LANGS.indexOf(stored) !== -1 ? stored : 'zh';
    } catch (err) {
      return 'zh';
    }
  }

  function applyLanguage(code) {
    const dict = I18N[code] || I18N.zh;
    const rootLang = HTML_LANG[code] || HTML_LANG.zh;
    document.documentElement.lang = rootLang;

    // Remaining Chinese copy must not be announced as Japanese: mark those
    // subtrees explicitly, and clear the override back in zh mode.
    zhSubtreeNodes.forEach((el) => {
      if (code === 'zh') {
        el.removeAttribute('lang');
      } else {
        el.setAttribute('lang', 'zh-CN');
      }
    });

    i18nNodes.forEach((el) => {
      const value = dict[el.dataset.i18n];
      if (value === undefined) return;
      el.textContent = value;
      // Translated nodes sit inside lang="zh-CN" containers in ja mode; label
      // them with the page language so assistive tech reads them correctly.
      if (code === 'zh') {
        el.removeAttribute('lang');
      } else {
        el.setAttribute('lang', rootLang);
      }
    });

    i18nAriaNodes.forEach((el) => {
      const value = dict[el.dataset.i18nAria];
      if (value === undefined) return;
      el.setAttribute('aria-label', value);
    });

    langButtons.forEach((btn) => {
      const selected = btn.dataset.lang === code;
      btn.setAttribute('aria-checked', String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });
  }

  function setLanguage(code, persist) {
    const next = SUPPORTED_LANGS.indexOf(code) !== -1 ? code : 'zh';
    applyLanguage(next);
    if (persist) {
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch (err) {
        /* storage may be unavailable (private mode); language still applies for the session */
      }
    }
  }

  const langArrowStep = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
  langButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang, true));
    btn.addEventListener('keydown', (e) => {
      const step = langArrowStep[e.key];
      if (!step) return;
      e.preventDefault();
      const nextIndex = (index + step + langButtons.length) % langButtons.length;
      const target = langButtons[nextIndex];
      setLanguage(target.dataset.lang, true);
      target.focus();
    });
  });

  // Restore the saved language (or default zh-CN) before first paint of the UI.
  setLanguage(getStoredLang(), false);

  const scenes = {
    1: document.getElementById('scene-1'),
    2: document.getElementById('scene-2'),
    3: document.getElementById('scene-3'),
    4: document.getElementById('scene-4'),
    5: document.getElementById('scene-5'),
  };

  const layers = {
    s1Scene: document.getElementById('s1-scene'),
    s1Title: document.getElementById('s1-title-plane'),
    s1Mid: document.getElementById('s1-mid'),
    s1Near: document.getElementById('s1-near'),

    s2Scene: document.getElementById('s2-scene'),
    s2Mid: document.getElementById('s2-mid'),
    s2Near: document.getElementById('s2-near'),

    s3Scene: document.getElementById('s3-scene'),
    s3Mid: document.getElementById('s3-mid'),
    s3Near: document.getElementById('s3-near'),

    s4Scene: document.getElementById('s4-scene'),
    s4Mid: document.getElementById('s4-mid'),
    s4Near: document.getElementById('s4-near'),

    s5Scene: document.getElementById('s5-scene'),
    s5Mid: document.getElementById('s5-mid'),
    s5Near: document.getElementById('s5-near'),

    wipe12: document.getElementById('wipe-12'),
    wipe23: document.getElementById('wipe-23'),
    wipe34: document.getElementById('wipe-34'),
    wipe45L: document.getElementById('wipe-45-left'),
    wipe45R: document.getElementById('wipe-45-right'),
  };

  const beats = {
    2: document.getElementById('beat-2'),
    3: document.getElementById('beat-3'),
    4: document.getElementById('beat-4'),
    5: document.getElementById('beat-5'),
  };

  // Timeline windows matching qa_capture transitions:
  // T12: 0.14..0.20, T23: 0.36..0.42, T34: 0.58..0.64, T45: 0.80..0.86
  const T = {
    t12Start: 0.14,
    t12End: 0.20,
    t23Start: 0.36,
    t23End: 0.42,
    t34Start: 0.58,
    t34End: 0.64,
    t45Start: 0.80,
    t45Swap: 0.83,
    t45End: 0.86,
  };

  let targetP = forcedP !== null ? forcedP : getScrollP();
  let currentP = targetP;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let rafId = null;

  function clamp(v, lo, hi) {
    if (!Number.isFinite(v)) return lo;
    return Math.min(hi, Math.max(lo, v));
  }

  function mapRange(v, inMin, inMax) {
    return clamp((v - inMin) / (inMax - inMin), 0, 1);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function getScrollP() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / maxScroll, 0, 1);
  }

  function setActive(el, active) {
    if (!el) return;
    if (active) {
      el.classList.add('is-active');
      el.style.visibility = 'visible';
    } else {
      el.classList.remove('is-active');
      el.style.visibility = 'hidden';
      el.style.willChange = 'auto';
      el.style.filter = 'none';
      el.style.clipPath = 'none';
    }
  }

  function setBeat(el, opacity, yPx, isCentered, interactive) {
    if (!el) return;
    const visible = opacity > 0.01;
    el.classList.toggle('is-active', visible);
    el.classList.toggle('is-interactive', Boolean(interactive && opacity > 0.5));
    el.style.opacity = visible ? opacity.toFixed(3) : '0';
    el.style.visibility = visible ? 'visible' : 'hidden';
    const isMobile = window.innerWidth <= 768;
    if (isCentered && !isMobile) {
      el.style.transform = `translate3d(-50%, ${yPx.toFixed(2)}px, 0)`;
    } else {
      el.style.transform = `translate3d(0, ${yPx.toFixed(2)}px, 0)`;
    }
  }

  function beatEnvelope(p, fadeInStart, fullStart, fullEnd, fadeOutEnd) {
    if (p <= fadeInStart || p >= fadeOutEnd) return 0;
    if (p < fullStart) return easeOutCubic(mapRange(p, fadeInStart, fullStart));
    if (p > fullEnd) return 1 - easeInOutCubic(mapRange(p, fullEnd, fadeOutEnd));
    return 1;
  }

  function render(p) {
    const px = reducedMotion || coarsePointer ? 0 : smoothPX;
    const py = reducedMotion || coarsePointer ? 0 : smoothPY;

    // 1. Header visibility (completely hidden + inert at p = 0)
    const showHeader = p >= 0.085;
    header.classList.toggle('is-visible', showHeader);
    if (showHeader) {
      header.removeAttribute('inert');
    } else {
      header.setAttribute('inert', '');
    }

    // Adaptive header ink theme per scene background
    const useDarkHeader = p >= 0.16 && p < 0.39;
    header.classList.toggle('theme-dark', useDarkHeader);
    header.classList.toggle('theme-light', !useDarkHeader);

    // 2. Scene visibility & strict wipe windows (zero pre-activation padding)
    const s1On = p < T.t12End;
    const s2On = p >= T.t12Start && p < T.t23End;
    const s3On = p >= T.t23Start && p < T.t34End;
    const s4On = p >= T.t34Start && p < T.t45Swap;
    const s5On = p >= T.t45Swap;

    setActive(scenes[1], s1On);
    setActive(scenes[2], s2On);
    setActive(scenes[3], s3On);
    setActive(scenes[4], s4On);
    setActive(scenes[5], s5On);

    // Clear z-index ordering so incoming scene always stacks cleanly above outgoing during wipes
    scenes[1].style.zIndex = '10';
    scenes[2].style.zIndex = '12';
    scenes[3].style.zIndex = '14';
    scenes[4].style.zIndex = '16';
    scenes[5].style.zIndex = '18';

    // Reset clip-paths on active scenes before transition overrides
    if (s1On) scenes[1].style.clipPath = 'none';
    if (s2On) scenes[2].style.clipPath = 'none';
    if (s3On) scenes[3].style.clipPath = 'none';
    if (s4On) scenes[4].style.clipPath = 'none';
    if (s5On) scenes[5].style.clipPath = 'none';

    // === SCENE 1: Kyoto Machiya Cover ===
    if (s1On) {
      const u = mapRange(p, 0, T.t12End);
      const motion = reducedMotion ? 0 : u;
      const sc1 = lerp(1.0, 1.07, motion);
      const tx1 = lerp(0, -1.6, motion) + px * 0.45;
      const ty1 = lerp(0, -0.8, motion) + py * 0.35;
      layers.s1Scene.style.transform = `translate3d(${tx1.toFixed(3)}%, ${ty1.toFixed(3)}%, 0) scale(${sc1.toFixed(4)})`;

      // Monumental Z-sandwiched cover title drifts out cleanly before transition
      const titleFade = 1 - easeInOutCubic(mapRange(p, 0.045, 0.125));
      const titleY = reducedMotion ? 0 : lerp(0, -6.5, mapRange(p, 0, 0.13));
      const titleScale = reducedMotion ? 1 : lerp(1.0, 1.05, mapRange(p, 0, 0.13));
      layers.s1Title.style.opacity = titleFade.toFixed(3);
      layers.s1Title.style.visibility = titleFade > 0.01 ? 'visible' : 'hidden';
      layers.s1Title.style.transform = `translate3d(${(px * -0.35).toFixed(3)}%, ${(titleY + py * -0.25).toFixed(3)}%, 0) scale(${titleScale.toFixed(4)})`;

      // Grounded stone lantern & bonsai (z-mid): overlaps bottom of title, pushes down-left as we enter
      const midTx = lerp(0, -4.5, motion) - px * 1.1;
      const midTy = lerp(1.8, 9.5, motion) - py * 0.7;
      const midSc = lerp(1.02, 1.12, motion);
      layers.s1Mid.style.transform = `translate3d(${midTx.toFixed(3)}%, ${midTy.toFixed(3)}%, 0) scale(${midSc.toFixed(4)})`;

      // Indigo noren + maple (z-near): lifts upward as visitor steps under the eaves
      const nearLift = reducedMotion ? 0 : easeInOutCubic(mapRange(p, 0.01, 0.15));
      const nearTx = lerp(0, -3.5, nearLift) - px * 2.1;
      const nearTy = lerp(-1.2, -28, nearLift) - py * 1.2;
      const nearSc = lerp(1.01, 1.09, nearLift);
      layers.s1Near.style.transform = `translate3d(${nearTx.toFixed(3)}%, ${nearTy.toFixed(3)}%, 0) scale(${nearSc.toFixed(4)})`;
    }

    // === TRANSITION 1 -> 2: Solid Vertical Cedar Sliding Door (Right -> Left) ===
    const w12On = p >= T.t12Start && p < T.t12End;
    setActive(layers.wipe12, w12On);
    if (w12On) {
      const t = easeInOutCubic(mapRange(p, T.t12Start, T.t12End));
      // Solid cedar spine spans 34.2%..65.7% (center 50%). Sweep center from 118% -> -18%
      const tx = lerp(68, -68, t);
      layers.wipe12.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scale(1.04)`;
      // Clip incoming Scene 2 strictly at the solid door spine center (50 + tx)%
      const seamLeft = clamp(50 + tx, 0, 100);
      scenes[2].style.clipPath = `inset(0 0 0 ${seamLeft.toFixed(3)}%)`;
    }

    // === SCENE 2: Roasting Craft ===
    if (s2On) {
      const u = mapRange(p, T.t12End, T.t23Start);
      const m = reducedMotion ? 0.5 : u;
      const sc2 = lerp(1.01, 1.07, m);
      const tx2 = lerp(1.2, -1.6, m) + px * 0.45;
      const ty2 = lerp(0.4, -0.9, m) + py * 0.35;
      layers.s2Scene.style.transform = `translate3d(${tx2.toFixed(3)}%, ${ty2.toFixed(3)}%, 0) scale(${sc2.toFixed(4)})`;

      // Burlap sack (z-mid, bottom-left): drifts faster outward down-left
      const midTx = lerp(-1.0, -5.2, m) - px * 1.15;
      const midTy = lerp(1.5, 6.2, m) - py * 0.7;
      layers.s2Mid.style.transform = `translate3d(${midTx.toFixed(3)}%, ${midTy.toFixed(3)}%, 0) scale(${lerp(1.0, 1.06, m).toFixed(4)})`;

      // Copper pendant & cedar reveal (z-near, right border): asymmetric outward tuck on right
      const nearTx = lerp(0.5, 6.5, m) - px * 2.0;
      const nearTy = lerp(0.0, -2.2, m) - py * 1.1;
      layers.s2Near.style.transform = `translate3d(${nearTx.toFixed(3)}%, ${nearTy.toFixed(3)}%, 0) scale(${lerp(1.0, 1.06, m).toFixed(4)})`;
    }
    const b2Op = beatEnvelope(p, 0.195, 0.225, 0.335, 0.365);
    setBeat(beats[2], b2Op, reducedMotion ? 0 : lerp(18, -8, mapRange(p, 0.20, 0.36)), false, false);

    // === TRANSITION 2 -> 3: Solid Horizontal Hinoki Counter Slab (Bottom -> Top) ===
    const w23On = p >= T.t23Start && p < T.t23End;
    setActive(layers.wipe23, w23On);
    if (w23On) {
      const t = easeInOutCubic(mapRange(p, T.t23Start, T.t23End));
      // Solid horizontal band spans 34.5%..71.1% (center 52.8%). Sweep center from 120% -> -20%
      const ty = lerp(68, -72, t);
      layers.wipe23.style.transform = `translate3d(0, ${ty.toFixed(3)}%, 0) scale(1.04)`;
      const seamTop = clamp(52.8 + ty, 0, 100);
      scenes[3].style.clipPath = `inset(${seamTop.toFixed(3)}% 0 0 0)`;
    }

    // === SCENE 3: Pour-Over Close-Up ===
    if (s3On) {
      const u = mapRange(p, T.t23End, T.t34Start);
      const m = reducedMotion ? 0.5 : u;
      const sc3 = lerp(1.0, 1.065, m);
      const tx3 = lerp(-1.2, 1.4, m) + px * 0.45;
      const ty3 = lerp(0.6, -0.9, m) + py * 0.35;
      layers.s3Scene.style.transform = `translate3d(${tx3.toFixed(3)}%, ${ty3.toFixed(3)}%, 0) scale(${sc3.toFixed(4)})`;

      // Bizen stoneware cup (z-mid, bottom-right)
      const midTx = lerp(-1.5, 4.5, m) - px * 1.1;
      const midTy = lerp(1.5, 5.8, m) - py * 0.7;
      layers.s3Mid.style.transform = `translate3d(${midTx.toFixed(3)}%, ${midTy.toFixed(3)}%, 0) scale(${lerp(1.0, 1.06, m).toFixed(4)})`;

      // Softly defocused stoneware canister & botanical sprig (z-near, tucked outward lower-right clear of copy)
      const nearTx = lerp(3.2, 9.2, m) - px * 2.1;
      const nearTy = lerp(4.2, 7.8, m) - py * 1.0;
      layers.s3Near.style.transform = `translate3d(${nearTx.toFixed(3)}%, ${nearTy.toFixed(3)}%, 0) scale(${lerp(1.0, 1.06, m).toFixed(4)})`;
    }
    const b3Op = beatEnvelope(p, 0.415, 0.445, 0.555, 0.585);
    setBeat(beats[3], b3Op, reducedMotion ? 0 : lerp(18, -8, mapRange(p, 0.42, 0.58)), false, false);

    // === TRANSITION 3 -> 4: Solid Vertical Hinoki Pillar (Left -> Right) ===
    const w34On = p >= T.t34Start && p < T.t34End;
    setActive(layers.wipe34, w34On);
    if (w34On) {
      const t = easeInOutCubic(mapRange(p, T.t34Start, T.t34End));
      // Solid pillar spans 46.35%..53.85% (center 50.1%). ScaleX(1.5) widens opaque spine to ~11.2%
      const tx = lerp(-58, 58, t);
      layers.wipe34.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scaleX(1.5) scaleY(1.04)`;
      const seamRight = clamp(100 - (50.1 + tx), 0, 100);
      scenes[4].style.clipPath = `inset(0 ${seamRight.toFixed(3)}% 0 0)`;
    }

    // === SCENE 4: Machiya Lounge & Moss Courtyard (Window Aperture Split) ===
    if (s4On) {
      const u = mapRange(p, T.t34End, T.t45Start);
      const m = reducedMotion ? 0.5 : u;
      // Distant courtyard zooms subtly forward through the wooden window frame
      const sc4 = lerp(1.0, 1.06, m);
      const tx4 = lerp(0.8, -1.2, m) + px * 0.45;
      const ty4 = lerp(0.4, -0.7, m) + py * 0.35;
      layers.s4Scene.style.transform = `translate3d(${tx4.toFixed(3)}%, ${ty4.toFixed(3)}%, 0) scale(${sc4.toFixed(4)})`;

      // Cedar engawa bench + Bizen cup (z-mid, bottom-left)
      const midTx = lerp(-1.2, -5.8, m) - px * 1.15;
      const midTy = lerp(1.2, 6.2, m) - py * 0.7;
      layers.s4Mid.style.transform = `translate3d(${midTx.toFixed(3)}%, ${midTy.toFixed(3)}%, 0) scale(${lerp(1.0, 1.07, m).toFixed(4)})`;

      // Full-frame wooden window aperture shell (z-near) pushes outward as camera glides forward
      const nearSc = lerp(1.0, 1.085, m);
      const nearTx = -px * 1.75;
      const nearTy = -py * 1.05;
      layers.s4Near.style.transform = `translate3d(${nearTx.toFixed(3)}%, ${nearTy.toFixed(3)}%, 0) scale(${nearSc.toFixed(4)})`;
    }
    const b4Op = beatEnvelope(p, 0.635, 0.665, 0.775, 0.802);
    setBeat(beats[4], b4Op, reducedMotion ? 0 : lerp(18, -8, mapRange(p, 0.64, 0.80)), false, false);

    // === TRANSITION 4 -> 5: Symmetrical Parting Shoji Lattice Doors ===
    const w45On = p >= T.t45Start && p < T.t45End;
    setActive(layers.wipe45L, w45On);
    setActive(layers.wipe45R, w45On);
    if (w45On) {
      // Each shoji panel is 34.3% wide. At scaleX(1.56) from outer edge, each solid panel covers 53.5% width.
      // Close from offscreen (-56% / +56%) to fully closed (0% / 0%) by p = 0.827, hold closed across swap 0.830, then open cleanly to offscreen by 0.860.
      let closedAmount = 0;
      if (p < 0.827) {
        closedAmount = easeInOutCubic(mapRange(p, T.t45Start, 0.827));
      } else if (p <= 0.833) {
        closedAmount = 1;
      } else {
        closedAmount = 1 - easeInOutCubic(mapRange(p, 0.833, T.t45End));
      }
      const offset = lerp(56, 0, closedAmount);
      layers.wipe45L.style.transform = `translate3d(${(-offset).toFixed(3)}%, 0, 0) scaleX(1.56) scaleY(1.04)`;
      layers.wipe45R.style.transform = `translate3d(${offset.toFixed(3)}%, 0, 0) scaleX(1.56) scaleY(1.04)`;
    }

    // === SCENE 5: Twilight Bar Finale ===
    if (s5On) {
      const u = mapRange(p, T.t45End, 1.0);
      const m = reducedMotion ? 0.5 : u;
      const sc5 = lerp(1.04, 1.0, m);
      const tx5 = lerp(0.8, -0.6, m) + px * 0.4;
      const ty5 = lerp(0.5, -0.4, m) + py * 0.3;
      layers.s5Scene.style.transform = `translate3d(${tx5.toFixed(3)}%, ${ty5.toFixed(3)}%, 0) scale(${sc5.toFixed(4)})`;

      // Foreground tasting table cup (z-mid, bottom-right)
      const midTx = lerp(4.2, 0.5, m) - px * 1.1;
      const midTy = lerp(4.8, 1.0, m) - py * 0.65;
      layers.s5Mid.style.transform = `translate3d(${midTx.toFixed(3)}%, ${midTy.toFixed(3)}%, 0) scale(${lerp(1.06, 1.01, m).toFixed(4)})`;

      // Washi pendant lantern top-right + cedar post far-left (z-near)
      const nearTx = lerp(2.2, 0.0, m) - px * 1.9;
      const nearTy = lerp(-2.5, 0.0, m) - py * 1.0;
      layers.s5Near.style.transform = `translate3d(${nearTx.toFixed(3)}%, ${nearTy.toFixed(3)}%, 0) scale(${lerp(1.06, 1.01, m).toFixed(4)})`;
    }
    const b5Op = p >= 0.855 ? easeOutCubic(mapRange(p, 0.855, 0.89)) : 0;
    setBeat(beats[5], b5Op, reducedMotion ? 0 : lerp(16, 0, mapRange(p, 0.855, 0.92)), true, true);
  }

  function tick() {
    if (screenshotMode || reducedMotion) {
      currentP = targetP;
      smoothPX = 0;
      smoothPY = 0;
      render(currentP);
      rafId = null;
      return;
    }

    currentP += (targetP - currentP) * 0.14;
    smoothPX += (pointerX - smoothPX) * 0.09;
    smoothPY += (pointerY - smoothPY) * 0.09;

    if (Math.abs(targetP - currentP) < 0.00015) currentP = targetP;
    render(currentP);

    if (
      Math.abs(targetP - currentP) > 0.00015 ||
      Math.abs(pointerX - smoothPX) > 0.001 ||
      Math.abs(pointerY - smoothPY) > 0.001
    ) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function requestRender() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  // Scroll & Pointer bindings
  if (forcedP === null) {
    window.addEventListener('scroll', () => {
      targetP = getScrollP();
      requestRender();
    }, { passive: true });
  }

  window.addEventListener('resize', () => {
    if (forcedP === null) targetP = getScrollP();
    render(currentP);
  });

  if (!coarsePointer && !screenshotMode) {
    window.addEventListener('pointermove', (e) => {
      if (reducedMotion) return;
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
      requestRender();
    }, { passive: true });
  }

  reducedMotionQuery.addEventListener('change', (e) => {
    if (params.get('reducedMotion') !== '1') {
      reducedMotion = e.matches;
      render(currentP);
    }
  });

  // Top-left wordmark returns smoothly to cover
  brandHome.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  // Back-to-top floating control: fades in once the cover has scrolled away.
  const backToTop = document.getElementById('back-to-top');
  if (backToTop) {
    let toTopVisible = false;
    let toTopRaf = 0;

    const syncBackToTop = () => {
      toTopRaf = 0;
      const past = window.scrollY > window.innerHeight;
      if (past !== toTopVisible) {
        toTopVisible = past;
        backToTop.classList.toggle('is-visible', past);
      }
    };

    // Passive listener + rAF coalescing: never read layout inside the event handler itself.
    window.addEventListener('scroll', () => {
      if (!toTopRaf) toTopRaf = requestAnimationFrame(syncBackToTop);
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (!toTopRaf) toTopRaf = requestAnimationFrame(syncBackToTop);
    });

    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });

    syncBackToTop();
  }

  // Native <dialog> controllers
  const reserveDialog = document.getElementById('reserve-dialog');
  const menuDialog = document.getElementById('menu-dialog');
  const reserveForm = document.getElementById('reserve-form');
  const reserveReceipt = document.getElementById('reserve-receipt');
  const receiptSummary = document.getElementById('receipt-summary');
  const receiptCode = document.getElementById('receipt-code');
  const reserveEditBtn = document.getElementById('reserve-edit-btn');
  const resDate = document.getElementById('res-date');
  const resBean = document.getElementById('res-bean');

  // Set default date to tomorrow
  const tomorrow = new Date(Date.now() + 86400_000);
  const isoTomorrow = tomorrow.toISOString().slice(0, 10);
  if (resDate) {
    resDate.min = new Date().toISOString().slice(0, 10);
    resDate.value = isoTomorrow;
  }

  function openDialogById(id) {
    const dlg = document.getElementById(id);
    if (!dlg) return;
    [reserveDialog, menuDialog].forEach((other) => {
      if (other && other !== dlg && other.open) other.close();
    });
    if (!dlg.open) dlg.showModal();
  }

  document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => openDialogById(btn.dataset.openDialog));
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg && dlg.open) dlg.close();
    });
  });

  [reserveDialog, menuDialog].forEach((dlg) => {
    if (!dlg) return;
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  document.querySelectorAll('[data-pick-bean]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (resBean) resBean.value = btn.dataset.pickBean;
      openDialogById('reserve-dialog');
    });
  });

  if (reserveForm) {
    reserveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!reserveForm.reportValidity()) return;
      const fd = new FormData(reserveForm);
      const code = `KUMO-${String(Math.floor(1000 + Math.random() * 9000))}`;
      receiptSummary.textContent =
        `${fd.get('name')} 您好，已为您保留 ${fd.get('date')} ${fd.get('slot')} · ${fd.get('guests')}，` +
        `预选豆款「${fd.get('bean')}」。确认函将发送至 ${fd.get('contact')}，请提前十分钟到店。`;
      receiptCode.textContent = `席位编号 ${code}`;
      reserveForm.hidden = true;
      reserveReceipt.hidden = false;
    });
  }

  if (reserveEditBtn) {
    reserveEditBtn.addEventListener('click', () => {
      reserveReceipt.hidden = true;
      reserveForm.hidden = false;
    });
  }

  // Boot loader gating + deterministic ?screenshot=1 QA hook
  function waitImageLoaded(img, timeoutMs = 8000) {
    if (!img || (img.complete && img.naturalWidth > 0)) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        img.removeEventListener('load', done);
        img.removeEventListener('error', done);
        resolve();
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, timeoutMs);
    });
  }

  function warmDecodeOffscreen() {
    const allImgs = Array.from(document.querySelectorAll('img.layer'));
    allImgs.forEach((img) => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }

  function getVisibleImages() {
    return Array.from(document.querySelectorAll('img.layer')).filter((img) => {
      const scene = img.closest('.scene');
      if (scene) return scene.classList.contains('is-active');
      return img.classList.contains('is-active');
    });
  }

  // Render initial state immediately
  render(currentP);

  if (screenshotMode) {
    loader.style.display = 'none';
    const visImgs = getVisibleImages();
    Promise.all([
      ...visImgs.map((img) => waitImageLoaded(img, 12000)),
      document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
    ]).then(() => {
      render(currentP);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = 'screenshot-ready';
        });
      });
    });
  } else {
    const beat0Imgs = [layers.s1Scene, layers.s1Mid, layers.s1Near];
    Promise.all(beat0Imgs.map((img) => waitImageLoaded(img, 5000))).then(() => {
      loader.classList.add('is-ready');
      warmDecodeOffscreen();
    });
  }
})();
