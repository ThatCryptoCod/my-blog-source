/* ==========================================================
   Minecraft 博客增强脚本
   ========================================================== */
(() => {
  'use strict';

  /* ═══════════════════════════════════════════════════════
     [01] 可调参数
     ═══════════════════════════════════════════════════════ */
  const GHOST_STEP  = 20;      // 残影采样间隔(ms)
  const GHOST_LIFE  = 220;     // 残影存活(ms)
  const COMBO_RESET = 1200;    // 连击重置(ms)

  const BUFF_MS     = 3000;    // 火焰附加持续(ms)
  const DAY_MS      = 180000;  // 白天 3 分钟
  const NIGHT_MS    = 120000;  // 夜晚 2 分钟

  const ATTACKS = [
    { name: 'sword-slash-1', ms: 520, end: -130 },
    { name: 'sword-slash-2', ms: 520, end: 20   },
    { name: 'sword-slash-3', ms: 460, end: 0    },
  ];

   const FIRE_RADIUS = 7;
  const FIRE_COLORS = ['#fffbe6', '#ffe066', '#ffb300', '#ff7a00', '#ff4400', '#d61a00'];

  /* ═══════════════════════════════════════════════════════
     [02] 工具函数
     ═══════════════════════════════════════════════════════ */
  const getAngle = (el) => {
    const t = getComputedStyle(el).transform;
    if (!t || t === 'none') return 0;
    const m = new DOMMatrixReadOnly(t);
    return Math.atan2(m.b, m.a) * 180 / Math.PI;
  };

  const isArticlePage = () => {
    if (document.body.classList.contains('post')) return true;
    if (document.querySelector('meta[property="og:type"][content="article"]')) return true;
    return !!document.querySelector('#post, #article-container, article.post, .post-content');
  };

  /* ═══════════════════════════════════════════════════════
     [03] 场景素材：房子 / 铁傀儡 / SVG
     ═══════════════════════════════════════════════════════ */

  /* 像素小屋 */
  const house = (x, baseY, w) => {
    const h    = Math.round(w * 0.55);
    const top  = baseY - h;
    const rows = 4;
    const rowH = Math.max(8, Math.round(w * 0.09));
    let roof = '';

    for (let i = 0; i < rows; i++) {
      const rw = Math.round(w * (0.45 + i * 0.18));
      roof += `<rect x="${Math.round(x + (w - rw) / 2)}" y="${top - (rows - i) * rowH}" width="${rw}" height="${rowH}" fill="#7a3b24"/>`;
    }

    const dw = Math.round(w * 0.16);
    const dh = Math.round(h * 0.55);

    return `
      <g>
        ${roof}
        <rect x="${x}" y="${top}" width="${w}" height="${h}" fill="#c9a06a"/>
        <rect x="${x}" y="${top}" width="${w}" height="5" fill="#a8814f"/>
        <rect x="${Math.round(x + (w - dw) / 2)}" y="${baseY - dh}" width="${dw}" height="${dh}" fill="#5b3a24"/>
        <rect x="${Math.round(x + w * 0.14)}" y="${Math.round(top + h * 0.2)}" width="${Math.round(w * 0.15)}" height="${Math.round(h * 0.22)}" fill="#9ed7ff" stroke="#5b3a24" stroke-width="3"/>
        <rect x="${Math.round(x + w * 0.71)}" y="${Math.round(top + h * 0.2)}" width="${Math.round(w * 0.15)}" height="${Math.round(h * 0.22)}" fill="#9ed7ff" stroke="#5b3a24" stroke-width="3"/>
      </g>
    `;
  };

  /* 铁傀儡（按 MC 原版比例重画） */
  const golemSVG = () => `
    <g class="mc-golem">
      <!-- 腿 -->
      <rect x="576" y="252" width="22" height="42" fill="#c3c8cb"/>
      <rect x="602" y="252" width="22" height="42" fill="#c3c8cb"/>
      <rect x="576" y="252" width="22" height="6" fill="#aab1b5"/>
      <rect x="602" y="252" width="22" height="6" fill="#aab1b5"/>
      <rect x="576" y="258" width="5" height="28" fill="#d8dcdd"/>
      <rect x="614" y="258" width="5" height="28" fill="#d8dcdd"/>

      <!-- 脚 -->
      <rect x="572" y="286" width="28" height="8" fill="#9aa1a5"/>
      <rect x="600" y="286" width="28" height="8" fill="#9aa1a5"/>

      <!-- 躯干 -->
      <rect x="562" y="190" width="76" height="66" fill="#c3c8cb"/>
      <rect x="562" y="190" width="76" height="6" fill="#d8dcdd"/>
      <rect x="562" y="190" width="6" height="66" fill="#d8dcdd"/>
      <rect x="632" y="190" width="6" height="66" fill="#aab1b5"/>
      <rect x="562" y="250" width="76" height="6" fill="#9aa1a5"/>

      <!-- 胸甲板 -->
      <rect x="574" y="202" width="52" height="40" fill="#b6bcc0"/>
      <rect x="574" y="202" width="52" height="4" fill="#d8dcdd"/>
      <rect x="574" y="202" width="4" height="40" fill="#d8dcdd"/>
      <rect x="622" y="202" width="4" height="40" fill="#a2a9ad"/>
      <rect x="574" y="238" width="52" height="4" fill="#a2a9ad"/>

      <!-- 铁板裂缝 -->
      <rect x="590" y="214" width="4" height="10" fill="#8d9498"/>
      <rect x="594" y="220" width="6" height="4" fill="#8d9498"/>
      <rect x="610" y="226" width="4" height="8" fill="#8d9498"/>

      <!-- 躯干藤蔓 -->
      <rect x="628" y="208" width="4" height="18" fill="#4e8a2e"/>
      <rect x="632" y="222" width="4" height="12" fill="#62a83e"/>
      <rect x="624" y="204" width="6" height="4" fill="#62a83e"/>

      <!-- 左臂（长到膝盖） -->
      <rect x="534" y="192" width="22" height="76" fill="#c3c8cb"/>
      <rect x="534" y="192" width="6" height="76" fill="#aab1b5"/>
      <rect x="550" y="192" width="6" height="76" fill="#d8dcdd"/>
      <rect x="534" y="192" width="22" height="6" fill="#d8dcdd"/>

      <!-- 右臂 -->
      <rect x="644" y="192" width="22" height="76" fill="#c3c8cb"/>
      <rect x="644" y="192" width="6" height="76" fill="#d8dcdd"/>
      <rect x="660" y="192" width="6" height="76" fill="#aab1b5"/>
      <rect x="644" y="192" width="22" height="6" fill="#d8dcdd"/>

      <!-- 左手 -->
      <rect x="532" y="268" width="26" height="14" fill="#b0b7bb"/>
      <rect x="532" y="268" width="26" height="4" fill="#c9cfd2"/>
      <rect x="538" y="274" width="2" height="8" fill="#8d9498"/>
      <rect x="546" y="274" width="2" height="8" fill="#8d9498"/>

      <!-- 右手 -->
      <rect x="642" y="268" width="26" height="14" fill="#b0b7bb"/>
      <rect x="642" y="268" width="26" height="4" fill="#c9cfd2"/>
      <rect x="650" y="274" width="2" height="8" fill="#8d9498"/>
      <rect x="658" y="274" width="2" height="8" fill="#8d9498"/>

      <!-- 头 -->
      <rect x="578" y="152" width="44" height="38" fill="#c8cdd0"/>
      <rect x="578" y="152" width="44" height="5" fill="#e4e8e9"/>
      <rect x="618" y="152" width="4" height="38" fill="#b0b7bb"/>

      <!-- 粗眉 -->
      <rect x="582" y="160" width="36" height="7" fill="#8d9498"/>
      <rect x="582" y="166" width="36" height="2" fill="#7b8286"/>

      <!-- 眼睛 -->
      <rect x="588" y="170" width="8" height="5" fill="#2b2f31"/>
      <rect x="604" y="170" width="8" height="5" fill="#2b2f31"/>

      <!-- 长鼻 -->
      <rect x="596" y="163" width="8" height="23" fill="#b0b7bb"/>
      <rect x="602" y="163" width="2" height="23" fill="#9aa1a5"/>

      <!-- 下巴 -->
      <rect x="582" y="184" width="34" height="5" fill="#b0b7bb"/>

      <!-- 手臂藤蔓 -->
      <rect x="540" y="212" width="4" height="16" fill="#4e8a2e"/>
      <rect x="544" y="224" width="4" height="10" fill="#62a83e"/>
      <rect x="536" y="220" width="6" height="4" fill="#62a83e"/>
      <rect x="652" y="226" width="4" height="14" fill="#4e8a2e"/>
      <rect x="656" y="238" width="4" height="8" fill="#62a83e"/>

      <!-- 腿藤 -->
      <rect x="608" y="272" width="4" height="10" fill="#4e8a2e"/>
    </g>
  `;

  /* 整片场景 */
  const worldMarkup = () => `
    <svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">
      <!-- 远山 -->
      <path d="M0 300 L0 178 H60 V168 H130 V158 H200 V168 H270 V178 H340 V170 H410 V160 H480 V172 H550 V182 H620 V172 H690 V162 H760 V174 H830 V184 H900 V174 H970 V164 H1040 V176 H1110 V186 H1170 V178 H1200 V300 Z" fill="#8fd06b"/>

      <!-- 中景 -->
      <path d="M0 300 L0 214 H70 V204 H140 V196 H210 V206 H280 V216 H350 V208 H420 V200 H490 V210 H560 V220 H630 V212 H700 V204 H770 V214 H840 V224 H910 V216 H980 V208 H1050 V218 H1120 V226 H1200 V300 Z" fill="#6db84f"/>

      <!-- 前景草地 -->
      <path d="M0 300 L0 244 H60 V236 H120 V244 H180 V238 H240 V230 H300 V240 H360 V248 H420 V242 H480 V234 H540 V242 H600 V250 H660 V244 H720 V236 H780 V244 H840 V252 H900 V246 H960 V238 H1020 V246 H1080 V254 H1140 V248 H1200 V300 Z" fill="#4f9c38" stroke="#3f7f2a" stroke-width="6"/>

      <!-- 村口土路 -->
      <path d="M540 300 H660 L640 266 H560 Z" fill="#8a6a44"/>

      <!-- 树 -->
      <g>
        <rect x="150" y="232" width="10" height="34" fill="#6b4a2b"/>
        <rect x="126" y="206" width="58" height="32" fill="#3f8f3a"/>
        <rect x="138" y="194" width="34" height="16" fill="#4da345"/>
      </g>
      <g>
        <rect x="1016" y="236" width="10" height="34" fill="#6b4a2b"/>
        <rect x="992" y="210" width="58" height="32" fill="#3f8f3a"/>
        <rect x="1004" y="198" width="34" height="16" fill="#4da345"/>
      </g>

      <!-- 村庄 -->
      ${house(300, 268, 112)}
      ${house(432, 280, 86)}
      ${house(700, 274, 118)}
      ${house(838, 282, 80)}

      <!-- 铁傀儡影子 -->
      <rect x="556" y="286" width="88" height="8" fill="#2f5f22" opacity=".35"/>

      <!-- 铁傀儡 -->
      ${golemSVG()}
    </svg>
  `;

  /* ═══════════════════════════════════════════════════════
     [04] 初始化：场景 + HUD
     ═══════════════════════════════════════════════════════ */
  const init = () => {
    const world = document.createElement('div');
    world.className = 'mc-world';
    world.innerHTML = worldMarkup();

    const footer = document.querySelector('#footer, footer');
    if (footer && footer.parentNode) footer.parentNode.insertBefore(world, footer);
    else document.body.appendChild(world);

    /* 攻击力 HUD */
    const hud = document.createElement('div');
    hud.className = 'mc-hud';
    hud.innerHTML = `
      <div class="mc-hud__row">攻击力 <b class="mc-hud__atk">1</b></div>
      <div class="mc-hud__row mc-hud__buff">火焰附加 <b class="mc-hud__time">3.0</b>s · 攻击力 ×2</div>
    `;
    document.body.appendChild(hud);

    const hudAtk  = hud.querySelector('.mc-hud__atk');
    const hudBuff = hud.querySelector('.mc-hud__buff');
    const hudTime = hud.querySelector('.mc-hud__time');

    /* ═══════════════════════════════════════════════════════
       [05] 特效图层与剑光标
       ═══════════════════════════════════════════════════════ */
    const layer = document.createElement('div');
    layer.className = 'sword-slash-container';
    document.body.appendChild(layer);

    const finePointer = window.matchMedia('(pointer: fine)').matches;

    let cursor = null;
    let enabled = false;
    let restoreTimer = 0;

    if (finePointer) {
      cursor = document.createElement('div');
      cursor.className = 'mc-sword-cursor';
      document.body.appendChild(cursor);
    }

    /* ═══════════════════════════════════════════════════════
       [06] 状态：攻击力 / 收势 / 连击
       ═══════════════════════════════════════════════════════ */
    let attack = 1;          // 初始攻击力 1
    let buffEnd = 0;
    let buffRaf = 0;
    let lastAura = 0;
    let lastHud = 0;

    let stance = 0;

    const setStance = (deg) => {
      stance = deg;
      if (cursor) cursor.style.rotate = `${deg}deg`;
    };

    let combo = 0;
    let resetTimer = 0;

    const scheduleReset = () => {
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        combo = 0;
        setStance(0);
      }, COMBO_RESET);
    };

    /* ═══════════════════════════════════════════════════════
       [07] 剑柄坐标 / 火焰粒子
       ═══════════════════════════════════════════════════════ */
    const bladeConfig = () => {
      const cs = getComputedStyle(layer);
      return {
        hx:    (parseFloat(cs.getPropertyValue('--hilt-x')) || 82) / 100 * 64,
        hy:    (parseFloat(cs.getPropertyValue('--hilt-y')) || 76) / 100 * 64,
        len:   parseFloat(cs.getPropertyValue('--blade-len')) || 46,
        angle: (parseFloat(cs.getPropertyValue('--blade-angle')) || -137) * Math.PI / 180,
      };
    };

    const spawnFire = (x, y, t, vx, vy, scale = 1) => {
      const size = Math.max(2, Math.round((3 + Math.random() * 3) * scale));
      const idx  = Math.min(FIRE_COLORS.length - 1, Math.floor(t * FIRE_COLORS.length));

      const s = document.createElement('span');
      s.className = 'mc-spark';
      s.style.left = `${x - size / 2}px`;
      s.style.top  = `${y - size / 2}px`;
      s.style.setProperty('--s', `${size}px`);
      s.style.setProperty('--c', FIRE_COLORS[idx]);
      s.style.setProperty('--dx', `${vx ?? (Math.random() - 0.5) * 16}px`);
      s.style.setProperty('--dy', `${vy ?? (-10 - Math.random() * 22)}px`);
      s.style.setProperty('--d', `${320 + Math.random() * 300}ms`);

      layer.appendChild(s);
      s.addEventListener('animationend', () => s.remove(), { once: true });
      setTimeout(() => s.remove(), 900);
    };

    const flashAt = (x, y, size, color, ms) => {
      const f = document.createElement('span');
      f.className = 'mc-flash';
      f.style.left = `${x - size / 2}px`;
      f.style.top  = `${y - size / 2}px`;
      f.style.setProperty('--f', `${size}px`);
      f.style.setProperty('--c', color);
      f.style.setProperty('--d', `${ms}ms`);

      layer.appendChild(f);
      f.addEventListener('animationend', () => f.remove(), { once: true });
      setTimeout(() => f.remove(), ms + 300);
    };

    /* ═══════════════════════════════════════════════════════
       [08] 火焰附加 buff（3 秒）
       ═══════════════════════════════════════════════════════ */
    const updateHud = (now) => {
      hudAtk.textContent = String(attack);
      if (attack > 1) {
        hud.classList.add('is-buff');
        hudTime.textContent = Math.max(0, (buffEnd - now) / 1000).toFixed(1);
      } else {
        hud.classList.remove('is-buff');
      }
    };

    const endFireBuff = () => {
      attack = 1;
      buffEnd = 0;
      if (buffRaf) cancelAnimationFrame(buffRaf);
      buffRaf = 0;
      if (cursor) cursor.classList.remove('is-fire');
      hud.classList.remove('is-buff');
      hudAtk.textContent = '1';
    };

    const buffTick = (now) => {
      if (now >= buffEnd) {
        endFireBuff();
        return;
      }

      /* 沿剑身螺旋喷火 */
      if (now - lastAura >= 26) {
        lastAura = now;

        const cfg = bladeConfig();
        const bx  = mx - 32 + cfg.hx;
        const by  = my - 32 + cfg.hy;
        const a   = cfg.angle + stance * Math.PI / 180;

        const t = (now % 900) / 900;
        const lateral = Math.sin(t * Math.PI * 2 * 2) * FIRE_RADIUS;

        const px = bx + Math.cos(a) * t * cfg.len - Math.sin(a) * lateral;
        const py = by + Math.sin(a) * t * cfg.len + Math.cos(a) * lateral;

        spawnFire(px, py, t, undefined, undefined, 1);
      }

      if (now - lastHud > 100) {
        lastHud = now;
        updateHud(now);
      }

      buffRaf = requestAnimationFrame(buffTick);
    };

    const activateFire = () => {
      buffEnd = performance.now() + BUFF_MS;
      attack = 2;
      lastAura = 0;

      if (cursor) cursor.classList.add('is-fire');
      updateHud(performance.now());

      /* 剑柄点火 */
      const cfg = bladeConfig();
      const bx  = mx - 32 + cfg.hx;
      const by  = my - 32 + cfg.hy;

      flashAt(bx, by, 28, '#ffd166', 260);
      for (let i = 0; i < 8; i++) {
        const ang = Math.random() * Math.PI * 2;
        spawnFire(bx, by, 0.05, Math.cos(ang) * 16, Math.sin(ang) * 16, 1);
      }

      if (!buffRaf) buffRaf = requestAnimationFrame(buffTick);
    };

    /* ═══════════════════════════════════════════════════════
       [09] 文章页关闭剑特效
       ═══════════════════════════════════════════════════════ */
    const syncMode = () => {
      const next = finePointer && !isArticlePage();
      if (next === enabled) return;

      enabled = next;
      document.documentElement.classList.toggle('mc-sword-on', enabled);
      const playing = world.classList.contains('is-playing');
      hud.classList.toggle('is-on', enabled && playing);

      if (!enabled) {
        if (cursor) {
          cursor.classList.remove('is-visible');
          cursor.classList.remove('is-swinging');
        }
        setStance(0);
        endFireBuff();
        hud.classList.remove('is-on');
      }
    };

    syncMode();

    ['pjax:complete', 'pjax:end', 'pjax:success'].forEach((name) => {
      document.addEventListener(name, syncMode);
    });
    window.addEventListener('popstate', syncMode);

    /* ═══════════════════════════════════════════════════════
       [10] 鼠标跟随
       ═══════════════════════════════════════════════════════ */
    let mx = -100;
    let my = -100;
    let raf = 0;
    let lastSync = 0;

    const paint = () => {
      raf = 0;
      if (cursor && enabled) {
        cursor.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
    };

    document.addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - lastSync > 600) {
        lastSync = now;
        syncMode();
      }
      if (!enabled) return;

      mx = e.clientX;
      my = e.clientY;

      if (!raf) raf = requestAnimationFrame(paint);
      cursor.classList.add('is-visible');
    }, { passive: true });

    document.documentElement.addEventListener('mouseleave', () => {
      if (cursor) cursor.classList.remove('is-visible');
    });

    /* ═══════════════════════════════════════════════════════
       [11] 昼夜系统（太阳开关）
       ═══════════════════════════════════════════════════════ */

    /* 正方形太阳 */
    const SUN_SVG = `
      <svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
        <g fill="#ffcf3f">
          <rect x="2" y="2" width="12" height="12"/>
          <rect x="7" y="0"  width="2" height="2"/>
          <rect x="7" y="14" width="2" height="2"/>
          <rect x="0" y="7"  width="2" height="2"/>
          <rect x="14" y="7" width="2" height="2"/>
        </g>
        <rect x="5" y="5" width="6" height="6" fill="#fff3a8"/>
      </svg>
    `;

    /* 月亮 */
    const MOON_SVG = `
      <svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
        <g fill="#e8edf2">
          <rect x="5" y="2" width="6" height="2"/>
          <rect x="3" y="4" width="10" height="8"/>
          <rect x="5" y="12" width="6" height="2"/>
          <rect x="2" y="6" width="2" height="4"/>
          <rect x="12" y="6" width="2" height="4"/>
        </g>
        <g fill="#c3ccd6">
          <rect x="6" y="5" width="2" height="2"/>
          <rect x="9" y="8" width="3" height="2"/>
          <rect x="5" y="9" width="2" height="2"/>
        </g>
      </svg>
    `;

    /* 夜幕层：只盖在小游戏容器里 */
    const nightLayer = document.createElement('div');
    nightLayer.className = 'mc-night';
    world.appendChild(nightLayer);

    /* 太阳 / 月亮开关：挂在小游戏左上角 */
    const skyBtn = document.createElement('button');
    skyBtn.type = 'button';
    skyBtn.className = 'mc-sky-switch';
    skyBtn.setAttribute('aria-label', 'Day / Night');
    skyBtn.innerHTML = `
      <span class="mc-sky-sun">${SUN_SVG}</span>
      <span class="mc-sky-moon">${MOON_SVG}</span>
    `;
    world.appendChild(skyBtn);

    /* 悬停提示 */
    const skyTip = document.createElement('div');
    skyTip.className = 'mc-sky-tip';
    world.appendChild(skyTip);

    let skyOn = false;
    let skyTimer = 0;

    const applySkyPhase = (isNight) => {
      skyBtn.classList.toggle('is-night', isNight);
      nightLayer.classList.toggle('is-night', isNight);
    };

    const runSkyPhase = (isNight) => {
      applySkyPhase(isNight);
      skyTimer = setTimeout(
        () => runSkyPhase(!isNight),
        isNight ? NIGHT_MS : DAY_MS
      );
    };

    const updateSkyTip = () => {
      skyTip.textContent = skyOn
        ? 'See you next time.'
        : 'Want to find something fun? Click here.';
        hud.classList.toggle('is-on', enabled && skyOn);
    };

    const toggleSky = () => {
      skyOn = !skyOn;
      clearTimeout(skyTimer);

      /* 未开始只显示太阳，开始后才展开场景 */
      world.classList.toggle('is-playing', skyOn);

      if (skyOn) {
        runSkyPhase(false);
      } else {
        applySkyPhase(false);
      }

      updateSkyTip();
    };

    skyBtn.addEventListener('click', toggleSky);
    skyBtn.addEventListener('pointerenter', () => skyTip.classList.add('is-on'));
    skyBtn.addEventListener('pointerleave', () => skyTip.classList.remove('is-on'));

    updateSkyTip();
    /* ═══════════════════════════════════════════════════════
       [12] 左键三段连击 / 右键火焰附加
       ═══════════════════════════════════════════════════════ */
    document.addEventListener('contextmenu', (e) => {
      if (!enabled) return;
      if (!world.classList.contains('is-playing')) return;
      if (e.target.closest('input, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
    }, true);

    document.addEventListener('pointerdown', (e) => {
      if (e.button === 2) {
        if (enabled && world.classList.contains('is-playing')) activateFire();
        return;
      }

      if (e.button !== 0) return;
      if (!enabled) return;

      const x = e.clientX;
      const y = e.clientY;

      const attackAnim = ATTACKS[combo % ATTACKS.length];
      combo = (combo + 1) % ATTACKS.length;
      scheduleReset();

      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      cursor.classList.add('is-swinging');
      setStance(attackAnim.end);

      clearTimeout(restoreTimer);
      restoreTimer = setTimeout(() => {
        cursor.classList.remove('is-swinging');
      }, attackAnim.ms);

      const slash = document.createElement('div');
      slash.className = 'sword-slash';
      slash.style.left = `${x}px`;
      slash.style.top  = `${y}px`;
      slash.style.animation = `${attackAnim.name} ${attackAnim.ms}ms ease-in-out forwards`;
      layer.appendChild(slash);

      const start = performance.now();
      let lastGhost = -Infinity;

      const tick = (time) => {
        if (!slash.isConnected) return;

        const elapsed = time - start;
        if (elapsed >= attackAnim.ms) return;

        if (elapsed - lastGhost >= GHOST_STEP) {
          lastGhost = elapsed;

          const ghost = document.createElement('div');
          ghost.className = 'sword-slash-ghost' + (attack > 1 ? ' is-fire' : '');
          ghost.style.left = `${x}px`;
          ghost.style.top  = `${y}px`;
          ghost.style.transform = getComputedStyle(slash).transform;

          layer.insertBefore(ghost, slash);
          setTimeout(() => ghost.remove(), GHOST_LIFE);
        }

        requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);

      slash.addEventListener('animationend', () => slash.remove(), { once: true });
      setTimeout(() => slash.remove(), attackAnim.ms + 300);
    }, true);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  if (e.button !== 0) return;
if (!enabled) return;
if (e.target.closest('.mc-sky-switch')) return;   // ← 新增
if (enabled && !e.target.closest('.mc-sky-switch')) activateFire();
})();