
const Runner = (() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d', { alpha: false });
  const stage = document.getElementById('stage');

  // HUD refs
  const statDist = document.getElementById('stat-dist');
  const statRoofs = document.getElementById('stat-roofs');
  const statWings = document.getElementById('stat-wings');
  const statWingsWrap = document.getElementById('stat-wings-wrap');
  const btnMode = document.getElementById('btn-mode');
  const btnPause = document.getElementById('btn-pause');
  const btnSound = document.getElementById('btn-sound');
  const btnBass = document.getElementById('btn-bass');
  const btnBoss = document.getElementById('btn-boss');
  const btnRecord = document.getElementById('btn-record');
  const recLabel = document.getElementById('rec-label');
  const diffButtons = Array.from(document.querySelectorAll('#diff-pill .btn'));
  const hintMode = document.getElementById('hint-mode');
  const toastEl = document.getElementById('toast');
  const coinImg = new Image();
  coinImg.crossOrigin = 'anonymous';
  coinImg.src = 'src/assets/coin-frame.png';

  const recResToggle = document.getElementById('rec-res-toggle');
  const btnSwitchView = document.getElementById('btn-switch-view');
  const statALbl = document.getElementById('stat-a-lbl');
  const statBLbl = document.getElementById('stat-b-lbl');
  const hintControls = document.getElementById('hint-controls');
  const switchModal = document.getElementById('switch-modal');
  const switchTitle = document.getElementById('switch-title');
  const switchDesc = document.getElementById('switch-desc');
  const switchRecWarn = document.getElementById('switch-rec-warn');
  const btnSwitchCancel = document.getElementById('btn-switch-cancel');
  const btnSwitchConfirm = document.getElementById('btn-switch-confirm');

  // Game Over refs
  const overlay = document.getElementById('gameover-overlay');
  const goDist = document.getElementById('go-dist');
  const goTitle = document.getElementById('gameover-title');
  const goPrimaryLbl = document.getElementById('go-primary-lbl');
  const goBestLbl = document.getElementById('go-best-lbl');
  const goBest = document.getElementById('go-best');
  const goReason = document.getElementById('gameover-reason');
  const btnRetry = document.getElementById('btn-retry');
  const btnSwitchAuto = document.getElementById('btn-switch-auto');
  const goNewBest = document.getElementById('go-newbest');
  const goInitialsWrap = document.getElementById('go-initials-wrap');
  const goInitials = document.getElementById('go-initials');
  const btnInitialsSave = document.getElementById('btn-initials-save');
  const btnInitialsSkip = document.getElementById('btn-initials-skip');
  const btnTrophy = document.getElementById('btn-trophy');
  const trophyPanel = document.getElementById('trophy-panel');
  const trophyBody = document.getElementById('trophy-body');
  const trophyClose = document.getElementById('btn-trophy-close');
  const statCoins = document.getElementById('stat-coins');
  const btnShop = document.getElementById('btn-shop');
  const shopModal = document.getElementById('shop-modal');
  const shopBody = document.getElementById('shop-body');
  const shopBalance = document.getElementById('shop-balance');
  const shopClose = document.getElementById('btn-shop-close');
  const btnHowto = document.getElementById('btn-howto');
  const howtoModal = document.getElementById('howto-modal');
  const howtoClose = document.getElementById('btn-howto-close');
  const howtoTabRunner = document.getElementById('howto-tab-runner');
  const howtoTabClimber = document.getElementById('howto-tab-climber');
  const howtoRunner = document.getElementById('howto-runner');
  const howtoClimber = document.getElementById('howto-climber');
  const musicModal = document.getElementById('music-modal');
  const btnMusicLoad = document.getElementById('btn-music-load');
  const btnMusicPlaylist = document.getElementById('btn-music-playlist');
  const btnMusicSkip = document.getElementById('btn-music-skip');
  const audioInputEl = document.getElementById('audio-input');

  // Logical worlds: 16:9 runner (1280x720) / 9:16 climber (720x1280).
  let W = 1280;
  let H = 720;
  const RUNNER_W = 1280, RUNNER_H = 720;
  const HERO_X = 240;
  let gameMode = 'runner';

  // Export resolution toggle (720p default for buttery speed, optional 1080p)
  let exportRes = '720p'; // '720p' | '1080p'

  // Physics
  const GRAVITY = 2050;
  const JUMP_VY = -720;
  const DOUBLE_JUMP_VY = -635;

  // 3 Difficulty Modes (Default: Casual)
  const DIFFICULTIES = {
    casual: {
      label: 'Casual',
      hintLabel: 'Casual Lounge',
      speed: 220,
      gapMin: 58,
      gapMax: 96,
      widthMin: 470,
      widthMax: 780,
      deltaY: 26,
      minY: 465,
      maxY: 565,
      obsChance: 0.48,
      maxObs: 1,
      obsPad: 155,
      hitboxInset: 9,
      climbSpeed: 175, hazardInterval: 2.35, collectInterval: 1.05, hazardSpeedMul: 0.85, shutterWarn: 1.05
    },
    normal: {
      label: 'Normal',
      hintLabel: 'Normal',
      speed: 325,
      gapMin: 88,
      gapMax: 142,
      widthMin: 320,
      widthMax: 580,
      deltaY: 42,
      minY: 430,
      maxY: 575,
      obsChance: 0.78,
      maxObs: 2,
      obsPad: 120,
      hitboxInset: 6,
      climbSpeed: 255, hazardInterval: 1.45, collectInterval: 0.92, hazardSpeedMul: 1.05, shutterWarn: 0.82
    },
    hardcore: {
      label: 'Hardcore',
      hintLabel: 'Hardcore',
      speed: 445,
      gapMin: 112,
      gapMax: 182,
      widthMin: 245,
      widthMax: 440,
      deltaY: 56,
      minY: 405,
      maxY: 585,
      obsChance: 0.92,
      maxObs: 2,
      obsPad: 100,
      hitboxInset: 3,
      climbSpeed: 350, hazardInterval: 0.92, collectInterval: 0.8, hazardSpeedMul: 1.28, shutterWarn: 0.62
    }
  };

  const BULB_COLORS = ['#ffd166', '#ff4d6d', '#4ade80', '#60a5fa', '#ff9f1c', '#fef08a'];

  const COLLECTIBLE_TIERS = [
    { kind: 'gift',     pts: 100, label: 'Gold Gift',      weight: 0.09, color: '#ffd166' },
    { kind: 'cocoa',    pts: 75,  label: 'Hot Cocoa',      weight: 0.14, color: '#f8fafc' },
    { kind: 'cane',     pts: 50,  label: 'Candy Cane',     weight: 0.22, color: '#ff4d6d' },
    { kind: 'cookie',   pts: 25,  label: 'Star Cookie',    weight: 0.25, color: '#fbbf24' },
    { kind: 'coin',       pts: 10, label: 'Snowflake Coin', weight: 0.14, color: '#ffd166' },
    { kind: 'stocking', pts: 10,  label: 'Mini Stocking',  weight: 0.30, color: '#ef233c' }
  ];


  // State
  let difficulty = 'casual';
  let mode = 'auto';
  let paused = false;
  let gameOver = false;
  let sfxEnabled = false;
  let bassReactive = true;

  let distance = 0;
  let bestDistance = 0;
  try {
    bestDistance = Number(localStorage.getItem('rooftop_cadence_best_v3') || 0);
  } catch (e) {}
  let roofsCleared = 0;
  let worldScroll = 0;
  let currentSpeed = DIFFICULTIES.casual.speed;
  const RUNNER_WARP_M = 90, RUNNER_WARP_BONUS_M = 25, RUNNER_WARP_INVULN_S = 1.6;
  let runnerWarpT = 0, runnerWarpRemainingM = 0, runnerWarpSpeedMps = 0, runnerInvulnT = 0;
  const WING_MAX = 25, FLOAT_S = 3, HOVER_S = 10, NOFALL_S = 3;
  let wings = 0, wingTimer = 2.2, floatT = 0, hoverT = 0, sparkleT = 0, runnerNoFallT = 0;
  const wingPickups = [];
  const runnerCoins = [];
  let coinTimer = 1.4, lastCoinDist = 0, lastCoinLevel = 0;
  let coins = 0;
  try { coins = Math.max(0, Math.floor(Number(localStorage.getItem('rooftop_cadence_coins_v1') || 0)) || 0); } catch (e) { coins = 0; }
  let perkT = 0, perkTier = 0;
  const PERK_PRICES = [0, 100, 200, 300];
  const PERK_NAMES_RUNNER = ['', 'Rocket Skates', 'Snow Skis', 'Snowmobile'];
  const PERK_NAMES_CLIMBER = ['', 'Rocket Pack', 'Grappling Hook', 'Wing Suit'];
  let time = 0;
  let runPhase = 0;
  let lastTs = 0;
  let lastDispDist = -1;
  let lastDispRoofs = -1;
  let toastTimer = null;

  // Hero state
  const hero = {
    x: HERO_X,
    y: 525,
    vy: 0,
    grounded: true,
    jumpsLeft: 2,
    coyoteTimer: 0.14,
    jumpBuffer: 0,
    squashX: 1,
    squashY: 1
  };

  const SCARF_NODES = 6;
  const scarfPts = Array.from({ length: SCARF_NODES }, (_, i) => ({ x: -i * 12, y: 0 }));

  // Entities
  const rooftops = [];
  let nextRoofX = -180;
  let roofIdCounter = 0;
  const stars = [];
  const farBuildings = [];
  const midBuildings = [];
  const snowBack = [];
  const snowFront = [];
  // Climber state (9:16 Portrait Crazy Climber)
  const CLIMB_W = 720, CLIMB_H = 1280;
  const WALL_X = 84, WALL_W = 552;
  const LANES = [165, 295, 425, 555]; // 4 vertical climbing lanes
  const CLIMBER_Y = 960;
  let climbScroll = 0, climbHeight = 0, climbScore = 0, bestClimbScore = 0;
  try { bestClimbScore = Number(localStorage.getItem('rooftop_cadence_climb_best_v1') || 0); } catch (e) {}
  let climbPhase = 0, climbSpeed = DIFFICULTIES.casual.climbSpeed;
  let climberLane = 1, climberX = LANES[1], climberTilt = 0;
  let hazardTimer = 1.6, collectTimer = 0.8;
  const climbCollectibles = []; // { lane, x, y, kind, pts, color, bob }
  const climbHazards = [];      // { kind:'ornament'|'icicle'|'shutter', lane, x, y, vy, side, open, warnTimer, active }
  const popups = [];            // { x, y, text, color, life, maxLife }
  const climbStars = [], climbSnow = [];
  let lives = 3;
  let extraLifeTimer = 180;
  let invulnTimer = 0;
  // Mayan-style warp doors + rewind knockback (1 level = one 190px window row)
  const LEVEL_PX = 190, WARP_LEVELS = 10, KNOCK_LEVELS = 5, WARP_SCORE = 200;
  const climbDoors = []; // { lane, x, y, bob } wall-mounted open doors
  let doorTimer = 9;
  let warpTimer = 0, warpRemainingPx = 0, warpSpeedPx = 0;
  let rewindTimer = 0, rewindRemainingPx = 0, rewindSpeedPx = 0;
  const bossShots = [];
  const bossBolts = [];
  const runnerPickups = [];
  const bossParticles = [];
  let bossActive = false, bossHP = 0, bossMaxHP = 0, bossWave = 1;
  let bossState = 'idle', bossTimer = 0, bossFlashT = 0, bossSpawnT = 0;
  let bossAttackHit = false, bossBoltsToThrow = 0, bossThrowT = 0, bossPickupTimer = 1, bossFireT = 0.4;
  let nextBossLevel = 100, nextBossDist = 1000, scoreMulT = 0;
  let shieldT = 0, shurikenModeT = 0, invisT = 0, magnetT = 0;
  let comboKind = null, comboCount = 0, lootTotal = 0, magnetPending = false, modeStarT = 0, lastPowerText = '';
  const modeStars = [];
  let pointerStartX = null;
  let pointerSwiped = false;


  // Fixed pooled particles
  const puffPool = Array.from({ length: 30 }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.4, r: 4, tint: '#fff' }));
  const ringPool = Array.from({ length: 4 }, () => ({ active: false, x: 0, y: 0, vy: 10, life: 0, maxLife: 0.34, rx: 10, ry: 4 }));
  const smokePool = Array.from({ length: 18 }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1.6, r: 7 }));
  let puffIdx = 0, ringIdx = 0, smokeIdx = 0, smokeTimer = 0;

  // Pre-rendered offscreen brick patterns (zero per-frame overhead!)
  let brickPatternA = null;
  let brickPatternB = null;

  // Audio bridge: Sound (audio.js, the Sinfinite graph graft) owns the single
  // <audio> element, the AnalyserNode and the MediaStreamDestination the
  // recorder muxes. The runner only reads the smoothed 0-120 Hz bass value
  // Sound.read() publishes each frame (bassLevel / bassFastLevel below).
  const audioEl = Sound.el;
  let bassLevel = 0;
  let bassFastLevel = 0;
  let beatPulse = 0;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function showToast(msg, ms = 2400) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  function applyCanvasResolution() {
    const scale = exportRes === '1080p' ? 1.5 : 1;
    if (gameMode === 'climber') {
      W = 720; H = 1280;
      stage.classList.add('portrait');
    } else {
      W = RUNNER_W; H = RUNNER_H;
      stage.classList.remove('portrait');
    }
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    buildBrickPatterns();
    if (recResToggle) recResToggle.textContent = 'Export: ' + canvas.width + '×' + canvas.height;
    if (btnSwitchView) btnSwitchView.textContent = gameMode === 'climber' ? 'Switch to Widescreen' : 'Switch to Portrait';
    const lbl = document.getElementById('rec-label');
    if (lbl && !(typeof Clip !== 'undefined' && Clip.isRecording && Clip.isRecording())) {
      lbl.textContent = gameMode === 'climber' ? 'Record 9:16' : 'Record 16:9';
    }
  }

  function buildBrickPatterns() {
    function makeBrick(bg, colors) {
      const p = document.createElement('canvas');
      p.width = 36;
      p.height = 18;
      const pc = p.getContext('2d');
      pc.fillStyle = bg;
      pc.fillRect(0, 0, 36, 18);
      pc.fillStyle = colors[0]; pc.fillRect(1, 1, 16, 7);
      pc.fillStyle = colors[1]; pc.fillRect(19, 1, 16, 7);
      pc.fillStyle = colors[2]; pc.fillRect(-8, 10, 16, 7);
      pc.fillStyle = colors[3]; pc.fillRect(10, 10, 16, 7);
      pc.fillStyle = colors[1]; pc.fillRect(28, 10, 16, 7);
      return ctx.createPattern(p, 'repeat');
    }
    brickPatternA = makeBrick('#1b1420', ['#2c1b28', '#271824', '#251622', '#311d2a']);
    brickPatternB = makeBrick('#151626', ['#212238', '#1c1d31', '#1e1f34', '#262740']);
  }

  // SFX bridge: the synth blips route through Sound's master gain, so they
  // reach the speakers, the analyser and the recorder's audio track alike.
  function playSynth(freqStart, freqEnd, dur, type = 'sine', vol = 0.065) {
    Sound.sfx(freqStart, freqEnd, dur, type, vol);
  }

  // ---- Scenery Generators ----
  function buildScenery() {
    stars.length = 0;
    for (let i = 0; i < 52; i++) {
      stars.push({
        x: rand(10, W - 10),
        y: rand(14, 360),
        r: rand(0.9, 2.1),
        color: Math.random() > 0.22 ? '#f0f7ff' : '#fde68a',
        baseOp: rand(0.28, 0.9),
        phase: rand(0, Math.PI * 2),
        speed: rand(1.0, 2.8)
      });
    }

    farBuildings.length = 0;
    const farTotal = 1960;
    let fx = 0;
    while (fx < farTotal) {
      const w = rand(52, 128);
      const h = rand(165, 345);
      farBuildings.push({
        x: fx, w, h, y: H - h, totalW: farTotal,
        hasSpire: Math.random() > 0.68 && h > 220,
        spireX: w * rand(0.32, 0.68),
        spireH: rand(24, 52),
        phase: rand(0, Math.PI * 2)
      });
      fx += w + rand(-4, 16);
    }

    midBuildings.length = 0;
    const midTotal = 2120;
    let mx = 0;
    while (mx < midTotal) {
      const w = rand(96, 180);
      const h = rand(210, 390);
      const y = H - h;
      const windows = [];
      const cols = Math.floor((w - 24) / 26);
      const rows = Math.floor((h - 70) / 34);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() > 0.36) continue;
          const warm = Math.random();
          windows.push({
            x: 14 + c * 26,
            y: y + 24 + r * 34,
            fill: warm < 0.65 ? '#ffd166' : (warm < 0.85 ? '#ffae42' : '#7dd3fc'),
            op: rand(0.32, 0.76)
          });
        }
      }
      const propRoll = Math.random();
      midBuildings.push({
        x: mx, w, h, y, totalW: midTotal, windows,
        waterTowerX: propRoll > 0.56 ? rand(14, Math.max(16, w - 50)) : null,
        pineX: (propRoll <= 0.56 && propRoll > 0.24) ? rand(32, w - 32) : null,
        pineScale: rand(0.64, 0.92)
      });
      mx += w + rand(12, 42);
    }

    snowBack.length = 0;
    for (let i = 0; i < 36; i++) {
      snowBack.push({
        x: rand(0, W + 120), y: rand(0, H), r: rand(1.1, 2.2),
        vy: rand(24, 48), vx: rand(-28, -14), swayPhase: rand(0, Math.PI * 2), swayAmp: rand(8, 18),
        op: rand(0.28, 0.58)
      });
    }
    snowFront.length = 0;
    for (let i = 0; i < 24; i++) {
      snowFront.push({
        x: rand(0, W + 160), y: rand(0, H), r: rand(2.2, 3.8),
        vy: rand(56, 102), vx: rand(-68, -38), swayPhase: rand(0, Math.PI * 2), swayAmp: rand(12, 26),
        op: rand(0.45, 0.86)
      });
    }
  }

function buildClimberScenery() {
    climbStars.length = 0;
    for (let i = 0; i < 28; i++) {
      const side = i % 2 === 0 ? rand(6, WALL_X - 8) : rand(WALL_X + WALL_W + 8, CLIMB_W - 6);
      climbStars.push({ x: side, y: rand(20, CLIMB_H - 40), r: rand(0.8, 1.9), baseOp: rand(0.32, 0.9), phase: rand(0, 6.28), speed: rand(1.2, 2.8) });
    }
    climbSnow.length = 0;
    for (let i = 0; i < 42; i++) {
      climbSnow.push({ x: rand(0, CLIMB_W), y: rand(0, CLIMB_H), r: rand(1.4, 3.6), vy: rand(65, 165), sp: rand(0, 6.28), sa: rand(10, 24), op: rand(0.38, 0.85) });
    }
  }


  function createRooftop(startX, width, y, isStarter = false) {
    const id = ++roofIdCounter;
    const cfg = DIFFICULTIES[difficulty];

    // Windows
    const windows = [];
    const winCols = Math.floor((width - 48) / 62);
    const winStartX = (width - winCols * 62) / 2 + 18;
    for (let wy = y + 38; wy < H - 28; wy += 58) {
      for (let c = 0; c < winCols; c++) {
        if (Math.random() > 0.56) continue;
        windows.push({
          x: winStartX + c * 62,
          y: wy,
          color: Math.random() > 0.22 ? '#ffd166' : '#fb923c',
          op: rand(0.62, 0.92)
        });
      }
    }

    // Snow ridge control points
    const segs = Math.max(4, Math.floor(width / 64));
    const snowTop = [];
    const snowBot = [];
    for (let i = 0; i <= segs; i++) {
      snowTop.push(y - rand(3.5, 8.5));
      snowBot.push((i === 0 || i === segs) ? y + 7 : y + rand(6, 13));
    }

    // Christmas light spans & bulbs
    const spans = [];
    const spanCount = Math.max(2, Math.floor(width / 115));
    const spanW = width / spanCount;
    for (let s = 0; s < spanCount; s++) {
      const x1 = s * spanW + 6;
      const x2 = (s + 1) * spanW - 6;
      const midX = (x1 + x2) / 2;
      const sagY = y + 25;
      const bulbs = [];
      for (let b = 1; b <= 4; b++) {
        const t = b / 5;
        const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
        const by = (1 - t) * (1 - t) * (y + 11) + 2 * (1 - t) * t * sagY + t * t * (y + 11) + 2.5;
        bulbs.push({
          x: bx, y: by,
          color: BULB_COLORS[(s * 3 + b + id) % BULB_COLORS.length],
          phase: rand(0, Math.PI * 2),
          speed: rand(1.9, 4.0)
        });
      }
      spans.push({ x1, x2, midX, sagY, bulbs });
    }

    // Obstacles scaled by difficulty
    const obstacles = [];
    if (!isStarter && width >= 250 && runnerWarpT <= 0 && !bossActive && Math.random() < cfg.obsChance) {
      const count = (cfg.maxObs === 2 && width >= 460 && Math.random() > 0.42) ? 2 : 1;
      let minX = cfg.obsPad;
      let warpSlotted = false;
      for (let o = 0; o < count; o++) {
        const maxAllowed = width - cfg.obsPad - (count - o - 1) * 195;
        if (minX > maxAllowed) break;
        const ox = rand(minX, maxAllowed);
        const isChimney = Math.random() > 0.36;
        if (isChimney) {
          const ow = 36;
          const oh = difficulty === 'casual' ? rand(32, 42) : rand(38, 52);
          const isWarpChimney = !warpSlotted && !bossActive && Math.random() < 0.2;
          if (isWarpChimney) warpSlotted = true;
          obstacles.push({ type: 'chimney', x: ox, w: ow, h: oh, smokeX: ox + ow / 2, smokeY: y - oh - 9, isWarpChimney: isWarpChimney });
        } else {
          obstacles.push({ type: 'vent', x: ox, w: 44, h: 28 });
        }
        minX = ox + 195;
      }
    }

    const roof = {
      id, x: startX, width, y, useAlt: id % 2 === 0,
      windows, segs, snowTop, snowBot, spans, obstacles, cleared: false,
      pineX: (!isStarter && width > 290 && Math.random() > 0.42) ? rand(55, width - 55) : null,
      pineScale: rand(0.84, 1.16),
      antX: (!isStarter && Math.random() > 0.58) ? rand(48, width - 48) : null,
      antH: rand(56, 94)
    };
    rooftops.push(roof);
  }

  function ensureRooftops() {
    const cfg = DIFFICULTIES[difficulty];
    while (nextRoofX < worldScroll + W + 460) {
      const last = rooftops[rooftops.length - 1];
      const gap = last ? rand(cfg.gapMin, cfg.gapMax) : 0;
      const startX = last ? last.x + last.width + gap : -180;
      const width = last ? rand(cfg.widthMin, cfg.widthMax) : 940;
      const deltaY = last ? rand(-cfg.deltaY, cfg.deltaY) : 0;
      const y = last ? Math.max(cfg.minY, Math.min(cfg.maxY, last.y + deltaY)) : 525;
      createRooftop(startX, width, y, !last);
      nextRoofX = startX + width;
    }
    while (rooftops.length > 0 && rooftops[0].x + rooftops[0].width < worldScroll - 260) {
      rooftops.shift();
    }
  }

  function resetWorld() {
    if (gameMode === 'climber') { resetClimber(); return; }
    rooftops.length = 0;
    for (const p of puffPool) p.active = false;
    for (const p of ringPool) p.active = false;
    for (const p of smokePool) p.active = false;

    worldScroll = 0;
    distance = 0;
    roofsCleared = 0;
    lastDispDist = -1;
    lastDispRoofs = -1;
    currentSpeed = DIFFICULTIES[difficulty].speed;
    runnerWarpT = 0; runnerWarpRemainingM = 0; runnerWarpSpeedMps = 0; runnerInvulnT = 0;
    wings = 0; wingTimer = 2.2; floatT = 0; hoverT = 0; sparkleT = 0; runnerNoFallT = 0; wingPickups.length = 0;
    lastCoinDist = 0; coinTimer = 1.4; runnerCoins.length = 0;
    resetBossRun();
    resetPowerups();
    gameOver = false;
    nextRoofX = -180;
    ensureRooftops();

    hero.x = HERO_X;
    hero.y = rooftops[0].y;
    hero.vy = 0;
    hero.grounded = true;
    hero.jumpsLeft = 2;
    hero.coyoteTimer = 0.14;
    hero.jumpBuffer = 0;
    hero.squashX = 1;
    hero.squashY = 1;
    scarfPts.forEach((p, i) => { p.x = -i * 12; p.y = 0; });

    overlay.classList.remove('visible');
    updateStatsUI(true);
  }

  // ---- Particles ----
  function spawnSnowPuff(worldX, worldY, count = 6, isDouble = false) {
    if (isDouble) {
      const r = ringPool[ringIdx++ % ringPool.length];
      r.active = true; r.x = worldX; r.y = worldY - 4; r.vy = 10; r.life = 0; r.maxLife = 0.34; r.rx = 10; r.ry = 4;
    }
    for (let i = 0; i < count; i++) {
      const p = puffPool[puffIdx++ % puffPool.length];
      p.active = true;
      p.x = worldX + rand(-10, 10);
      p.y = worldY - rand(0, 6);
      p.vx = rand(-105, 40);
      p.vy = rand(-120, -24);
      p.life = 0;
      p.maxLife = rand(0.28, 0.5);
      p.r = rand(2.5, 5.2);
      p.tint = i % 3 === 0 ? '#dbeafe' : '#ffffff';
    }
  }

  function spawnSmoke(worldX, worldY) {
    const p = smokePool[smokeIdx++ % smokePool.length];
    p.active = true;
    p.x = worldX + rand(-3, 3);
    p.y = worldY;
    p.vx = rand(-48, -22);
    p.vy = rand(-32, -18);
    p.life = 0;
    p.maxLife = rand(1.3, 2.0);
    p.r = rand(5, 8.5);
  }

  // ---- Jump & AI ----
  function performJump(isDouble = false) {
    hero.vy = isDouble ? DOUBLE_JUMP_VY : JUMP_VY;
    hero.grounded = false;
    hero.coyoteTimer = 0;
    hero.jumpBuffer = 0;
    hero.jumpsLeft = isDouble ? 0 : 1;
    hero.squashX = 0.85;
    hero.squashY = 1.2;
    spawnSnowPuff(hero.x, hero.y, 6, isDouble);
    playSynth(isDouble ? 420 : 250, isDouble ? 780 : 470, 0.14, isDouble ? 'triangle' : 'sine', 0.065);
  }

  function triggerJumpInput() {
    if (gameMode !== 'runner' || paused) return;
    if (gameOver) { resetWorld(); return; }
    if (hoverT > 0) return;
    if (hero.grounded || hero.coyoteTimer > 0) performJump(false);
    else if (hero.jumpsLeft > 0) performJump(true);
    else if (wings > 0) {
      wings--;
      floatT = FLOAT_S;
      hero.vy = Math.min(hero.vy, -170);
      addPopup(HERO_X, hero.y - 120, 'FLOAT!', '#a5f3fc');
      playSynth(660, 1180, 0.18, 'triangle', 0.055);
      updateStatsUI(true);
    }
    else hero.jumpBuffer = 0.14;
  }

  function getRoofUnder(wx) {
    for (let i = 0; i < rooftops.length; i++) {
      const r = rooftops[i];
      if (wx >= r.x - 10 && wx <= r.x + r.width + 10) return r;
    }
    return null;
  }

  function autoRunThink(speed) {
    const lead = Math.max(46, speed * 0.18);
    const roof = getRoofUnder(hero.x);
    if (roof && hero.grounded) {
      const distToEdge = (roof.x + roof.width) - hero.x;
      if (distToEdge < lead && distToEdge > -8) { performJump(false); return; }
      for (const obs of roof.obstacles) {
        const distToObs = (roof.x + obs.x) - hero.x;
        if (distToObs < Math.max(58, speed * 0.21) && distToObs > -8) { performJump(false); return; }
      }
    }
    if (!hero.grounded && hero.jumpsLeft > 0 && hero.vy > -35) {
      const ahead = getRoofUnder(hero.x + 88);
      if ((ahead && hero.y > ahead.y - 18) || (!ahead && hero.vy > 110 && hero.y > 490)) {
        performJump(true);
      }
    }
  }

  function triggerRunnerWarp() {
    if (bossActive || runnerWarpT > 0 || runnerInvulnT > 0 || gameOver || gameMode !== 'runner') return false;
    let travelM = RUNNER_WARP_M;
    if (!bossActive && distance < nextBossDist && distance + travelM > nextBossDist) travelM = nextBossDist - distance;
    if (travelM <= 0) return false;
    runnerWarpT = 1.5;
    runnerWarpRemainingM = travelM;
    runnerWarpSpeedMps = travelM / 1.5;
    for (const r of rooftops) {
      if (r.x + r.width > hero.x - 100) r.obstacles.length = 0;
    }
    bossBolts.length = 0;
    hero.vy = Math.min(hero.vy, -180);
    hero.grounded = false;
    spawnSnowPuff(hero.x, hero.y, 10, true);
    addPopup(HERO_X, hero.y - 130, 'WARP! +' + RUNNER_WARP_BONUS_M + 'm', '#ffffff');
    playSynth(280, 1500, 0.5, 'sawtooth', 0.05);
    return true;
  }

  function triggerHoverRun() {
    wings = 0;
    hoverT = HOVER_S;
    sparkleT = 0.7;
    for (const r of rooftops) {
      if (r.x < worldScroll + W && r.x + r.width > worldScroll) r.obstacles.length = 0;
    }
    bossBolts.length = 0;
    hero.jumpsLeft = 2;
    addPopup(HERO_X, hero.y - 150, 'HOVER RUN!', '#a5f3fc');
    playSynth(520, 1560, 0.45, 'triangle', 0.06);
    spawnSnowPuff(hero.x, hero.y, 14, true);
    updateStatsUI(true);
  }

  const PICKUP_GAP_X = 175;
  function runnerPickupClear(x, y) {
    const lists = [runnerCoins, wingPickups, runnerPickups];
    for (const list of lists) for (const p of list) { if (Math.abs(p.x - x) < PICKUP_GAP_X && Math.abs(p.y - y) < 160) return false; }
    for (const b of bossBolts) { if (Math.abs(b.x - x) < 120 && Math.abs(b.y - y) < 140) return false; }
    for (const r of rooftops) {
      if (r.x > x + 220 || r.x + r.width < x - 220) continue;
      for (const o of r.obstacles) {
        const ox = r.x + o.x;
        if (o.isWarpChimney && Math.abs(ox - x) < 160) return false;
        if (Math.abs(ox - x) < 70 && Math.abs((r.y - o.h) - y) < 120) return false;
      }
    }
    return true;
  }
  const PICKUP_GAP_Y = 150;
  function climberPickupClear(lane, y) {
    for (const c of climbCollectibles) { if (c.lane === lane && Math.abs(c.y - y) < PICKUP_GAP_Y) return false; }
    for (const h of climbHazards) { if (h.lane === lane && Math.abs(h.y - y) < 135) return false; }
    for (const d of climbDoors) { if (Math.abs(d.y - y) < 200) return false; }
    return true;
  }
  function updateWingPickups(dt) {
    if (!gameOver && runnerWarpT <= 0) {
      wingTimer -= dt;
      if (wingTimer <= 0) {
        const r = rooftops.find(r => r.x + r.width > hero.x + 650 && r.x < hero.x + 1600);
        const wx = r ? r.x + r.width * rand(0.3, 0.7) : 0;
        const wy = r ? r.y - 92 : 0;
        if (r && runnerPickupClear(wx, wy)) { wingPickups.push({ x: wx, y: wy, bob: rand(0, 6.28) }); wingTimer = rand(1.6, 2.6); }
        else wingTimer = 0.35;
      }
    }
    for (let i = wingPickups.length - 1; i >= 0; i--) {
      const p = wingPickups[i];
      if (p.x < worldScroll - 80) { wingPickups.splice(i, 1); continue; }
      if (!gameOver && Math.abs(p.x - hero.x) < 40 && Math.abs((hero.y - 42) - p.y) < 68) {
        wingPickups.splice(i, 1);
        wings = Math.min(WING_MAX, wings + 1);
        addPopup(p.x - worldScroll, p.y - 24, 'WING x' + wings, '#a5f3fc');
        playSynth(880, 1320, 0.12, 'triangle', 0.05);
        if (wings >= WING_MAX) triggerHoverRun();
        updateStatsUI(true);
      }
    }
  }

  const SCORE_KEY = 'rooftop_cadence_scores_v1';
  let scoreBoard = { runner: [], climber: [] };
  let freshScoreId = null;
  let pendingScore = null;

  function loadScores() {
    try {
      const raw = localStorage.getItem(SCORE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      scoreBoard = {
        runner: parsed && Array.isArray(parsed.runner) ? parsed.runner : [],
        climber: parsed && Array.isArray(parsed.climber) ? parsed.climber : []
      };
    } catch (e) { scoreBoard = { runner: [], climber: [] }; }
  }

  function saveScores() {
    try { localStorage.setItem(SCORE_KEY, JSON.stringify(scoreBoard)); } catch (e) {}
  }

  function seedScores() {
    loadScores();
    let seeded = false;
    if (!scoreBoard.runner.length && bestDistance > 0) {
      scoreBoard.runner.push({ id: 'seed-runner', score: bestDistance, detail: bestDistance, difficulty: '—', date: new Date().toISOString(), initials: '' });
      seeded = true;
    }
    if (!scoreBoard.climber.length && bestClimbScore > 0) {
      scoreBoard.climber.push({ id: 'seed-climber', score: bestClimbScore, detail: null, difficulty: '—', date: new Date().toISOString(), initials: '' });
      seeded = true;
    }
    if (seeded) saveScores();
  }

  function recordScore(modeKey, score, detail) {
    if (!(score > 0)) return null;
    loadScores();
    const entry = {
      id: 's' + Date.now() + Math.floor(Math.random() * 100000),
      score: score,
      detail: detail,
      difficulty: DIFFICULTIES[difficulty] ? DIFFICULTIES[difficulty].label : difficulty,
      date: new Date().toISOString(),
      initials: ''
    };
    const list = scoreBoard[modeKey];
    list.push(entry);
    list.sort((a, b) => b.score - a.score);
    const idx = list.indexOf(entry);
    scoreBoard[modeKey] = list.slice(0, 5);
    saveScores();
    if (idx >= 5) return null;
    freshScoreId = entry.id;
    return entry;
  }

  function scoreDateText(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function renderScoreBoard() {
    loadScores();
    if (!trophyBody) return;
    let html = '';
    for (const modeKey of ['runner', 'climber']) {
      html += '<div class="score-mode-title">' + (modeKey === 'runner' ? 'Runner · 16:9' : 'Climber · 9:16') + '</div>';
      const list = scoreBoard[modeKey].slice().sort((a, b) => b.score - a.score).slice(0, 5);
      if (!list.length) {
        html += '<div class="score-empty">No scores yet</div>';
      } else {
        list.forEach((e, i) => {
          const fresh = e.id === freshScoreId ? ' fresh' : '';
          const primary = modeKey === 'runner' ? e.score + 'm' : String(e.score);
          const detail = modeKey === 'runner' ? '' : (e.detail != null ? ' · Lv ' + e.detail : '');
          const ini = e.initials ? e.initials : '—';
          html += '<div class="score-row' + fresh + '"><span class="score-rank">' + (i + 1) + '</span><span class="score-ini">' + ini + '</span><span class="score-main">' + primary + detail + '</span><span class="score-meta">' + e.difficulty + ' · ' + scoreDateText(e.date) + '</span></div>';
        });
      }
    }
    trophyBody.innerHTML = html;
  }

  function showGameOverScoreUi(entry, isNewBest) {
    pendingScore = entry;
    if (goNewBest) goNewBest.hidden = !isNewBest;
    if (goInitialsWrap) goInitialsWrap.hidden = !entry;
    if (goInitials) goInitials.value = '';
  }

  function commitInitials() {
    if (!pendingScore || !goInitials) return;
    const clean = goInitials.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    loadScores();
    for (const modeKey of ['runner', 'climber']) {
      const found = scoreBoard[modeKey].find(e => e.id === pendingScore.id);
      if (found) found.initials = clean;
    }
    saveScores();
    freshScoreId = pendingScore.id;
    renderScoreBoard();
  }

  function saveCoins() {
    try { localStorage.setItem('rooftop_cadence_coins_v1', String(coins)); } catch (e) {}
  }

  function addCoins(n) {
    if (!(n > 0)) return;
    coins += n;
    saveCoins();
    updateCoinsUI();
  }

  function updateCoinsUI() {
    if (statCoins) statCoins.textContent = String(coins);
    if (shopBalance) shopBalance.textContent = String(coins);
  }

  function perkActive() { return perkT > 0 && perkTier > 0; }

  function perkIconText() {
    if (perkTier === 1) return '🚀';
    if (perkTier === 2) return gameMode === 'climber' ? '🪝' : '⛷';
    if (perkTier === 3) return gameMode === 'climber' ? '🪽' : '🛷';
    return '';
  }

  function buyPerk(tier) {
    const price = PERK_PRICES[tier];
    if (!price || perkActive() || coins < price || gameOver) { renderShop(); return false; }
    coins -= price;
    saveCoins();
    perkTier = tier;
    perkT = 30;
    const hx = gameMode === 'climber' ? climberX : HERO_X;
    const hy = gameMode === 'climber' ? CLIMBER_Y - 96 : hero.y - 130;
    const nm = gameMode === 'climber' ? PERK_NAMES_CLIMBER[tier] : PERK_NAMES_RUNNER[tier];
    addPopup(hx, hy, nm.toUpperCase() + '!', '#ffd166');
    playSynth(520, 1560, 0.4, 'triangle', 0.06);
    if (gameMode === 'climber' && tier === 2 && !bossActive && warpTimer <= 0 && rewindTimer <= 0) {
      let travelPx = 5 * LEVEL_PX;
      const thresholdPx = nextBossLevel * LEVEL_PX;
      if (thresholdPx > climbScroll && thresholdPx < climbScroll + travelPx) travelPx = thresholdPx - climbScroll;
      if (travelPx > 0) {
        warpTimer = 1.5;
        warpRemainingPx = travelPx;
        warpSpeedPx = travelPx / 1.5;
        addPopup(climberX, CLIMBER_Y - 150, 'GRAPPLE +' + Math.max(1, Math.round(travelPx / LEVEL_PX)) + ' LVL', '#ffd166');
      }
    }
    updateCoinsUI();
    updatePowerUI();
    renderShop();
    return true;
  }

  function renderShop() {
    if (!shopBody) return;
    const names = gameMode === 'climber' ? PERK_NAMES_CLIMBER : PERK_NAMES_RUNNER;
    const descs = gameMode === 'climber'
      ? ['', 'Boosted vertical thrust', 'Pulls up 5 levels', 'High-control glide through hazards']
      : ['', 'Auto-jumps incoming obstacles', 'Ramps smoothly over chimneys and gaps', 'Plows through all obstacles'];
    let html = '';
    for (let tier = 1; tier <= 3; tier++) {
      const price = PERK_PRICES[tier];
      const isActive = perkActive() && perkTier === tier;
      const afford = coins >= price;
      const dis = isActive || perkActive() || !afford ? ' disabled' : '';
      const label = isActive ? 'Active ' + Math.ceil(perkT) + 's' : (afford ? 'Buy' : 'Need ' + price);
      const icon = tier === 1 ? '🚀' : (tier === 2 ? (gameMode === 'climber' ? '🪝' : '⛷') : (gameMode === 'climber' ? '🪽' : '🛷'));
      html += '<div class="shop-row"><span class="shop-icon">' + icon + '</span><span class="shop-info"><strong>' + names[tier] + '</strong><small>' + descs[tier] + ' · 30s protection</small></span><span class="shop-price"><img class="coin-mini" crossorigin="anonymous" src="src/assets/coin-frame.png" alt="">' + price + '</span><button type="button" class="btn shop-buy" data-tier="' + tier + '"' + dis + '>' + label + '</button></div>';
    }
    shopBody.innerHTML = html;
    updateCoinsUI();
    shopBody.querySelectorAll('.shop-buy').forEach(b => b.addEventListener('click', () => buyPerk(Number(b.dataset.tier))));
  }

  function updateRunnerCoins(dt) {
    if (!gameOver && runnerWarpT <= 0) {
      coinTimer -= dt;
      if (coinTimer <= 0) {
        const r = rooftops.find(r => r.x + r.width > hero.x + 650 && r.x < hero.x + 1600);
        const cx = r ? r.x + r.width * rand(0.3, 0.7) : 0;
        const cy = r ? r.y - 92 : 0;
        if (r && runnerPickupClear(cx, cy)) { runnerCoins.push({ x: cx, y: cy, bob: rand(0, 6.28) }); coinTimer = rand(1.1, 1.9); }
        else coinTimer = 0.3;
      }
    }
    for (let i = runnerCoins.length - 1; i >= 0; i--) {
      const p = runnerCoins[i];
      if (p.x < worldScroll - 80) { runnerCoins.splice(i, 1); continue; }
      if (!gameOver && Math.abs(p.x - hero.x) < 40 && Math.abs((hero.y - 42) - p.y) < 68) {
        runnerCoins.splice(i, 1);
        addCoins(10);
        addPopup(p.x - worldScroll, p.y - 24, 'COIN +10', '#ffd166');
        playSynth(990, 1480, 0.1, 'triangle', 0.05);
      }
    }
  }

  function triggerGameOver(reason) {
    gameOver = true;
    playSynth(220, 75, 0.26, 'sawtooth', 0.05);
    if (gameMode === 'climber') {
      perkT = 0; perkTier = 0;
      const prevBestClimb = bestClimbScore;
      if (climbScore > bestClimbScore) {
        bestClimbScore = climbScore;
        try { localStorage.setItem('rooftop_cadence_climb_best_v1', String(bestClimbScore)); } catch (e) {}
      }
      if (goTitle) goTitle.textContent = 'Slipped Off the Brick!';
      goDist.textContent = String(climbScore);
      if (goPrimaryLbl) goPrimaryLbl.textContent = 'Score';
      goBest.textContent = String(bestClimbScore);
      if (goBestLbl) goBestLbl.textContent = 'Best';
      btnRetry.textContent = 'Climb Again';
      btnSwitchAuto.textContent = 'Auto-Climb';
      showGameOverScoreUi(recordScore('climber', climbScore, Math.floor(climbScroll / LEVEL_PX)), climbScore > prevBestClimb && climbScore > 0);
    } else {
      wings = 0; floatT = 0; hoverT = 0; sparkleT = 0; perkT = 0; perkTier = 0;
      const d = Math.floor(distance);
      const prevBestDist = bestDistance;
      if (d > bestDistance) {
        bestDistance = d;
        try { localStorage.setItem('rooftop_cadence_best_v3', String(bestDistance)); } catch (e) {}
      }
      if (goTitle) goTitle.textContent = 'Snowbank Landing!';
      goDist.textContent = d + 'm';
      if (goPrimaryLbl) goPrimaryLbl.textContent = 'Distance';
      goBest.textContent = bestDistance + 'm';
      if (goBestLbl) goBestLbl.textContent = 'Best';
      btnRetry.textContent = 'Run Again';
      btnSwitchAuto.textContent = 'Auto-Run';
      showGameOverScoreUi(recordScore('runner', d, d), d > prevBestDist && d > 0);
    }
    goReason.textContent = reason;
    overlay.classList.add('visible');
  }
  function resetClimber() {
    climbScroll = 0; climbHeight = 0; climbScore = 0; climbPhase = 0;
    lastCoinLevel = 0;
    climbSpeed = DIFFICULTIES[difficulty].climbSpeed;
    lives = 3;
    extraLifeTimer = rand(120, 240);
    invulnTimer = 0;
    resetBossRun();
    resetPowerups();
    climbDoors.length = 0;
    warpTimer = 0; warpRemainingPx = 0; warpSpeedPx = 0;
    rewindTimer = 0; rewindRemainingPx = 0; rewindSpeedPx = 0;
    doorTimer = rand(7, 12);
    climberLane = 1; climberX = LANES[1]; climberTilt = 0;
    climbCollectibles.length = 0; climbHazards.length = 0; climbDoors.length = 0; popups.length = 0;
    hazardTimer = 1.4; collectTimer = 0.5;
    gameOver = false; lastDispA = -1; lastDispB = -1;
    updateLivesUI();
    // Seed a couple welcoming collectibles right ahead
    spawnCollectible(2, 480);
    spawnCollectible(1, 220);
    overlay.classList.remove('visible');
    updateStatsUI(true);
  }

  function spawnExtraLife(forceLane = null, forceY = -60, force = false) {
    const lane = forceLane !== null ? forceLane : Math.floor(Math.random() * 4);
    if (!force && !climberPickupClear(lane, forceY)) return false;
    climbCollectibles.push({ lane, x: LANES[lane], y: forceY, kind: '1up', pts: 0, color: '#fda4af', bob: rand(0, 6.28) });
    return true;
  }

  function updateLivesUI() {
    const elL = document.getElementById('stat-lives');
    const wrap = document.getElementById('stat-lives-wrap');
    if (wrap) wrap.style.display = gameMode === 'climber' ? '' : 'none';
    if (elL) elL.textContent = '♥×' + Math.max(0, lives);
  }

function pickCollectibleTier() {
    let roll = Math.random();
    for (const t of COLLECTIBLE_TIERS) {
      roll -= t.weight;
      if (roll <= 0) return t;
    }
    return COLLECTIBLE_TIERS[COLLECTIBLE_TIERS.length - 1];
  }

  function spawnCollectible(forceLane = null, forceY = -60) {
    const lane = forceLane !== null ? forceLane : Math.floor(Math.random() * 4);
    if (!climberPickupClear(lane, forceY)) return false;
    const tier = pickCollectibleTier();
    climbCollectibles.push({ lane, x: LANES[lane], y: forceY, kind: tier.kind, pts: tier.pts, color: tier.color, bob: rand(0, 6.28) });
    return true;
  }

  function spawnHazard() {
    const cfg = DIFFICULTIES[difficulty];
    const lane = Math.floor(Math.random() * 4);
    if (!climberPickupClear(lane, -55)) return false;
    const r = Math.random();
    if (r < 0.36) {
      climbHazards.push({ kind: 'ornament', lane, x: LANES[lane], y: -50, vy: (290 + rand(0, 70)) * cfg.hazardSpeedMul, rot: rand(0, 6.28) });
    } else if (r < 0.72) {
      climbHazards.push({ kind: 'icicle', lane, x: LANES[lane], y: -60, vy: (330 + rand(0, 90)) * cfg.hazardSpeedMul });
    } else {
      // Window shutter swings out into a lane with a clear amber warning first
      climbHazards.push({ kind: 'shutter', lane, x: LANES[lane], y: -80, vy: climbSpeed, warnTimer: cfg.shutterWarn, open: 0, side: Math.random() > 0.5 ? 1 : -1 });
    }
    return true;
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, life: 0, maxLife: 0.9 });
  }

  /* Test/debug hook: place a specific hazard on a lane (also handy for poses). */
  function spawnHazardAt(kind, lane, y) {
    const cfg = DIFFICULTIES[difficulty];
    const ln = Math.max(0, Math.min(3, lane | 0));
    if (kind === 'icicle') climbHazards.push({ kind: 'icicle', lane: ln, x: LANES[ln], y, vy: (330 + rand(0, 90)) * cfg.hazardSpeedMul });
    else if (kind === 'shutter') climbHazards.push({ kind: 'shutter', lane: ln, x: LANES[ln], y, vy: climbSpeed, warnTimer: 0, open: 1, side: 1 });
    else climbHazards.push({ kind: 'ornament', lane: ln, x: LANES[ln], y, vy: (290 + rand(0, 70)) * cfg.hazardSpeedMul, rot: rand(0, 6.28) });
  }

  /* Open warp door (Mayan pipe-entry style): wall-mounted, one at a time.
     Entering it fast-climbs exactly WARP_LEVELS levels in 1.5 s (+200 pts),
     then grants invulnerability; collisions/spawns freeze during the warp. */
  function spawnDoor(forceLane = null, forceY = -80, force = false) {
    if (climbDoors.length > 0 || bossActive) return false;
    const lane = forceLane !== null ? Math.max(0, Math.min(3, forceLane | 0)) : Math.floor(Math.random() * 4);
    if (!force && !climberPickupClear(lane, forceY)) return false;
    climbDoors.push({ lane, x: LANES[lane], y: forceY, bob: rand(0, 6.28) });
    return true;
  }

  function spawnDoorAt(lane, y) {
    climbDoors.length = 0;
    spawnDoor(lane, y, true);
  }

  function triggerDoorWarp(door) {
    if (bossActive || gameOver || warpTimer > 0 || rewindTimer > 0) return false;
    let travelPx = WARP_LEVELS * LEVEL_PX;
    if (!bossActive) {
      const thresholdPx = nextBossLevel * LEVEL_PX;
      if (thresholdPx > climbScroll && thresholdPx < climbScroll + travelPx) travelPx = thresholdPx - climbScroll;
    }
    warpTimer = 1.5;
    warpRemainingPx = travelPx;
    warpSpeedPx = travelPx / 1.5;
    climbScore += WARP_SCORE;
    addCoins(25);
    addPopup(door.x, CLIMBER_Y - 86, '↑' + Math.max(1, Math.round(travelPx / LEVEL_PX)) + ' LEVELS! +' + WARP_SCORE, '#67e8f9');
    playSynth(280, 1500, 0.38, 'sawtooth', 0.045);
    return true;
  }

  function updatePowerTimers(dt) {
    if (perkT > 0) { perkT = Math.max(0, perkT - dt); if (perkT <= 0) perkTier = 0; }
    if (shieldT > 0) shieldT = Math.max(0, shieldT - dt);
    if (shurikenModeT > 0) shurikenModeT = Math.max(0, shurikenModeT - dt);
    if (invisT > 0) invisT = Math.max(0, invisT - dt);
    if (magnetT > 0) magnetT = Math.max(0, magnetT - dt);
  }

  function updatePowerUI() {
    const wrap = document.getElementById('stat-power-wrap');
    if (!wrap) return;
    let txt = '';
    if (shieldT > 0) txt += '🛡' + Math.ceil(shieldT) + ' ';
    if (shurikenModeT > 0) txt += '✦' + Math.ceil(shurikenModeT) + ' ';
    if (invisT > 0) txt += '👻' + Math.ceil(invisT) + ' ';
    if (magnetT > 0) txt += '🧲' + Math.ceil(magnetT) + ' ';
    if (perkActive()) txt = perkIconText() + Math.ceil(perkT) + ' ' + txt;
    txt = txt.trim();
    const low = (shieldT > 0 && shieldT <= 5) || (shurikenModeT > 0 && shurikenModeT <= 5) || (invisT > 0 && invisT <= 5) || (magnetT > 0 && magnetT <= 5) || (perkActive() && perkT <= 5);
    wrap.style.color = low ? '#f87171' : '#67e8f9';
    if (txt !== lastPowerText) {
      lastPowerText = txt;
      wrap.textContent = txt;
      wrap.style.display = txt ? '' : 'none';
    }
  }

  function resetPowerups() {
    perkT = 0;
    perkTier = 0;
    shieldT = 0;
    shurikenModeT = 0;
    invisT = 0;
    magnetT = 0;
    comboKind = null;
    comboCount = 0;
    lootTotal = 0;
    magnetPending = false;
    modeStarT = 0;
    modeStars.length = 0;
    lastPowerText = ' ';
    updatePowerUI();
  }

  function activatePower(name) {
    const hx = gameMode === 'climber' ? climberX : HERO_X;
    const hy = gameMode === 'climber' ? CLIMBER_Y - 96 : hero.y - 130;
    if (name === 'shield') {
      shieldT = 30;
      addPopup(hx, hy, 'SHIELD MODE!', '#67e8f9');
      playSynth(520, 1040, 0.2, 'triangle', 0.055);
    } else if (name === 'shuriken') {
      shurikenModeT = 30;
      modeStarT = 0;
      addPopup(hx, hy, 'SHURIKEN MODE!', '#a5f3fc');
      playSynth(700, 1400, 0.2, 'triangle', 0.055);
    } else if (name === 'invis') {
      invisT = 30;
      addPopup(hx, hy, 'INVISIBLE!', '#c4b5fd');
      playSynth(400, 900, 0.22, 'sine', 0.055);
    }
    updatePowerUI();
  }

  function registerLoot(kind) {
    if (kind === 'magnet' || kind === '1up' || kind === 'coin') return;
    if (kind === comboKind) comboCount++;
    else {
      comboKind = kind;
      comboCount = 1;
    }
    lootTotal++;
    if (comboCount >= 5) {
      comboCount = 0;
      comboKind = null;
      if (kind === 'gift') activatePower('shield');
      else if (kind === 'cane') activatePower('shuriken');
      else if (kind === 'stocking') activatePower('invis');
    }
    if (lootTotal >= 15) magnetPending = true;
  }

  function spawnMagnetPickup() {
    const lane = Math.floor(Math.random() * 4);
    if (!climberPickupClear(lane, -60)) return false;
    climbCollectibles.push({ lane, x: LANES[lane], y: -60, kind: 'magnet', pts: 0, color: '#f0abfc', bob: rand(0, 6.28) });
    return true;
  }

  function spawnLootAt(kind, lane, y) {
    const ln = Math.max(0, Math.min(3, lane | 0));
    const tier = COLLECTIBLE_TIERS.find(t => t.kind === kind);
    climbCollectibles.push({
      lane: ln, x: LANES[ln], y, kind,
      pts: tier ? tier.pts : 0,
      color: tier ? tier.color : '#f0abfc',
      bob: rand(0, 6.28)
    });
  }

  function updateModeStars(dt) {
    if (shurikenModeT > 0 && !gameOver && warpTimer <= 0 && rewindTimer <= 0) {
      modeStarT -= dt;
      if (modeStarT <= 0) {
        if (gameMode === 'climber') {
          let best = null;
          let bestScore = 1e9;
          for (const h of climbHazards) {
            if (h.y < CLIMBER_Y + 30 && h.y > -60) {
              const sc = Math.abs(h.y - (CLIMBER_Y - 12)) + Math.abs(h.x - climberX) * 0.4;
              if (sc < bestScore) {
                bestScore = sc;
                best = h;
              }
            }
          }
          if (best) {
            modeStarT = 0.5;
            const sx = climberX;
            const sy = CLIMBER_Y - 60;
            const dist = Math.hypot(best.x - sx, best.y - sy) || 1;
            const leadY = best.y + (best.vy || 200) * (dist / 980);
            const dx = best.x - sx;
            const dy = leadY - sy;
            const d2 = Math.hypot(dx, dy) || 1;
            modeStars.push({ x: sx, y: sy, vx: (dx / d2) * 980, vy: (dy / d2) * 980, life: 1.2 });
          } else modeStarT = 0.12;
        } else {
          let target = null;
          let targetDist = 1e9;
          for (const r of rooftops) {
            if (r.x + r.width < hero.x - 20) continue;
            for (const obs of r.obstacles) {
              const ox = r.x + obs.x + obs.w / 2;
              if (ox > hero.x + 30 && ox - hero.x < targetDist) {
                targetDist = ox - hero.x;
                target = { x: ox, y: r.y - obs.h / 2 };
              }
            }
          }
          for (const b of bossBolts) {
            if (b.x > hero.x + 20 && b.x - hero.x < targetDist) {
              targetDist = b.x - hero.x;
              target = { x: b.x, y: b.y };
            }
          }
          if (target && targetDist < 800) {
            modeStarT = 0.55;
            const sx = hero.x + 12;
            const sy = hero.y - 64;
            const vy = Math.max(-520, Math.min(520, ((target.y - sy) * 1000) / Math.max(40, target.x - sx)));
            modeStars.push({ x: sx, y: sy, vx: 1000, vy, life: 1.1 });
          } else modeStarT = 0.15;
        }
      }
    }
    for (let i = modeStars.length - 1; i >= 0; i--) {
      const st = modeStars[i];
      st.life -= dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      let dead = st.life <= 0;
      if (gameMode === 'climber') {
        for (let j = climbHazards.length - 1; j >= 0; j--) {
          const hz = climbHazards[j];
          if (Math.abs(hz.x - st.x) < 30 && Math.abs(hz.y - st.y) < 34) {
            climbHazards.splice(j, 1);
            climbScore += 15;
            addPopup(hz.x, hz.y - 18, 'STAR! +15', '#67e8f9');
            playSynth(1200, 700, 0.1, 'triangle', 0.05);
            dead = true;
            break;
          }
        }
        if (st.y < -60 || st.y > CLIMB_H + 60 || st.x < -60 || st.x > CLIMB_W + 60) dead = true;
      } else {
        for (const r of rooftops) {
          if (dead) break;
          if (st.x < r.x - 40 || st.x > r.x + r.width + 40) continue;
          for (let oi = 0; oi < r.obstacles.length; oi++) {
            const obs = r.obstacles[oi];
            if (st.x >= r.x + obs.x && st.x <= r.x + obs.x + obs.w && st.y >= r.y - obs.h - 6 && st.y <= r.y + 4) {
              r.obstacles.splice(oi, 1);
              addPopup(st.x - worldScroll, st.y - 22, 'STAR!', '#67e8f9');
              playSynth(1200, 700, 0.1, 'triangle', 0.05);
              dead = true;
              break;
            }
          }
        }
        if (!dead) {
          for (let bi = bossBolts.length - 1; bi >= 0; bi--) {
            const b = bossBolts[bi];
            if (Math.abs(b.x - st.x) < 30 && Math.abs(b.y - st.y) < 30) {
              bossBolts.splice(bi, 1);
              addPopup(st.x - worldScroll, st.y - 22, 'STAR!', '#67e8f9');
              dead = true;
              break;
            }
          }
        }
        if (st.x < worldScroll - 80 || st.x > worldScroll + W + 160 || st.y > H + 60) dead = true;
      }
      if (dead) modeStars.splice(i, 1);
    }
  }

  function drawModeStars() {
    for (const st of modeStars) drawBossShot({ x: st.x, y: st.y, kind: 'star' });
  }

  function drawPowerAuras() {
    const hx = gameMode === 'climber' ? climberX : HERO_X;
    const hy = gameMode === 'climber' ? CLIMBER_Y - 24 : hero.y - 42;
    if (shieldT > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(103,232,249,${(0.55 + 0.3 * Math.sin(time * 6)).toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(hx, hy, 60 + Math.sin(time * 5) * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(103,232,249,0.22)';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(hx, hy, 66, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (perkActive()) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,209,102,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hx, hy, 74 + Math.sin(time * 7) * 5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (magnetT > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(240,171,252,0.35)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 12]);
      ctx.beginPath(); ctx.arc(hx, hy, 120 + Math.sin(time * 4) * 8, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  function bossSpeedMul() {
    return Math.min(1.5, 1 + 0.07 * (bossWave - 1));
  }

  function bossPos() {
    if (gameMode === 'climber') return { x: 360, y: 205 };
    return { x: worldScroll + W - 165, y: 256 + Math.sin(time * 1.7) * 14 };
  }

  function refreshBossBtn() {
    if (btnBoss) btnBoss.classList.toggle('active', bossActive);
  }

  function clearBoss() {
    bossActive = false;
    bossState = 'idle';
    bossTimer = 0;
    bossFlashT = 0;
    bossSpawnT = 0;
    bossHP = 0;
    bossMaxHP = 0;
    bossBoltsToThrow = 0;
    bossThrowT = 0;
    bossAttackHit = false;
    bossShots.length = 0;
    bossBolts.length = 0;
    runnerPickups.length = 0;
    scoreMulT = 0;
    refreshBossBtn();
  }

  function resetBossRun() {
    clearBoss();
    bossWave = 1;
    nextBossLevel = 100;
    nextBossDist = 1000;
    bossPickupTimer = 1;
    bossParticles.length = 0;
  }

  function spawnBoss() {
    if (bossActive || gameOver) return false;
    bossActive = true;
    if (gameMode === 'climber') climbHazards.length = 0;
    else for (const r of rooftops) r.obstacles.length = 0;
    bossMaxHP = (gameMode === 'climber' ? 12 : 14) + (bossWave - 1) * 4;
    bossHP = bossMaxHP;
    bossState = 'idle';
    bossTimer = 1.1;
    bossFireT = 0.4;
    bossSpawnT = 0;
    bossFlashT = 0;
    bossBoltsToThrow = 0;
    bossThrowT = 0;
    bossAttackHit = false;
    refreshBossBtn();
    playSynth(180, 60, 0.4, 'sawtooth', 0.06);
    return true;
  }

  function toggleBoss() {
    if (bossActive) clearBoss();
    else spawnBoss();
  }

  function spawnBossBurst(sx, sy) {
    const colors = ['#84cc16', '#ffd166', '#ff4d6d', '#67e8f9', '#f8fafc'];
    for (let i = 0; i < 46; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(90, 430);
      bossParticles.push({
        x: sx, y: sy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
        life: 0, maxLife: rand(0.9, 1.6),
        size: rand(3, 8), rot: rand(0, 6.28), vr: rand(-9, 9),
        color: colors[i % colors.length]
      });
    }
  }

  function defeatBoss() {
    bossState = 'defeated';
    bossTimer = 1.3;
    bossFlashT = 0.25;
    const p = bossPos();
    const sx = gameMode === 'climber' ? p.x : p.x - worldScroll;
    spawnBossBurst(sx, p.y);
    if (gameMode === 'climber') {
      climbScore += 1000;
      scoreMulT = 20;
      nextBossLevel = Math.floor(climbScroll / LEVEL_PX) + 100;
      addPopup(p.x, p.y + 96, 'BOSS DOWN! +1000', '#ffd166');
    } else {
      distance += 50;
      nextBossDist = Math.floor(distance) + 1000;
      addPopup(sx, p.y + 96, 'BOSS DOWN!', '#ffd166');
    }
    addCoins(100);
    addPopup(sx, p.y + 130, '+100 COINS', '#ffd166');
    playSynth(520, 1180, 0.35, 'triangle', 0.06);
    bossWave++;
  }

  function bossHit(dmg) {
    if (!bossActive || bossState === 'defeated') return;
    bossHP -= dmg;
    bossFlashT = 0.18;
    const p = bossPos();
    const sx = gameMode === 'climber' ? p.x : p.x - worldScroll;
    addPopup(sx, p.y - 98, '-' + dmg, '#ffd166');
    playSynth(300, 140, 0.12, 'square', 0.05);
    if (bossHP <= 0) {
      bossHP = 0;
      defeatBoss();
    }
  }

  function fireBossShot(sx, sy, dmg, kind = 'bolt', count = 1) {
    if (!bossActive || bossState === 'defeated') return;
    for (let i = 0; i < count; i++) {
      bossShots.push({ x: sx, y: sy, dmg, kind, life: 2.5, delay: i * 0.09 });
    }
    playSynth(880, 1320, 0.1, 'triangle', 0.04);
  }

  function bossThrowOne() {
    const p = bossPos();
    if (gameMode === 'climber') {
      const lane = Math.random() < 0.55 ? climberLane : Math.floor(Math.random() * 4);
      spawnHazardAt(Math.random() < 0.5 ? 'ornament' : 'icicle', lane, 252);
    } else {
      const tx = hero.x + rand(40, 170);
      const ty = hero.y - 60;
      const dx = tx - p.x;
      const dy = ty - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = rand(430, 530);
      bossBolts.push({
        x: p.x - 70, y: p.y + 12,
        vx: (dx / d) * sp, vy: (dy / d) * sp - 130,
        rot: rand(0, 6.28),
        kind: Math.random() < 0.5 ? 'ornament' : 'icicle'
      });
    }
    playSynth(240, 120, 0.1, 'square', 0.035);
  }

  function updateBossShots(dt) {
    for (let i = bossShots.length - 1; i >= 0; i--) {
      const s = bossShots[i];
      if (s.delay > 0) {
        s.delay -= dt;
        continue;
      }
      s.life -= dt;
      const bp = bossPos();
      const dx = bp.x - s.x;
      const dy = bp.y - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      s.x += (dx / dist) * 960 * dt;
      s.y += (dy / dist) * 960 * dt;
      if (dist < 48) {
        bossHit(s.dmg);
        bossShots.splice(i, 1);
      } else if (s.life <= 0) {
        bossShots.splice(i, 1);
      }
    }
  }

  function updateBossParticles(dt) {
    for (let i = bossParticles.length - 1; i >= 0; i--) {
      const p = bossParticles[i];
      p.life += dt;
      p.vy += 330 * dt;
      p.vx *= Math.exp(-dt * 1.6);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.life >= p.maxLife) bossParticles.splice(i, 1);
    }
  }

  function updateRunnerBossBits(dt) {
    if (magnetPending && bossActive && bossState !== 'defeated' && !gameOver) {
      for (const r of rooftops) {
        if (r.x > hero.x + 520 && r.x < hero.x + 1700) {
          const mx = r.x + r.width * 0.5;
          const my = r.y - 82;
          if (runnerPickupClear(mx, my)) {
            runnerPickups.push({ x: mx, y: my, kind: 'magnet', bob: 0 });
            magnetPending = false;
            lootTotal = 0;
          }
          break;
        }
      }
    }
    if (bossActive && !gameOver && bossState !== 'defeated') {
      bossPickupTimer -= dt;
      if (bossPickupTimer <= 0) {
        let spawnedPickup = false;
        for (const r of rooftops) {
          if (r.x > hero.x + 520 && r.x < hero.x + 1700) {
            const px2 = r.x + r.width * rand(0.35, 0.65);
            const py2 = r.y - 82;
            if (runnerPickupClear(px2, py2)) {
              runnerPickups.push({
                x: px2,
                y: py2,
                kind: runnerPickups.length % 2 ? 'cookie' : 'gift',
                bob: rand(0, 6.28)
              });
              spawnedPickup = true;
            }
            break;
          }
        }
        bossPickupTimer = spawnedPickup ? rand(1.6, 2.6) : 0.4;
      }
    }
    for (let i = runnerPickups.length - 1; i >= 0; i--) {
      const p = runnerPickups[i];
      if (p.x < worldScroll - 80) {
        runnerPickups.splice(i, 1);
        continue;
      }
      if (magnetT > 0 && p.kind !== 'magnet' && Math.abs(p.x - hero.x) < 250) {
        p.x += (hero.x - p.x) * Math.min(1, dt * 5);
      }
      if (!gameOver && Math.abs(p.x - hero.x) < 38 && Math.abs((hero.y - 42) - p.y) < 66) {
        if (p.kind === 'magnet') {
          magnetT = 12;
          addPopup(p.x - worldScroll, p.y - 24, 'MAGNET!', '#f0abfc');
          playSynth(440, 880, 0.16, 'triangle', 0.055);
        } else {
          const dizzyMul = bossState === 'dizzy' ? 2 : 1;
          if (p.kind === 'gift') fireBossShot(hero.x, hero.y - 72, dizzyMul, 'star', 3);
          else fireBossShot(hero.x, hero.y - 72, dizzyMul, 'star', 2);
          addPopup(p.x - worldScroll, p.y - 24, p.kind === 'gift' ? '+100' : 'STAR!', p.kind === 'gift' ? '#ffd166' : '#fbbf24');
          playSynth(p.kind === 'gift' ? 700 : 980, p.kind === 'gift' ? 1050 : 1400, 0.12, 'triangle', 0.05);
          registerLoot(p.kind);
          addCoins(5);
        }
        runnerPickups.splice(i, 1);
      }
    }
    for (let i = bossBolts.length - 1; i >= 0; i--) {
      const b = bossBolts[i];
      b.vy += GRAVITY * 0.55 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += dt * 6;
      let gone = b.x < worldScroll - 140 || b.y > H + 90;
      if (!gone && !gameOver && invisT <= 0 && !perkActive() && runnerWarpT <= 0 && runnerInvulnT <= 0 && Math.abs(b.x - hero.x) < 30 && Math.abs(b.y - (hero.y - 42)) < 48) {
        gone = true;
        if (mode === 'auto') {
          addPopup(hero.x - worldScroll, hero.y - 96, 'DODGE!', '#93c5fd');
          playSynth(500, 760, 0.1, 'triangle', 0.045);
        } else if (shieldT > 0) {
          addPopup(hero.x - worldScroll, hero.y - 96, 'SHIELD!', '#67e8f9');
          playSynth(900, 500, 0.14, 'triangle', 0.055);
          bossAttackHit = true;
        } else {
          bossAttackHit = true;
          triggerGameOver('Clipped by a hurled ornament.');
        }
      }
      if (gone) bossBolts.splice(i, 1);
    }
  }

  function updateBoss(dt) {
    if (scoreMulT > 0) scoreMulT = Math.max(0, scoreMulT - dt);
    updateBossParticles(dt);
    if (!bossActive) return;
    if (bossSpawnT < 1) bossSpawnT = Math.min(1, bossSpawnT + dt * 1.6);
    if (bossFlashT > 0) bossFlashT = Math.max(0, bossFlashT - dt);
    updateBossShots(dt);
    if (gameMode === 'runner') updateRunnerBossBits(dt);
    if (!gameOver && bossState !== 'defeated') {
      bossFireT -= dt;
      if (bossFireT <= 0) {
        bossFireT = bossState === 'dizzy' ? 0.45 : 0.85;
        const dmg = bossState === 'dizzy' ? 2 : 1;
        if (gameMode === 'climber') fireBossShot(climberX, CLIMBER_Y - 60, dmg, 'star', 1);
        else fireBossShot(hero.x, hero.y - 72, dmg, 'star', 1);
      }
    }
    if (gameOver) return;
    bossTimer -= dt;
    if (bossState === 'defeated') {
      if (bossTimer <= 0) clearBoss();
    } else if (bossState === 'idle') {
      if (bossTimer <= 0) {
        bossState = 'telegraph';
        bossTimer = 0.6;
        playSynth(220, 440, 0.18, 'sawtooth', 0.04);
      }
    } else if (bossState === 'telegraph') {
      if (bossTimer <= 0) {
        bossState = 'attack';
        bossAttackHit = false;
        bossBoltsToThrow = gameMode === 'climber' ? 3 : 2;
        bossThrowT = 0;
        bossTimer = 1.1;
      }
    } else if (bossState === 'attack') {
      if (bossBoltsToThrow > 0) {
        bossThrowT -= dt;
        if (bossThrowT <= 0) {
          bossThrowOne();
          bossBoltsToThrow--;
          bossThrowT = 0.22;
        }
      }
      if (bossTimer <= 0 && bossBoltsToThrow <= 0) {
        bossState = 'dizzy';
        bossTimer = 2.8;
        if (!bossAttackHit) {
          const p = bossPos();
          const sx = gameMode === 'climber' ? p.x : p.x - worldScroll;
          addPopup(sx, p.y - 132, 'CLEAN DODGE +1', '#67e8f9');
          bossHit(1);
        }
      }
    } else if (bossState === 'dizzy') {
      if (bossTimer <= 0) {
        bossState = 'idle';
        bossTimer = rand(1.1, 1.7);
      }
    }
  }

  function drawBossClaw(cx, cy, s, dark, fur) {
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.arc(cx, cy, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = fur;
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 4 * s, cy + 2 * s);
    ctx.quadraticCurveTo(cx - s * 20, cy + s * 10, cx - s * 26, cy + s * 26);
    ctx.moveTo(cx + 2 * s, cy + 5 * s);
    ctx.quadraticCurveTo(cx + s * 4, cy + s * 18, cx + s * 2, cy + s * 30);
    ctx.moveTo(cx + 7 * s, cy + 2 * s);
    ctx.quadraticCurveTo(cx + s * 20, cy + s * 10, cx + s * 24, cy + s * 24);
    ctx.stroke();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - s * 26, cy + s * 26);
    ctx.lineTo(cx - s * 30, cy + s * 34);
    ctx.moveTo(cx + s * 2, cy + s * 30);
    ctx.lineTo(cx + s * 1, cy + s * 39);
    ctx.moveTo(cx + s * 24, cy + s * 24);
    ctx.lineTo(cx + s * 29, cy + s * 31);
    ctx.stroke();
  }

  function drawBossMonster(x, y, s) {
    const flash = bossFlashT > 0;
    const fur = flash ? '#ffffff' : '#65a30d';
    const furLight = flash ? '#ffffff' : '#84cc16';
    const dark = flash ? '#e5e7eb' : '#14532d';
    const faceC = '#4d7c0f';
    const scarfC = flash ? '#fecaca' : '#450a0a';
    const scarfE = flash ? '#ffffff' : '#7f1d1d';
    const eyeC = flash ? '#ffffff' : '#fde047';
    const dizzy = bossState === 'dizzy' || bossState === 'defeated';
    const tele = bossState === 'telegraph';
    const atk = bossState === 'attack';
    const teleP = tele ? 1 - Math.max(0, bossTimer) / 0.6 : 0;
    const bob = Math.sin(time * 2.2) * 5;
    const shrug = !tele && !atk && !dizzy ? Math.max(0, Math.sin(time * 1.8)) * 7 : 0;
    ctx.save();
    ctx.translate(x, y + bob);
    const enter = 0.55 + 0.45 * bossSpawnT;
    ctx.scale(s * enter, s * enter);
    ctx.globalAlpha *= Math.max(0.15, bossSpawnT);
    if (bossState === 'defeated') {
      const t = Math.max(0, bossTimer) / 1.3;
      ctx.rotate((1 - t) * 2.4);
      ctx.translate(0, (1 - t) * 90);
      ctx.globalAlpha *= Math.max(0, t);
    }
    if (dizzy) ctx.rotate(Math.sin(time * 5.2) * 0.07);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = dark;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-14, 72); ctx.lineTo(-30, 110); ctx.lineTo(-26, 140); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, 72); ctx.lineTo(30, 108 + Math.sin(time * 3.1) * 5); ctx.lineTo(28, 138); ctx.stroke();
    ctx.strokeStyle = fur;
    ctx.lineWidth = 5;
    for (const fx of [-26, 28]) {
      ctx.beginPath();
      ctx.moveTo(fx - 8, 146);
      ctx.quadraticCurveTo(fx - 16, 156, fx - 22, 154);
      ctx.moveTo(fx, 148);
      ctx.quadraticCurveTo(fx - 2, 158, fx + 1, 160);
      ctx.moveTo(fx + 8, 146);
      ctx.quadraticCurveTo(fx + 16, 154, fx + 22, 152);
      ctx.stroke();
    }
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-40, 30);
    ctx.bezierCurveTo(-52, -28, -18, -58, 22, -52);
    ctx.bezierCurveTo(52, -46, 54, 8, 38, 52);
    ctx.bezierCurveTo(24, 86, -26, 86, -40, 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#1e6b3a';
    ctx.beginPath(); ctx.ellipse(2, 34, 26, 38, 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = furLight;
    const spikes = [[-44, 38, -58, 22], [-50, 8, -62, -6], [-46, -22, -56, -36], [-34, -44, -40, -60], [-12, -56, -12, -72], [12, -58, 18, -74]];
    for (const sp of spikes) {
      ctx.beginPath();
      ctx.moveTo(sp[0], sp[1]);
      ctx.lineTo(sp[2], sp[3]);
      ctx.lineTo(sp[0] + 16, sp[1] - 4);
      ctx.closePath(); ctx.fill();
    }
    const lh = { x: -86, y: 30 - shrug };
    const le = { x: -62, y: 6 - shrug * 0.4 };
    ctx.strokeStyle = dark;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-34, -16); ctx.lineTo(le.x, le.y); ctx.lineTo(lh.x, lh.y); ctx.stroke();
    drawBossClaw(lh.x, lh.y, 0.9, dark, fur);
    let rh;
    if (tele) rh = { x: 84, y: -56 - teleP * 12 + Math.sin(time * 42) * 2.5 * teleP };
    else if (atk) rh = { x: 98, y: 46 };
    else if (dizzy) rh = { x: 66, y: 62 };
    else rh = { x: 80, y: 28 + Math.sin(time * 2.2 + 1) * 5 };
    const re2 = { x: 60, y: rh.y * 0.35 - 4 };
    ctx.strokeStyle = dark;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(36, -16); ctx.lineTo(re2.x, re2.y); ctx.lineTo(rh.x, rh.y); ctx.stroke();
    drawBossClaw(rh.x, rh.y, 1.15, dark, fur);
    if (tele || atk) {
      ctx.save();
      ctx.translate(rh.x, rh.y - 16);
      ctx.fillStyle = flash ? '#ffffff' : '#a855f7';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = flash ? '#ffffff' : '#e9d5ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(0, 0); ctx.lineTo(6, -5); ctx.moveTo(0, 0); ctx.lineTo(-3, 10); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = scarfC;
    ctx.save();
    ctx.translate(2, -46);
    ctx.rotate(-0.16);
    ctx.beginPath(); ctx.roundRect(-36, -10, 72, 20, 8); ctx.fill();
    ctx.restore();
    const flut = Math.sin(time * 6.3) * 6;
    ctx.fillStyle = scarfE;
    ctx.beginPath();
    ctx.moveTo(28, -44);
    ctx.quadraticCurveTo(58, -34 + flut, 78, -20 + flut);
    ctx.lineTo(62, -16 + flut);
    ctx.lineTo(70, -6 + flut * 0.6);
    ctx.quadraticCurveTo(50, -12, 30, -28);
    ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.translate(10, -68);
    ctx.rotate(dizzy ? Math.sin(time * 4.1) * 0.09 : -0.06);
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.moveTo(-28, -8); ctx.lineTo(-48, -26); ctx.lineTo(-20, -30); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(24, -14); ctx.lineTo(44, -30); ctx.lineTo(28, -34); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 36, 0, 0, Math.PI * 2);
    ctx.fillStyle = flash ? '#ffffff' : faceC;
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 36, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = furLight;
    const hSpikes = [[-22, -28, -28, -48], [-8, -34, -8, -54], [8, -34, 14, -52], [20, -28, 28, -44]];
    for (const sp of hSpikes) {
      ctx.beginPath();
      ctx.moveTo(sp[0], sp[1]);
      ctx.lineTo(sp[2], sp[3]);
      ctx.lineTo(sp[0] + 13, sp[1] + 4);
      ctx.closePath(); ctx.fill();
    }
    if (tele) {
      const pulse = 0.35 + 0.3 * Math.sin(time * 26);
      const eg = ctx.createRadialGradient(2, -8, 2, 2, -8, 42);
      eg.addColorStop(0, `rgba(253,224,71,${pulse.toFixed(2)})`);
      eg.addColorStop(1, 'rgba(253,224,71,0)');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(2, -8, 42, 0, Math.PI * 2); ctx.fill();
    }
    for (const ex of [-11, 14]) {
      if (dizzy) {
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 2.2;
        for (const rr of [7, 4.4, 2]) {
          ctx.beginPath();
          ctx.arc(ex, -8, rr, time * 3.4, time * 3.4 + 4.4);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = eyeC;
        ctx.beginPath();
        ctx.moveTo(ex - 9, -6);
        ctx.quadraticCurveTo(ex, -16 - (tele ? 2 : 0), ex + 9, -7);
        ctx.quadraticCurveTo(ex, 0, ex - 9, -6);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1c1917';
        ctx.beginPath(); ctx.ellipse(ex + (tele ? 1 : Math.sin(time * 0.9) * 1.6), -8, 2.2, 4.6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-13, -16);
    ctx.quadraticCurveTo(0, -20, 12, -15);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, 13);
    ctx.quadraticCurveTo(4, 25, 25, 9);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(13, 15); ctx.lineTo(19, 13); ctx.lineTo(15, 22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, 19); ctx.lineTo(7, 18); ctx.lineTo(4, 25); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c1917';
    ctx.beginPath(); ctx.arc(3, 2, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (dizzy) {
      for (let i = 0; i < 3; i++) {
        const a = time * 4 + i * 2.094;
        const sx2 = 10 + Math.cos(a) * 46;
        const sy2 = -96 + Math.sin(a) * 12;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(sx2, sy2 - 8);
        ctx.quadraticCurveTo(sx2, sy2, sx2 + 8, sy2);
        ctx.quadraticCurveTo(sx2, sy2, sx2, sy2 + 8);
        ctx.quadraticCurveTo(sx2, sy2, sx2 - 8, sy2);
        ctx.quadraticCurveTo(sx2, sy2, sx2, sy2 - 8);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBossMini(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#84cc16';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.lineTo(Math.cos(a + 0.32) * 15, Math.sin(a + 0.32) * 15);
      ctx.lineTo(Math.cos(a + 0.64) * 8, Math.sin(a + 0.64) * 8);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#65a30d';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(-3.6, -1.5, 1.9, 0, Math.PI * 2); ctx.arc(3.8, -1.8, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-4, 3.4); ctx.quadraticCurveTo(1, 6.4, 5.4, 2.8); ctx.stroke();
    ctx.restore();
  }

  function drawBossHUD() {
    if (!bossActive) return;
    const frac = Math.max(0, bossHP / Math.max(1, bossMaxHP));
    const bw = Math.min(W * 0.5, 620);
    const bx = (W - bw) / 2;
    const by = gameMode === 'climber' ? 84 : 68;
    ctx.save();
    ctx.fillStyle = 'rgba(5,8,20,0.72)';
    ctx.beginPath(); ctx.roundRect(bx - 10, by - 8, bw + 20, 30, 15); ctx.fill();
    const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
    grad.addColorStop(0, '#ef4444');
    grad.addColorStop(0.5, '#facc15');
    grad.addColorStop(1, '#84cc16');
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(bx, by, bw, 14);
    ctx.fillStyle = grad;
    ctx.fillRect(bx, by, bw * frac, 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, 14);
    ctx.strokeStyle = 'rgba(5,8,20,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < bossMaxHP; i++) {
      const tx2 = bx + bw * (i / bossMaxHP);
      ctx.moveTo(tx2, by + 2);
      ctx.lineTo(tx2, by + 12);
    }
    ctx.stroke();
    drawBossMini(bx - 26, by + 7);
    ctx.restore();
  }

  function drawFallPulse(phase, r) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 9 + phase);
    const hg = ctx.createRadialGradient(0, 0, 4, 0, 0, r + 10);
    hg.addColorStop(0, `rgba(239,68,68,${(0.32 + pulse * 0.28).toFixed(2)})`);
    hg.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(0, 0, r + 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(248,113,113,${(0.5 + pulse * 0.45).toFixed(2)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, r + pulse * 4, 0, Math.PI * 2); ctx.stroke();
  }

  function drawBossBolt(x, y, kind, rot) {
    ctx.save();
    ctx.translate(x, y);
    drawFallPulse(y * 0.02, 22);
    ctx.rotate(rot);
    if (kind === 'ornament') {
      ctx.fillStyle = '#a855f7';
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(0, 0); ctx.lineTo(6, -5); ctx.moveTo(0, 0); ctx.lineTo(-3, 10); ctx.stroke();
    } else {
      const ig = ctx.createLinearGradient(0, -26, 0, 24);
      ig.addColorStop(0, '#f0f9ff');
      ig.addColorStop(0.5, '#7dd3fc');
      ig.addColorStop(1, '#0284c7');
      ctx.fillStyle = ig;
      ctx.beginPath(); ctx.moveTo(-12, -24); ctx.lineTo(12, -24); ctx.lineTo(0, 28); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawBossShot(s) {
    const sx = gameMode === 'climber' ? s.x : s.x - worldScroll;
    ctx.save();
    ctx.translate(sx, s.y);
    if (s.kind === 'star') {
      ctx.fillStyle = 'rgba(103,232,249,0.3)';
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(time * 11);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(Math.cos(a + 0.62) * 4.5, Math.sin(a + 0.62) * 4.5);
        ctx.lineTo(Math.cos(a + 1.05) * 14, Math.sin(a + 1.05) * 14);
        ctx.lineTo(Math.cos(a + 1.35) * 4.5, Math.sin(a + 1.35) * 4.5);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,209,102,0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(time * 7);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
        ctx.quadraticCurveTo(Math.cos(a + 0.39) * 4, Math.sin(a + 0.39) * 4, Math.cos(a + 0.785) * 13, Math.sin(a + 0.785) * 13);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBossParticles() {
    for (const p of bossParticles) {
      const t = p.life / p.maxLife;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawBossLayer() {
    if (!bossActive) return;
    if (gameMode === 'runner') {
      for (const p of runnerPickups) {
        const sx = p.x - worldScroll;
        if (sx < -60 || sx > W + 60) continue;
        drawCollectible({ x: sx, y: p.y, kind: p.kind, pts: 0, color: p.kind === 'gift' ? '#ffd166' : '#fbbf24', bob: p.bob });
      }
    }
    const bp = bossPos();
    drawBossMonster(gameMode === 'climber' ? bp.x : bp.x - worldScroll, bp.y, gameMode === 'climber' ? 1.05 : 0.95);
    if (gameMode === 'runner') {
      for (const b of bossBolts) drawBossBolt(b.x - worldScroll, b.y, b.kind, b.rot);
    }
    for (const s of bossShots) drawBossShot(s);
  }

  function drawPopupsScreen() {
    if (gameMode === 'climber') return;
    ctx.textAlign = 'center';
    for (const p of popups) {
      const t = p.life / p.maxLife;
      ctx.globalAlpha = 1 - t;
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#070b18'; ctx.fillText(p.text, p.x + 1.5, p.y + 1.5);
      ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

function stepLane(dir) {
    if (paused || gameOver || gameMode !== 'climber' || warpTimer > 0 || rewindTimer > 0) return;
    const next = Math.max(0, Math.min(3, climberLane + dir));
    if (next !== climberLane) {
      climberLane = next;
      climberTilt = dir * 14;
      playSynth(310, 420, 0.06, 'triangle', 0.035);
    }
  }

function autoClimbThink() {
    const danger = [0, 0, 0, 0];
    const reward = [0, 0, 0, 0];
    for (const h of climbHazards) {
      if (h.y > 160 && h.y < CLIMBER_Y + 75) {
        const proximity = Math.max(0, 1 - Math.abs(CLIMBER_Y - h.y) / 760);
        danger[h.lane] += h.kind === 'shutter' ? proximity * 2.2 : proximity * 2.6;
      }
    }
    for (const c of climbCollectibles) {
      if (c.y > 260 && c.y < CLIMBER_Y + 12) {
        const prox = Math.max(0, 1 - (CLIMBER_Y - c.y) / 700);
        reward[c.lane] += (c.pts / 100) * prox * 1.4;
      }
    }
    for (const d of climbDoors) {
      if (d.y > 180 && d.y < CLIMBER_Y + 12) {
        const prox = Math.max(0, 1 - (CLIMBER_Y - d.y) / 780);
        reward[d.lane] += 2.4 * prox;
      }
    }
    let bestLane = climberLane, bestScore = -999;
    for (let l = 0; l < 4; l++) {
      const distPenalty = Math.abs(l - climberLane) * 0.14;
      const sc = reward[l] - danger[l] * 3.0 - distPenalty;
      if (sc > bestScore) { bestScore = sc; bestLane = l; }
    }
    if (bestLane !== climberLane && (danger[climberLane] > 0.32 || reward[bestLane] > reward[climberLane] + 0.18)) {
      const dir = bestLane > climberLane ? 1 : -1;
      climberLane += dir;
      climberTilt = dir * 10;
    }
  }



  // ---- Canvas Drawing Helpers ----
  function drawPine(cx, baseY, scale, withLights, bassBoost) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#0e2229';
    ctx.beginPath();
    ctx.moveTo(0, -54); ctx.lineTo(-11, -35); ctx.lineTo(-6, -35);
    ctx.lineTo(-16, -17); ctx.lineTo(-10, -17); ctx.lineTo(-21, 0);
    ctx.lineTo(21, 0); ctx.lineTo(10, -17); ctx.lineTo(16, -17);
    ctx.lineTo(6, -35); ctx.lineTo(11, -35);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(216, 233, 255, 0.52)';
    ctx.beginPath();
    ctx.moveTo(0, -54); ctx.lineTo(-7, -42); ctx.quadraticCurveTo(0, -39, 7, -42); ctx.closePath();
    ctx.moveTo(-11, -35); ctx.lineTo(-14, -28); ctx.quadraticCurveTo(-6, -25, 0, -29);
    ctx.quadraticCurveTo(6, -25, 14, -28); ctx.lineTo(11, -35); ctx.closePath();
    ctx.fill();

    if (withLights) {
      const dots = [[-5, -36], [4, -30], [-9, -18], [0, -21], [9, -14], [-11, -6], [3, -8], [13, -4]];
      for (let i = 0; i < dots.length; i++) {
        const [dx, dy] = dots[i];
        const col = BULB_COLORS[i % BULB_COLORS.length];
        ctx.globalAlpha = 0.22 + bassBoost * 0.22;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(dx, dy, 3.6 + bassBoost * 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.94;
        ctx.beginPath(); ctx.arc(dx, dy, 1.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawWaterTower(x, roofY) {
    ctx.save();
    ctx.translate(x, roofY);
    ctx.strokeStyle = '#10182f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(6, 0); ctx.lineTo(11, -32);
    ctx.moveTo(30, 0); ctx.lineTo(25, -32);
    ctx.moveTo(18, 0); ctx.lineTo(18, -32);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(8, -10); ctx.lineTo(27, -22);
    ctx.moveTo(28, -10); ctx.lineTo(9, -22);
    ctx.stroke();

    ctx.fillStyle = '#172038';
    ctx.strokeStyle = '#3b578c';
    ctx.lineWidth = 0.9;
    ctx.fillRect(5, -58, 26, 27);
    ctx.strokeRect(5, -58, 26, 27);

    ctx.strokeStyle = '#0c1224';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(5, -48); ctx.lineTo(31, -48);
    ctx.moveTo(5, -39); ctx.lineTo(31, -39);
    ctx.stroke();

    ctx.fillStyle = '#1c2847';
    ctx.beginPath(); ctx.moveTo(2, -58); ctx.lineTo(18, -71); ctx.lineTo(34, -58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(200, 222, 250, 0.72)';
    ctx.beginPath(); ctx.moveTo(2, -58); ctx.lineTo(18, -71); ctx.lineTo(26, -64); ctx.lineTo(13, -58); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

function drawRoyalBlueSack(x, y, rotDeg, scale = 1, bassBoost = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotDeg * Math.PI / 180);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#2563eb'; ctx.strokeStyle = 'rgba(147,197,253,0.55)'; ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.moveTo(3,-2); ctx.lineTo(-3,-11); ctx.bezierCurveTo(-6,-13,-10,-11,-9,-7); ctx.lineTo(-4,-2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath(); ctx.moveTo(-3,-8); ctx.bezierCurveTo(-9,-14,-17,-12,-13,-5); ctx.fill();

    const sg = ctx.createLinearGradient(-28, -2, 8, 35);
    sg.addColorStop(0, '#3b82f6'); sg.addColorStop(0.35, '#1d4ed8'); sg.addColorStop(0.78, '#1e3a8a'); sg.addColorStop(1, '#172554');
    ctx.fillStyle = sg;
    ctx.strokeStyle = `rgba(147,197,253,${(0.5 + bassBoost * 0.25).toFixed(2)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0,-2); ctx.bezierCurveTo(-14,-4,-30,4,-31,18);
    ctx.bezierCurveTo(-32,30,-21,37,-7,35); ctx.bezierCurveTo(6,33,12,22,10,10); ctx.bezierCurveTo(8,3,5,-1,0,-2);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = 'rgba(30,58,138,0.72)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-8,4); ctx.bezierCurveTo(-15,9,-20,18,-17,28); ctx.stroke();
    ctx.strokeStyle = 'rgba(96,165,250,0.45)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-1,6); ctx.bezierCurveTo(-5,12,-6,21,-2,29); ctx.stroke();
    ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-4,-3); ctx.quadraticCurveTo(1,-1,4,-4); ctx.stroke();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-4,-2); ctx.quadraticCurveTo(1,0,4,-3); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(-6,-10); ctx.lineTo(-10,-15); ctx.lineTo(-5,-13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ef233c'; ctx.beginPath(); ctx.moveTo(-8,-11); ctx.lineTo(-4,-17); ctx.lineTo(-2,-12); ctx.closePath(); ctx.fill();
    ctx.restore();
  }


  function drawHero(bassBoost) {
    const s = Math.sin(runPhase);
    const c = Math.cos(runPhase);
    const bobY = hero.grounded ? Math.abs(c) * -4.0 : 0;
    const tiltDeg = hero.grounded ? 0 : Math.max(-18, Math.min(18, hero.vy * 0.025));

    // Shadow on roof directly under hero
    const roofBelow = getRoofUnder(hero.x);
    if (roofBelow && hero.y <= roofBelow.y + 12) {
      const alt = Math.max(0, roofBelow.y - hero.y);
      const scale = Math.max(0.35, 1 - alt / 260);
      ctx.save();
      ctx.fillStyle = `rgba(7, 13, 31, ${(0.44 * scale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(HERO_X, roofBelow.y - 1, 22 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(HERO_X, hero.y + bobY);
    ctx.scale(hero.squashX, hero.squashY);
    if (invisT > 0) ctx.globalAlpha = 0.45;

    // Subtle moonlight rim aura behind hero
    const auraR = 46 + bassBoost * 10;
    const aura = ctx.createRadialGradient(-2, -36, 4, -2, -36, auraR);
    aura.addColorStop(0, `rgba(147, 197, 253, ${(0.16 + bassBoost * 0.1).toFixed(2)})`);
    aura.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(-2, -36, auraR, 0, Math.PI * 2); ctx.fill();

    // Flowing red scarf tails (behind body)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Tail 2 (darker under-tail)
    ctx.strokeStyle = '#9e0e23';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(scarfPts[0].x, scarfPts[0].y + 2);
    for (let i = 1; i < SCARF_NODES - 1; i++) {
      const prev = scarfPts[i - 1], cur = scarfPts[i];
      ctx.quadraticCurveTo(prev.x + 2, prev.y + 4 + i * 1.4, (prev.x + cur.x) / 2 + 2, (prev.y + cur.y) / 2 + 4 + i * 1.5);
    }
    ctx.stroke();

    // Tail 1 (bright main red scarf)
    const sg = ctx.createLinearGradient(0, -51, -80, -51);
    sg.addColorStop(0, '#ff3b52');
    sg.addColorStop(0.55, '#e01e37');
    sg.addColorStop(1, '#9e0e23');
    ctx.strokeStyle = sg;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(scarfPts[0].x, scarfPts[0].y);
    for (let i = 1; i < SCARF_NODES; i++) {
      const prev = scarfPts[i - 1], cur = scarfPts[i];
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) / 2, (prev.y + cur.y) / 2);
    }
    ctx.stroke();

    // Body tilt around hip
    ctx.translate(0, -38);
    ctx.rotate(tiltDeg * Math.PI / 180);
    ctx.translate(0, 38);

    // Back Arm
    const ba = hero.grounded ? -s : -0.6;
    const b1x = -9 + ba * 5, b1y = -37 - Math.abs(ba) * 2;
    const b2x = b1x + 6 + ba * 3, b2y = b1y + 8;
    ctx.strokeStyle = '#111521'; ctx.lineWidth = 7.5;
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(b1x, b1y); ctx.stroke();
    ctx.strokeStyle = '#171d2d'; ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(b1x, b1y); ctx.lineTo(b2x, b2y); ctx.stroke();
    ctx.fillStyle = '#0f131f'; ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(b2x, b2y, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Helper for articulated ninja legs
    function drawLeg(isFront, phase) {
      const hipX = isFront ? 2 : -2, hipY = -31;
      let kx, ky, fx, fy;
      if (hero.grounded) {
        const sw = Math.sin(phase), lf = Math.max(0, Math.cos(phase));
        kx = hipX + sw * 15; ky = hipY + 13 - lf * 6;
        fx = kx + sw * 5 - (1 - lf) * 6; fy = Math.min(0, ky + 15 - lf * 5);
      } else if (isFront) {
        kx = hipX + 15; ky = hipY + 14; fx = hipX + 9; fy = hipY + 27;
      } else {
        kx = hipX - 11; ky = hipY + 16; fx = hipX - 20; fy = hipY + 28;
      }
      ctx.strokeStyle = isFront ? '#131926' : '#0d111b';
      ctx.lineWidth = isFront ? 9.5 : 9;
      ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kx, ky); ctx.stroke();

      ctx.strokeStyle = isFront ? '#1a2234' : '#131926';
      ctx.lineWidth = isFront ? 8 : 7.5;
      ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();

      if (isFront) {
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.48)'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(hipX + 1, hipY); ctx.lineTo(kx + 1.5, ky); ctx.stroke();
      }

      // Tabi boot
      ctx.fillStyle = isFront ? '#0d111a' : '#0a0d14';
      ctx.beginPath();
      ctx.moveTo(fx - 3, fy - 1); ctx.lineTo(fx + 5, fy - 1);
      ctx.lineTo(fx + 9, fy + 4); ctx.lineTo(fx - 4, fy + 4);
      ctx.closePath(); ctx.fill();

      // White fur boot cuff
      ctx.strokeStyle = isFront ? '#ffffff' : '#f1f5f9';
      ctx.lineWidth = 2.7;
      ctx.beginPath(); ctx.moveTo(fx - 3.5, fy - 2.5); ctx.lineTo(fx + 4.5, fy - 2.5); ctx.stroke();
    }

    drawLeg(false, runPhase + Math.PI);

    // Royal-Blue Cloth Toy Sack (slung over shoulder, NOT a backpack!)
    const sackRot = hero.grounded ? -6 + s * 6 : Math.max(-22, Math.min(20, hero.vy * 0.032 - 4));
    const sackY = hero.grounded ? -50 + Math.abs(s) * 2.0 : -51;
    ctx.save();
    ctx.translate(-12, sackY);
    ctx.rotate(sackRot * Math.PI / 180);

    // Gathered ruffled top mouth
    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(3, -2); ctx.lineTo(-3, -11); ctx.bezierCurveTo(-6, -13, -10, -11, -9, -7); ctx.lineTo(-4, -2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath(); ctx.moveTo(-3, -8); ctx.bezierCurveTo(-9, -14, -17, -12, -13, -5); ctx.fill();

    // Main plump cloth sack body
    const sackGrad = ctx.createLinearGradient(-28, -2, 8, 35);
    sackGrad.addColorStop(0, '#3b82f6');
    sackGrad.addColorStop(0.35, '#1d4ed8');
    sackGrad.addColorStop(0.78, '#1e3a8a');
    sackGrad.addColorStop(1, '#172554');
    ctx.fillStyle = sackGrad;
    ctx.strokeStyle = `rgba(147, 197, 253, ${(0.5 + bassBoost * 0.25).toFixed(2)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.bezierCurveTo(-14, -4, -30, 4, -31, 18);
    ctx.bezierCurveTo(-32, 30, -21, 37, -7, 35);
    ctx.bezierCurveTo(6, 33, 12, 22, 10, 10);
    ctx.bezierCurveTo(8, 3, 5, -1, 0, -2);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Cloth drape creases
    ctx.strokeStyle = 'rgba(30, 58, 138, 0.72)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-8, 4); ctx.bezierCurveTo(-15, 9, -20, 18, -17, 28); ctx.stroke();
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-1, 6); ctx.bezierCurveTo(-5, 12, -6, 21, -2, 29); ctx.stroke();

    // Red & gold festive tie cord
    ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-4, -3); ctx.quadraticCurveTo(1, -1, 4, -4); ctx.stroke();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(1, 0, 4, -3); ctx.stroke();

    // Tiny peeking gift ribbon hint
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-10, -15); ctx.lineTo(-5, -13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ef233c';
    ctx.beginPath(); ctx.moveTo(-8, -11); ctx.lineTo(-4, -17); ctx.lineTo(-2, -12); ctx.closePath(); ctx.fill();
    ctx.restore();

    drawLeg(true, runPhase);

    // Torso (sleek black shinobi tunic with crimson trim & blue sack strap)
    ctx.save();
    ctx.translate(0, -40);
    ctx.rotate(14 * Math.PI / 180);
    ctx.translate(0, 40);

    ctx.fillStyle = '#111622';
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-10, -53); ctx.lineTo(10, -53); ctx.lineTo(12, -28); ctx.lineTo(-11, -28);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Red lapel trim
    ctx.fillStyle = '#e01e37';
    ctx.beginPath(); ctx.moveTo(-7, -53); ctx.lineTo(5, -33); ctx.lineTo(10, -33); ctx.lineTo(-1, -53); ctx.closePath(); ctx.fill();

    // White fur collar
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-10.5, -53); ctx.quadraticCurveTo(0, -48, 11, -53); ctx.stroke();

    // Royal-blue sling strap across chest
    ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-9, -52); ctx.lineTo(9, -31); ctx.stroke();
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.65)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(-9, -52); ctx.lineTo(9, -31); ctx.stroke();

    // Red waist sash + gold buckle
    ctx.fillStyle = '#d90429';
    ctx.fillRect(-12, -33, 24.5, 5.5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-2, -33.3, 6.5, 6.1);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(-0.2, -31.5, 3, 2.5);

    // Tunic hem
    ctx.fillStyle = '#0f1420';
    ctx.beginPath(); ctx.moveTo(-11, -27.5); ctx.lineTo(12, -27.5); ctx.lineTo(15, -20); ctx.lineTo(4, -22); ctx.lineTo(-13, -20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-13, -20); ctx.lineTo(4, -22); ctx.lineTo(15, -20); ctx.stroke();
    ctx.restore();

    // Head: Sleek white-tipped Ninja Santa hood & mask
    const headRot = hero.grounded ? 5 + c * 2.2 : 2 + Math.min(10, Math.max(-8, hero.vy * 0.015));
    ctx.save();
    ctx.translate(5, -62);
    ctx.rotate(headRot * Math.PI / 180);

    // Pointed Santa hood tail
    ctx.fillStyle = '#131926'; ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)'; ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-8, -7); ctx.bezierCurveTo(-19, -14, -29, -12, -34, -5);
    ctx.bezierCurveTo(-26, -2, -16, 2, -8, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-11, -6); ctx.bezierCurveTo(-19, -10, -26, -9, -30, -5); ctx.stroke();
    // Fluffy white pom-pom
    ctx.fillStyle = '#f8fbff';
    ctx.beginPath(); ctx.arc(-34, -5, 4.6, 0, Math.PI * 2); ctx.fill();

    // Hood sphere
    ctx.fillStyle = '#111622'; ctx.strokeStyle = 'rgba(191, 219, 254, 0.5)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(0, 0, 11.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // White fur headband rim
    ctx.strokeStyle = '#f8fbff'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-9, -6); ctx.bezierCurveTo(-3, -11, 7, -10, 11.2, -4); ctx.stroke();

    // Face opening slit + ninja eye
    ctx.fillStyle = '#f1c7a8';
    ctx.fillRect(0.5, -4.2, 11.2, 5.6);
    ctx.fillStyle = '#0b1020';
    ctx.beginPath(); ctx.moveTo(4.5, -1.4); ctx.lineTo(10.2, -2.1); ctx.lineTo(9.8, 0.2); ctx.lineTo(4.8, 0.1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.arc(8.4, -1.1, 0.95, 0, Math.PI * 2); ctx.fill();

    // Lower ninja mask + red trim
    ctx.fillStyle = '#0d121d';
    ctx.beginPath(); ctx.moveTo(-4, 1.2); ctx.lineTo(11.5, 1.2); ctx.bezierCurveTo(11.2, 8.2, 5, 11.5, -2, 10.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 1.6); ctx.lineTo(11.3, 1.4); ctx.stroke();
    ctx.restore();

    // Scarf neck collar
    ctx.fillStyle = '#e01e37';
    ctx.beginPath();
    ctx.moveTo(-8, -53); ctx.quadraticCurveTo(4, -49, 14, -54); ctx.quadraticCurveTo(13, -48, -7, -47); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c1121f';
    ctx.beginPath(); ctx.arc(-4, -50, 3.4, 0, Math.PI * 2); ctx.fill();

    // Front Arm gripping strap
    const armPump = hero.grounded ? c * 3.0 : -3;
    const a1x = 13, a1y = -37 + armPump * 0.4;
    const a2x = 21, a2y = -44 + armPump;
    ctx.strokeStyle = '#161d2e'; ctx.lineWidth = 7.8;
    ctx.beginPath(); ctx.moveTo(4, -47); ctx.lineTo(a1x, a1y); ctx.stroke();
    ctx.strokeStyle = '#1f283e'; ctx.lineWidth = 6.6;
    ctx.beginPath(); ctx.moveTo(a1x, a1y); ctx.lineTo(a2x, a2y); ctx.stroke();
    ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(a2x - 4, a2y + 2.5); ctx.lineTo(a2x - 2, a2y - 0.5); ctx.stroke();
    ctx.fillStyle = '#0d121d';
    ctx.beginPath(); ctx.arc(a2x, a2y, 3.8, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function renderRunnerFrame() {
    const bassBoost = bassReactive ? Math.min(1, bassLevel + beatPulse * 0.18) : 0;

    // 1. Deep winter sky
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#050814');
    sky.addColorStop(0.36, '#0b1530');
    sky.addColorStop(0.68, '#14234a');
    sky.addColorStop(1, '#1e315f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 2. Twinkling stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      ctx.globalAlpha = s.baseOp * (0.65 + 0.35 * Math.sin(time * s.speed + s.phase));
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Glowing Full Moon (bass-reactive halo!)
    const moonX = 1000, moonY = 168;
    const haloR = 192 + bassBoost * 34;
    const halo = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, haloR);
    halo.addColorStop(0, `rgba(246, 251, 255, ${(0.92 + bassBoost * 0.06).toFixed(2)})`);
    halo.addColorStop(0.28, `rgba(219, 234, 254, ${(0.42 + bassBoost * 0.14).toFixed(2)})`);
    halo.addColorStop(0.55, `rgba(147, 197, 253, ${(0.15 + bassBoost * 0.1).toFixed(2)})`);
    halo.addColorStop(1, 'rgba(96, 165, 250, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(moonX, moonY, haloR, 0, Math.PI * 2); ctx.fill();

    const moonG = ctx.createRadialGradient(moonX - 18, moonY - 18, 6, moonX, moonY, 64);
    moonG.addColorStop(0, '#ffffff');
    moonG.addColorStop(0.68, '#e8f1ff');
    moonG.addColorStop(1, '#bfd6f8');
    ctx.fillStyle = moonG;
    ctx.beginPath(); ctx.arc(moonX, moonY, 64, 0, Math.PI * 2); ctx.fill();

    // Subtle moon craters
    ctx.fillStyle = 'rgba(190, 212, 244, 0.42)';
    const craters = [[-22, -16, 10.5], [18, -7, 14], [-7, 21, 11.5], [26, 22, 6], [2, -32, 5.5]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath(); ctx.arc(moonX + cx, moonY + cy, cr, 0, Math.PI * 2); ctx.fill();
    }

    // 4. Far skyline parallax
    for (const b of farBuildings) {
      const sx = ((b.x - worldScroll * 0.08) % b.totalW + b.totalW) % b.totalW - 140;
      if (sx > W + 40 || sx + b.w < -40) continue;
      ctx.fillStyle = '#0b142c';
      ctx.fillRect(sx, b.y, b.w + 1, b.h + 10);
      ctx.fillStyle = 'rgba(54, 85, 143, 0.42)';
      ctx.fillRect(sx, b.y, b.w, 1.3);
      if (b.hasSpire) {
        ctx.strokeStyle = '#16264b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx + b.spireX, b.y); ctx.lineTo(sx + b.spireX, b.y - b.spireH); ctx.stroke();
        ctx.fillStyle = Math.sin(time * 2.6 + b.phase) > 0.25 ? 'rgba(255, 77, 109, 0.9)' : 'rgba(255, 77, 109, 0.2)';
        ctx.beginPath(); ctx.arc(sx + b.spireX, b.y - b.spireH, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 5. Soft horizon frost mist
    const mist = ctx.createLinearGradient(0, 290, 0, H);
    mist.addColorStop(0, 'rgba(40, 66, 122, 0)');
    mist.addColorStop(0.55, 'rgba(45, 76, 135, 0.22)');
    mist.addColorStop(1, 'rgba(78, 116, 181, 0.32)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 290, W, H - 290);

    // 6. Mid-ground city with water towers, glowing holiday windows & pines
    for (const b of midBuildings) {
      const sx = ((b.x - worldScroll * 0.22) % b.totalW + b.totalW) % b.totalW - 180;
      if (sx > W + 40 || sx + b.w < -40) continue;
      ctx.fillStyle = '#111a34';
      ctx.fillRect(sx, b.y, b.w, b.h + 12);
      ctx.strokeStyle = '#233661'; ctx.lineWidth = 0.8;
      ctx.strokeRect(sx, b.y, b.w, b.h + 12);
      ctx.fillStyle = 'rgba(154, 183, 223, 0.52)';
      ctx.fillRect(sx - 2, b.y - 3, b.w + 4, 5);

      for (const win of b.windows) {
        if (win.op > 0.55) {
          ctx.globalAlpha = 0.14 + bassBoost * 0.08;
          ctx.fillStyle = win.fill;
          ctx.fillRect(sx + win.x - 2.5, win.y - 2.5, 15, 19);
        }
        ctx.globalAlpha = win.op;
        ctx.fillStyle = win.fill;
        ctx.fillRect(sx + win.x, win.y, 10, 14);
      }
      ctx.globalAlpha = 1;

      if (b.waterTowerX !== null) drawWaterTower(sx + b.waterTowerX, b.y - 2);
      if (b.pineX !== null) drawPine(sx + b.pineX, b.y - 2, b.pineScale, true, bassBoost);
    }

    // 7. Back snow layer
    ctx.fillStyle = '#e6f1ff';
    for (const f of snowBack) {
      const fx = f.x + Math.sin(time * 1.2 + f.swayPhase) * f.swayAmp;
      ctx.globalAlpha = f.op;
      ctx.beginPath(); ctx.arc(fx, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 8. Foreground snowy brick rooftops
    for (const r of rooftops) {
      const rx = r.x - worldScroll;
      if (rx > W + 80 || rx + r.width < -80) continue;

      ctx.save();
      ctx.translate(rx, 0);

      // Brick facade
      ctx.fillStyle = (r.useAlt ? brickPatternB : brickPatternA) || '#1b1420';
      ctx.fillRect(0, r.y, r.width, H - r.y + 40);
      ctx.strokeStyle = '#0d0c16'; ctx.lineWidth = 1.5;
      ctx.strokeRect(0, r.y, r.width, H - r.y + 40);

      // Left edge moonlight highlight
      ctx.fillStyle = 'rgba(109, 138, 196, 0.28)';
      ctx.fillRect(1, r.y, 1.5, H - r.y + 20);

      // Parapet trim band
      ctx.fillStyle = '#2a2234';
      ctx.fillRect(-3, r.y - 1, r.width + 6, 14);

      // Warm holiday windows
      for (const win of r.windows) {
        ctx.globalAlpha = 0.14 + bassBoost * 0.1;
        ctx.fillStyle = win.color;
        ctx.fillRect(win.x - 4, win.y - 4, 32, 38);
        ctx.globalAlpha = win.op;
        ctx.fillRect(win.x, win.y, 24, 30);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#2c1e26'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(win.x + 12, win.y); ctx.lineTo(win.x + 12, win.y + 30);
        ctx.moveTo(win.x, win.y + 15); ctx.lineTo(win.x + 24, win.y + 15);
        ctx.stroke();
        ctx.fillStyle = '#e8f2ff';
        ctx.fillRect(win.x - 3, win.y + 29, 30, 5);
      }

      // Decorative pine behind ledge
      if (r.pineX !== null) drawPine(r.pineX, r.y - 2, r.pineScale, true, bassBoost);

      // Decorative antenna
      if (r.antX !== null) {
        ctx.strokeStyle = '#3e5480'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(r.antX, r.y - 4); ctx.lineTo(r.antX, r.y - r.antH);
        ctx.moveTo(r.antX - 15, r.y - r.antH + 16); ctx.lineTo(r.antX + 15, r.y - r.antH + 16);
        ctx.moveTo(r.antX - 9, r.y - r.antH + 8); ctx.lineTo(r.antX + 9, r.y - r.antH + 8);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 77, 109, 0.28)';
        ctx.beginPath(); ctx.arc(r.antX, r.y - r.antH, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath(); ctx.arc(r.antX, r.y - r.antH, 2, 0, Math.PI * 2); ctx.fill();
      }

      // Thick sculpted snow cap
      const snowG = ctx.createLinearGradient(0, r.y - 9, 0, r.y + 13);
      snowG.addColorStop(0, '#f8fbff');
      snowG.addColorStop(0.62, '#dcebff');
      snowG.addColorStop(1, '#9cb9df');
      ctx.fillStyle = snowG;
      ctx.beginPath();
      ctx.moveTo(-5, r.y + 2);
      ctx.quadraticCurveTo(-7, r.y - 7, 0, r.snowTop[0]);
      for (let i = 1; i <= r.segs; i++) {
        const sx = (i / r.segs) * r.width;
        const midX = sx - r.width / r.segs / 2;
        ctx.quadraticCurveTo(midX, r.snowTop[i] - 2.5, sx, r.snowTop[i]);
      }
      ctx.quadraticCurveTo(r.width + 7, r.y - 7, r.width + 5, r.y + 3);
      for (let i = r.segs; i >= 0; i--) {
        ctx.lineTo((i / r.segs) * r.width, r.snowBot[i]);
      }
      ctx.closePath();
      ctx.fill();

      // Draped twinkling Christmas lights
      for (const sp of r.spans) {
        ctx.strokeStyle = '#101521'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(sp.x1, r.y + 11); ctx.quadraticCurveTo(sp.midX, sp.sagY, sp.x2, r.y + 11); ctx.stroke();
        for (const bulb of sp.bulbs) {
          const tw = 0.56 + 0.44 * Math.sin(time * bulb.speed + bulb.phase);
          const haloAlpha = Math.min(0.62, (0.22 + bassBoost * 0.25) * tw);
          ctx.fillStyle = bulb.color;
          ctx.globalAlpha = haloAlpha;
          ctx.beginPath(); ctx.arc(bulb.x, bulb.y, 6.2 + bassBoost * 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = tw;
          ctx.beginPath(); ctx.arc(bulb.x, bulb.y, 3.1, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Obstacles (chimneys & vents)
      for (const obs of r.obstacles) {
        if (obs.type === 'chimney') {
          ctx.fillStyle = '#351c27'; ctx.strokeStyle = '#120b12'; ctx.lineWidth = 1.2;
          ctx.fillRect(obs.x, r.y - obs.h, obs.w, obs.h + 2);
          ctx.strokeRect(obs.x, r.y - obs.h, obs.w, obs.h + 2);
          ctx.fillStyle = '#472533';
          ctx.fillRect(obs.x - 4, r.y - obs.h - 5, obs.w + 8, 9);
          ctx.strokeRect(obs.x - 4, r.y - obs.h - 5, obs.w + 8, 9);
          ctx.fillStyle = '#f0f7ff';
          ctx.beginPath();
          ctx.moveTo(obs.x - 5, r.y - obs.h - 5);
          ctx.quadraticCurveTo(obs.x + obs.w / 2, r.y - obs.h - 12, obs.x + obs.w + 5, r.y - obs.h - 5);
          ctx.lineTo(obs.x + obs.w + 4, r.y - obs.h - 1);
          ctx.quadraticCurveTo(obs.x + obs.w / 2, r.y - obs.h - 5, obs.x - 4, r.y - obs.h - 1);
          ctx.closePath(); ctx.fill();
          if (obs.isWarpChimney && !bossActive) {
            const frostPulse = 0.7 + 0.3 * Math.sin(time * 6 + obs.x * 0.11);
            ctx.strokeStyle = '#ffffff';
            ctx.globalAlpha = frostPulse;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(obs.x + 5, r.y - obs.h - 3); ctx.lineTo(obs.x + 5, r.y - 2);
            ctx.moveTo(obs.x + obs.w / 2, r.y - obs.h - 4); ctx.lineTo(obs.x + obs.w / 2, r.y - 2);
            ctx.moveTo(obs.x + obs.w - 5, r.y - obs.h - 3); ctx.lineTo(obs.x + obs.w - 5, r.y - 2);
            ctx.stroke();
            ctx.lineWidth = 1.6;
            for (let by = r.y - obs.h + 9; by < r.y - 4; by += 9) {
              ctx.beginPath(); ctx.moveTo(obs.x + 1, by); ctx.lineTo(obs.x + obs.w - 1, by); ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(obs.x - 6, r.y - obs.h - 8, obs.w + 12, 3.5);
            for (let si = 0; si < 4; si++) {
              const soff = (time * 150 + si * 41 + obs.x) % 96;
              const sy = r.y - obs.h - 14 - si * 7;
              ctx.globalAlpha = frostPulse * (1 - soff / 96) * 0.9;
              ctx.fillRect(obs.x - 8 - soff - 14 - si * 3, sy, 14 + si * 3, 2);
            }
            ctx.globalAlpha = 1;
          }
        } else {
          ctx.fillStyle = '#374663'; ctx.strokeStyle = '#161f33'; ctx.lineWidth = 1.2;
          ctx.fillRect(obs.x, r.y - obs.h, obs.w, obs.h + 2);
          ctx.strokeRect(obs.x, r.y - obs.h, obs.w, obs.h + 2);
          ctx.strokeStyle = '#1a243b'; ctx.lineWidth = 2.2;
          for (let ly = r.y - obs.h + 6; ly < r.y - 5; ly += 6) {
            ctx.beginPath(); ctx.moveTo(obs.x + 6, ly); ctx.lineTo(obs.x + obs.w - 6, ly); ctx.stroke();
          }
          ctx.fillStyle = '#e6f1ff';
          ctx.beginPath();
          ctx.moveTo(obs.x - 2, r.y - obs.h);
          ctx.quadraticCurveTo(obs.x + obs.w / 2, r.y - obs.h - 7, obs.x + obs.w + 2, r.y - obs.h);
          ctx.lineTo(obs.x + obs.w + 1, r.y - obs.h + 4);
          ctx.lineTo(obs.x - 1, r.y - obs.h + 4);
          ctx.closePath(); ctx.fill();
        }
      }

      ctx.restore();
    }

    // 9. Chimney smoke puffs
    ctx.fillStyle = '#b9cce8';
    for (const p of smokePool) {
      if (!p.active) continue;
      const t = p.life / p.maxLife;
      ctx.globalAlpha = (1 - t) * 0.28;
      ctx.beginPath(); ctx.arc(p.x - worldScroll, p.y, p.r + t * 13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 10. Hero: Ninja Santa
    drawWingPickups();
    drawRunnerCoins();
    drawBossLayer();
    drawHero(bassBoost);

    // 11. Landing snow puffs & frost rings
    for (const p of puffPool) {
      if (!p.active) continue;
      const t = p.life / p.maxLife;
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.fillStyle = p.tint;
      ctx.beginPath(); ctx.arc(p.x - worldScroll, p.y, p.r * (1 - t * 0.45), 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#dbeafe';
    ctx.lineWidth = 2.4;
    for (const r of ringPool) {
      if (!r.active) continue;
      const t = r.life / r.maxLife;
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.beginPath(); ctx.ellipse(r.x - worldScroll, r.y, r.rx + t * 26, r.ry + t * 7, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 12. Foreground drifting snow
    ctx.fillStyle = '#ffffff';
    for (const f of snowFront) {
      const fx = f.x + Math.sin(time * 1.7 + f.swayPhase) * f.swayAmp;
      ctx.globalAlpha = f.op;
      ctx.beginPath(); ctx.arc(fx, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (runnerWarpT > 0) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const sy = (i * 47 + 30) % H;
        const sx = W - ((time * 1700 + i * 211) % (W + 340));
        ctx.globalAlpha = 0.35 + (i % 4) * 0.12;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 80 + (i % 5) * 22, sy); ctx.stroke();
      }
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, 4);
      ctx.fillRect(0, H - 4, W, 4);
      ctx.globalAlpha = 1;
    }
    if (sparkleT > 0) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 42; i++) {
        const sx = (i * 173 + 41) % W;
        const sy = (i * 97 + 23) % H;
        const tw = Math.abs(Math.sin(time * 9 + i * 1.7));
        ctx.globalAlpha = sparkleT * tw;
        const sr = 3 + tw * 6;
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr); ctx.lineTo(sx + sr * 0.32, sy - sr * 0.32); ctx.lineTo(sx + sr, sy); ctx.lineTo(sx + sr * 0.32, sy + sr * 0.32); ctx.lineTo(sx, sy + sr); ctx.lineTo(sx - sr * 0.32, sy + sr * 0.32); ctx.lineTo(sx - sr, sy); ctx.lineTo(sx - sr * 0.32, sy - sr * 0.32);
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

function drawWingPickup(p) {
  const sx = p.x - worldScroll;
  if (sx < -60 || sx > W + 60) return;
  const by = p.y + Math.sin(time * 3.4 + p.bob) * 5;
  ctx.save();
  ctx.translate(sx, by);
  ctx.fillStyle = '#a5f3fc';
  ctx.globalAlpha = 0.22 + 0.1 * Math.sin(time * 5 + p.bob);
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f0fbff';
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 1.6;
  for (let f = 0; f < 3; f++) {
    const fw = 30 - f * 6;
    const fy = -4 + f * 7;
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.quadraticCurveTo(2, fy - 12, fw, fy - 6);
    ctx.quadraticCurveTo(fw - 8, fy + 3, 10, fy + 4);
    ctx.quadraticCurveTo(0, fy + 5, -6, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-6, 6, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 7 + p.bob * 2);
  ctx.beginPath();
  ctx.moveTo(14, -18); ctx.lineTo(17, -11); ctx.lineTo(24, -8); ctx.lineTo(17, -5); ctx.lineTo(14, 2); ctx.lineTo(11, -5); ctx.lineTo(4, -8); ctx.lineTo(11, -11);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawWingPickups() {
  for (const p of wingPickups) drawWingPickup(p);
}

function drawCoinAt(x, y, r, angle) {
  if (coinImg && coinImg.complete && coinImg.naturalWidth > 0) {
    const sxv = Math.cos(angle);
    const fx = Math.abs(sxv) < 0.14 ? (sxv < 0 ? -0.14 : 0.14) : sxv;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(fx, 1);
    ctx.drawImage(coinImg, -r, -r, r * 2, r * 2);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle * 0.3);
  ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#fffbeb'; ctx.lineWidth = Math.max(1.6, r * 0.09); ctx.lineCap = 'round';
  for (let a = 0; a < 6; a++) {
    const ang = a * Math.PI / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * r * 0.62, Math.sin(ang) * r * 0.62);
    ctx.moveTo(Math.cos(ang) * r * 0.3, Math.sin(ang) * r * 0.3);
    ctx.lineTo(Math.cos(ang + 0.6) * r * 0.48, Math.sin(ang + 0.6) * r * 0.48);
    ctx.moveTo(Math.cos(ang) * r * 0.3, Math.sin(ang) * r * 0.3);
    ctx.lineTo(Math.cos(ang - 0.6) * r * 0.48, Math.sin(ang - 0.6) * r * 0.48);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRunnerCoins() {
  for (const p of runnerCoins) {
    const sx = p.x - worldScroll;
    if (sx < -60 || sx > W + 60) continue;
    drawCoinAt(sx, p.y + Math.sin(time * 3.4 + p.bob) * 5, 21, time * 3.2 + p.bob);
  }
}

function drawCollectible(c) {
    const by = c.y + Math.sin(time * 4.2 + c.bob) * 5;
    ctx.save();
    ctx.translate(c.x, by);
    // Soft halo
    ctx.fillStyle = c.color;
    ctx.globalAlpha = 0.22;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    if (c.kind === 'gift') {
      // 100 pts: Gold-wrapped Gift Box
      ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2;
      ctx.fillRect(-16, -14, 32, 28); ctx.strokeRect(-16, -14, 32, 28);
      ctx.fillStyle = '#ef233c';
      ctx.fillRect(-3.5, -14, 7, 28); ctx.fillRect(-16, -3.5, 32, 7);
      ctx.beginPath(); ctx.ellipse(-7, -17, 7, 4.5, -0.4, 0, Math.PI*2); ctx.ellipse(7, -17, 7, 4.5, 0.4, 0, Math.PI*2); ctx.fill();
    } else if (c.kind === 'cocoa') {
      // 75 pts: Steaming Hot Cocoa Mug
      ctx.fillStyle = '#ef233c'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(-13, -10, 24, 24, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(13, 2, 7, -1.2, 1.2); ctx.stroke();
      ctx.fillStyle = '#6d3b22'; ctx.fillRect(-10, -8, 18, 5);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-4, -7, 3.2, 0, Math.PI*2); ctx.arc(3, -7, 3.2, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
      const st = Math.sin(time * 5 + c.bob) * 3;
      ctx.beginPath(); ctx.moveTo(-4, -14); ctx.quadraticCurveTo(-8+st, -21, -2, -26); ctx.moveTo(4, -14); ctx.quadraticCurveTo(8-st, -21, 3, -26); ctx.stroke();
    } else if (c.kind === 'coin') {
      drawCoinAt(0, 0, 21, time * 3.2 + c.bob);
    } else if (c.kind === 'cane') {
      // 50 pts: Red/White Candy Cane
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(4, 17); ctx.lineTo(4, -8); ctx.arc(-5, -8, 9, 0, Math.PI, true); ctx.stroke();
      ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 4.5; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(4, 17); ctx.lineTo(4, -8); ctx.arc(-5, -8, 9, 0, Math.PI, true); ctx.stroke();
      ctx.setLineDash([]);
    } else if (c.kind === 'cookie') {
      // 25 pts: Star Cookie
      ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 18 : 8.5;
        if (i === 0) ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r);
        else ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (c.kind === '1up') {
      // Extra life pickup
      ctx.fillStyle = '#ef233c'; ctx.strokeStyle = '#fecdd3'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 19);
      ctx.bezierCurveTo(-24, -1, -13, -21, 0, -9);
      ctx.bezierCurveTo(13, -21, 24, -1, 0, 19);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2.5, -10, 5, 15);
      ctx.fillRect(-7, -5.5, 14, 5);
    } else if (c.kind === 'magnet') {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -2, 13, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-13, -2); ctx.lineTo(-13, 12); ctx.moveTo(13, -2); ctx.lineTo(13, 12); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(-13, 8); ctx.lineTo(-13, 16); ctx.moveTo(13, 8); ctx.lineTo(13, 16); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(-13, 17, 3.4, 0, Math.PI * 2); ctx.arc(13, 17, 3.4, 0, Math.PI * 2); ctx.fill();
    } else {
      // 10 pts: Tiny Snowbell / Stocking
      ctx.fillStyle = '#ef233c';
      ctx.beginPath();
      ctx.moveTo(-6, -15); ctx.lineTo(8, -15); ctx.lineTo(8, 6);
      ctx.quadraticCurveTo(8, 17, -10, 17); ctx.quadraticCurveTo(-17, 17, -15, 9);
      ctx.quadraticCurveTo(-14, 3, -6, 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(-8, -17, 18, 6.5);
    }
    ctx.restore();
  }

  function drawHazard(h) {
    ctx.save();
    if (h.kind === 'ornament') {
      ctx.translate(h.x, h.y);
      drawFallPulse(h.y * 0.02 + h.x * 0.01, 24);
      ctx.rotate(h.rot);
      ctx.fillStyle = '#a855f7'; ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Shatter crack lines
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-8, -9); ctx.lineTo(0, -1); ctx.lineTo(7, -6); ctx.moveTo(0, -1); ctx.lineTo(-4, 11); ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(-5, -21, 10, 6);
    } else if (h.kind === 'icicle') {
      ctx.translate(h.x, h.y);
      drawFallPulse(h.y * 0.02 + h.x * 0.01, 26);
      const ig = ctx.createLinearGradient(0, -28, 0, 26);
      ig.addColorStop(0, '#f0f9ff'); ig.addColorStop(0.5, '#7dd3fc'); ig.addColorStop(1, '#0284c7');
      ctx.fillStyle = ig;
      ctx.beginPath(); ctx.moveTo(-13, -24); ctx.lineTo(13, -24); ctx.lineTo(5, 0); ctx.lineTo(0, 28); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-3, -20); ctx.lineTo(-1, 16); ctx.stroke();
    } else {
      // Opening window shutter hazard
      ctx.translate(h.x, h.y);
      const warnPulse = h.warnTimer > 0 ? (0.45 + 0.5 * Math.sin(time * 22)) : 0;
      if (h.warnTimer > 0) {
        ctx.strokeStyle = `rgba(255, 209, 102, ${warnPulse.toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(-42, -32, 84, 64);
        ctx.fillStyle = `rgba(255, 209, 102, ${(warnPulse * 0.2).toFixed(2)})`;
        ctx.fillRect(-42, -32, 84, 64);
      }
      const swingW = 14 + h.open * 42;
      ctx.fillStyle = '#475569'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
      ctx.fillRect(h.side > 0 ? 4 : -4 - swingW, -32, swingW, 64);
      ctx.strokeRect(h.side > 0 ? 4 : -4 - swingW, -32, swingW, 64);
      ctx.fillStyle = '#ef233c'; ctx.globalAlpha = 0.72 * h.open;
      ctx.fillRect(h.side > 0 ? 4 + swingW - 5 : -4 - swingW, -32, 5, 64);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawDoor(d) {
    const bobY = Math.sin(time * 3.4 + d.bob) * 4;
    ctx.save();
    ctx.translate(d.x, d.y + bobY);
    // Cyan warp halo
    const pulse = 0.16 + 0.08 * Math.sin(time * 5 + d.bob);
    const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 86);
    halo.addColorStop(0, `rgba(103,232,249,${pulse.toFixed(2)})`);
    halo.addColorStop(1, 'rgba(103,232,249,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 86, 0, Math.PI * 2); ctx.fill();
    // Stone arched frame
    ctx.fillStyle = '#3b2e3d'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-48, 60); ctx.lineTo(-48, -18);
    ctx.arc(0, -18, 48, Math.PI, 0);
    ctx.lineTo(48, 60); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Warm light inside
    const glow = ctx.createLinearGradient(0, -58, 0, 58);
    glow.addColorStop(0, '#ffe9b0'); glow.addColorStop(0.55, '#ffb84d'); glow.addColorStop(1, '#c2410c');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.moveTo(-37, 58); ctx.lineTo(-37, -18);
    ctx.arc(0, -18, 37, Math.PI, 0);
    ctx.lineTo(37, 58); ctx.closePath(); ctx.fill();
    // Open door panel swung inward (left), gold knob
    ctx.fillStyle = '#7c2d12'; ctx.strokeStyle = '#431407'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-37, -16); ctx.lineTo(-10, -8); ctx.lineTo(-10, 50); ctx.lineTo(-37, 58);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(-16, -2); ctx.moveTo(-30, 18); ctx.lineTo(-16, 22); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(-15, 24, 4, 0, Math.PI * 2); ctx.fill();
    // Wreath near the top of the frame
    ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, -44, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ef233c';
    for (let a = 0; a < 6; a++) {
      const ang = a * Math.PI / 3 + 0.4;
      ctx.beginPath(); ctx.arc(Math.cos(ang) * 13, -44 + Math.sin(ang) * 13, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    // Snowy lintel
    ctx.fillStyle = '#e8f2ff';
    ctx.beginPath(); ctx.roundRect(-52, -74, 104, 12, 6); ctx.fill();
    // ↑10 sign + bobbing chevron
    ctx.font = '800 21px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#070b18'; ctx.fillText('↑10', 1.5, -82.5);
    ctx.fillStyle = '#67e8f9'; ctx.fillText('↑10', 0, -84);
    const chY = -124 + Math.sin(time * 4.4 + d.bob) * 4;
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(-16, chY + 5); ctx.lineTo(0, chY - 9); ctx.lineTo(16, chY + 5);
    ctx.lineTo(16, chY + 11); ctx.lineTo(0, chY - 3); ctx.lineTo(-16, chY + 11);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawClimberHero(bassBoost) {
    const s = Math.sin(climbPhase);
    const leftArmY = -44 - Math.max(0, s) * 18;
    const rightArmY = -44 - Math.max(0, -s) * 18;
    const leftLegY = 14 + Math.max(0, -s) * 12;
    const rightLegY = 14 + Math.max(0, s) * 12;

    ctx.save();
    ctx.translate(climberX, CLIMBER_Y);
    ctx.rotate(climberTilt * Math.PI / 180);

    // Subtle moonlight halo
    const aura = ctx.createRadialGradient(0, -10, 6, 0, -10, 56 + bassBoost * 10);
    aura.addColorStop(0, `rgba(147,197,253,${(0.18 + bassBoost * 0.12).toFixed(2)})`);
    aura.addColorStop(1, 'rgba(147,197,253,0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -10, 56 + bassBoost * 10, 0, Math.PI * 2); ctx.fill();

    // Blink while invulnerable after losing a life
    if (invulnTimer > 0) ctx.globalAlpha = 0.45 + 0.35 * Math.sin(time * 28);
    if (invisT > 0) ctx.globalAlpha = 0.45;

    // Wall shadow directly beneath Ninja Santa
    ctx.fillStyle = 'rgba(4, 7, 18, 0.42)';
    ctx.beginPath(); ctx.ellipse(4, 2, 26, 38, 0, 0, Math.PI * 2); ctx.fill();

    // Flowing red scarf drifting downward in winter updraft
    ctx.lineCap = 'round';
    const w1 = Math.sin(time * 9.5) * 12, w2 = Math.sin(time * 9.5 - 1.2) * 18;
    ctx.strokeStyle = '#a41328'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-4, -36); ctx.quadraticCurveTo(-18 + w1, 6, -12 + w2, 56); ctx.stroke();
    ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(4, -36); ctx.quadraticCurveTo(22 - w1 * 0.8, 12, 16 - w2 * 0.9, 68); ctx.stroke();

    // Reaching arms (hand-over-hand Crazy Climber silhouette!)
    ctx.strokeStyle = '#111622'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(-22, leftArmY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -26); ctx.lineTo(22, rightArmY); ctx.stroke();
    ctx.strokeStyle = '#ef233c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-22, leftArmY + 8); ctx.lineTo(-22, leftArmY + 3); ctx.moveTo(22, rightArmY + 8); ctx.lineTo(22, rightArmY + 3); ctx.stroke();
    ctx.fillStyle = '#0d121d'; ctx.beginPath(); ctx.arc(-22, leftArmY, 5, 0, Math.PI * 2); ctx.arc(22, rightArmY, 5, 0, Math.PI * 2); ctx.fill();

    // Stepping legs
    ctx.strokeStyle = '#0d111b'; ctx.lineWidth = 10.5;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-15, leftLegY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(15, rightLegY); ctx.stroke();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-20, leftLegY - 2); ctx.lineTo(-10, leftLegY - 2); ctx.moveTo(10, rightLegY - 2); ctx.lineTo(20, rightLegY - 2); ctx.stroke();

    // Torso (rear 3/4 view)
    ctx.fillStyle = '#111622'; ctx.strokeStyle = 'rgba(147,197,253,0.45)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-18, -34, 36, 38, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d90429'; ctx.fillRect(-19, -8, 38, 7);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-4, -8.5, 8, 8);
    // Blue sling strap
    ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(-15, -32); ctx.lineTo(16, -2); ctx.stroke();

    // Tied Royal-Blue Cloth Toy Sack slung across back!
    drawRoyalBlueSack(4, -26 + Math.abs(s) * 2.5, 16 + s * 6, 0.96, bassBoost);

    // Pointed Santa ninja hood & white pom-pom
    ctx.fillStyle = '#111622'; ctx.strokeStyle = 'rgba(191,219,254,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, -44, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f8fbff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -44, 12, -2.5, -0.65); ctx.stroke();
    // Hood tip flopping down/back
    ctx.fillStyle = '#131926';
    ctx.beginPath(); ctx.moveTo(-5, -52); ctx.quadraticCurveTo(4, -66, 18, -50); ctx.lineTo(6, -42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f8fbff'; ctx.beginPath(); ctx.arc(19, -50, 5.2, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function renderClimber(bassBoost) {
    // 1. Night sky flanks
    const sky = ctx.createLinearGradient(0, 0, 0, CLIMB_H);
    sky.addColorStop(0, '#050814'); sky.addColorStop(0.5, '#0c1836'); sky.addColorStop(1, '#192d59');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, CLIMB_W, CLIMB_H);

    for (const s of climbStars) {
      ctx.globalAlpha = s.baseOp * (0.65 + 0.35 * Math.sin(time * s.speed + s.phase));
      ctx.fillStyle = '#f0f7ff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Moon halo peeking behind top-right edge of apartment building
    const mx = 665, my = 155, mHaloR = 175 + bassBoost * 28;
    const mh = ctx.createRadialGradient(mx, my, 12, mx, my, mHaloR);
    mh.addColorStop(0, 'rgba(246,251,255,0.88)'); mh.addColorStop(0.35, `rgba(186,214,255,${(0.3+bassBoost*0.14).toFixed(2)})`); mh.addColorStop(1, 'rgba(96,165,250,0)');
    ctx.fillStyle = mh; ctx.beginPath(); ctx.arc(mx, my, mHaloR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#edf4ff'; ctx.beginPath(); ctx.arc(mx, my, 46, 0, Math.PI * 2); ctx.fill();

    // 2. Tall snowy brick apartment building wall scrolling downward
    ctx.save();
    ctx.fillStyle = brickPatternA || '#1b1420';
    ctx.translate(0, climbScroll % 18);
    ctx.fillRect(WALL_X, -20, WALL_W, CLIMB_H + 40);
    ctx.restore();

    // Subtle moonlight rim along right wall edge + dark edge left
    ctx.fillStyle = 'rgba(147, 197, 253, 0.38)'; ctx.fillRect(WALL_X + WALL_W - 4, 0, 4, CLIMB_H);
    ctx.fillStyle = 'rgba(8, 12, 26, 0.55)'; ctx.fillRect(WALL_X, 0, 6, CLIMB_H);

    // Subtle lane guide lines
    ctx.strokeStyle = 'rgba(219, 234, 254, 0.08)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const divX = (LANES[i] + LANES[i + 1]) / 2;
      ctx.beginPath(); ctx.moveTo(divX, 0); ctx.lineTo(divX, CLIMB_H); ctx.stroke();
    }

    // Repeating window rows & stone sills (scrolling smoothly with brick)
    const rowH = 190;
    const startRow = Math.floor(-climbScroll / rowH) - 1;
    const numRows = Math.ceil(CLIMB_H / rowH) + 3;
    for (let r = startRow; r < startRow + numRows; r++) {
      const wy = r * rowH + climbScroll;
      // Horizontal stone cornice band every 3 floors
      if (Math.abs(r) % 3 === 0) {
        ctx.fillStyle = '#33293f'; ctx.fillRect(WALL_X - 8, wy - 28, WALL_W + 16, 14);
        ctx.fillStyle = '#e6f1ff'; ctx.fillRect(WALL_X - 9, wy - 33, WALL_W + 18, 6);
      }
      // 4 glowing holiday windows aligned with lanes
      for (let l = 0; l < 4; l++) {
        const wx = LANES[l] - 34;
        const hash = Math.abs(Math.sin(r * 12.9898 + l * 78.233));
        const lit = hash > 0.36;
        if (lit) {
          ctx.fillStyle = hash > 0.7 ? '#fb923c' : '#ffd166';
          ctx.globalAlpha = 0.14 + bassBoost * 0.1;
          ctx.fillRect(wx - 6, wy - 6, 80, 96);
          ctx.globalAlpha = 0.85;
          ctx.fillRect(wx, wy, 68, 84);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = '#0f1629';
          ctx.fillRect(wx, wy, 68, 84);
        }
        ctx.strokeStyle = '#261a24'; ctx.lineWidth = 4;
        ctx.strokeRect(wx, wy, 68, 84);
        ctx.beginPath(); ctx.moveTo(wx + 34, wy); ctx.lineTo(wx + 34, wy + 84); ctx.moveTo(wx, wy + 42); ctx.lineTo(wx + 68, wy + 42); ctx.stroke();
        // Snowy sill
        ctx.fillStyle = '#3b2e3d'; ctx.fillRect(wx - 6, wy + 82, 80, 9);
        ctx.fillStyle = '#e8f2ff'; ctx.fillRect(wx - 6, wy + 79, 80, 5);

        // Occasional fire escape balcony rail
        if (Math.abs(r) % 3 === 1 && (l === 0 || l === 3)) {
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
          ctx.strokeRect(wx - 12, wy + 58, 92, 28);
          for (let bx = wx - 4; bx < wx + 76; bx += 14) { ctx.beginPath(); ctx.moveTo(bx, wy + 58); ctx.lineTo(bx, wy + 86); ctx.stroke(); }
        }
      }
    }

    // Vertical twinkling Christmas light strands along both building edges
    const spacing = 46;
    const strandOffset = climbScroll % spacing;
    for (let y = strandOffset - spacing; y < CLIMB_H + spacing; y += spacing) {
      const idx = Math.abs(Math.floor((y - climbScroll) / spacing));
      const colL = BULB_COLORS[idx % BULB_COLORS.length];
      const colR = BULB_COLORS[(idx + 3) % BULB_COLORS.length];
      const tw = 0.58 + 0.42 * Math.sin(time * 3.2 + idx * 0.9);
      ctx.fillStyle = colL; ctx.globalAlpha = Math.min(0.65, (0.24 + bassBoost * 0.28) * tw);
      ctx.beginPath(); ctx.arc(WALL_X + 6, y, 8 + bassBoost * 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = tw; ctx.beginPath(); ctx.arc(WALL_X + 6, y, 3.8, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = colR; ctx.globalAlpha = Math.min(0.65, (0.24 + bassBoost * 0.28) * tw);
      ctx.beginPath(); ctx.arc(WALL_X + WALL_W - 6, y + 20, 8 + bassBoost * 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = tw; ctx.beginPath(); ctx.arc(WALL_X + WALL_W - 6, y + 20, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Collectibles
    // Open warp doors (wall-mounted, Mayan pipe-entry style)
    if (!bossActive) for (const d of climbDoors) drawDoor(d);

    for (const c of climbCollectibles) drawCollectible(c);

    // 4. Hazards
    for (const h of climbHazards) drawHazard(h);

    // 5. Ninja Santa climbing hand-over-hand!
    drawBossLayer();
    drawClimberHero(bassBoost);

    // 6. Floating score popups
    ctx.textAlign = 'center';
    for (const p of popups) {
      const t = p.life / p.maxLife;
      ctx.globalAlpha = 1 - t;
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#070b18'; ctx.fillText(p.text, p.x + 1.5, p.y + 1.5);
      ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    // 7. Falling snow
    ctx.fillStyle = '#ffffff';
    for (const f of climbSnow) {
      ctx.globalAlpha = f.op;
      ctx.beginPath(); ctx.arc(f.x + Math.sin(time * 1.5 + f.sp) * f.sa, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Warp / rewind state tint (Mayan fast-forward / rewind screen edge)
    if (warpTimer > 0) {
      ctx.strokeStyle = 'rgba(103,232,249,0.55)'; ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, CLIMB_W - 10, CLIMB_H - 10);
    } else if (rewindTimer > 0) {
      ctx.strokeStyle = 'rgba(232,121,249,0.5)'; ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, CLIMB_W - 10, CLIMB_H - 10);
    }
  }

  function renderFrame() {
    const bassBoost = bassReactive ? Math.min(1, bassLevel + beatPulse * 0.18) : 0;
    if (gameMode === 'climber') renderClimber(bassBoost);
    else renderRunnerFrame();
    drawBossHUD();
    drawBossParticles();
    drawPopupsScreen();
    drawModeStars();
    drawPowerAuras();
  }


  function updateStatsUI(force = false) {
    if (gameMode === 'climber') {
      if (statWingsWrap) statWingsWrap.style.display = 'none';
      const h = Math.floor(climbHeight);
      if (force || h !== lastDispDist) { statDist.textContent = String(h); lastDispDist = h; }
      if (force || climbScore !== lastDispRoofs) { statRoofs.textContent = String(climbScore); lastDispRoofs = climbScore; }
      if (statCoins && statCoins.textContent !== String(coins)) statCoins.textContent = String(coins);
      updatePowerUI();
      return;
    }
    const d = Math.floor(distance);
    if (force || d !== lastDispDist) { statDist.textContent = String(d); lastDispDist = d; }
    if (force || roofsCleared !== lastDispRoofs) { statRoofs.textContent = String(roofsCleared); lastDispRoofs = roofsCleared; }
    if (statWingsWrap) statWingsWrap.style.display = '';
    if (statWings && statWings.textContent !== String(wings)) statWings.textContent = String(wings);
    if (statCoins && statCoins.textContent !== String(coins)) statCoins.textContent = String(coins);
    updatePowerUI();
  }

  function refreshHint() {
    const dLabel = DIFFICULTIES[difficulty].hintLabel;
    const climber = gameMode === 'climber';
    if (statALbl) statALbl.textContent = 'm';
    if (statBLbl) statBLbl.textContent = climber ? 'pts' : 'roofs';
    btnMode.textContent = mode === 'auto' ? (climber ? 'Auto-Climb' : 'Auto-Run') : 'Play Mode';
    btnMode.classList.toggle('mode-auto', mode === 'auto');
    btnMode.classList.add('active');
    if (hintControls) {
      hintControls.innerHTML = climber
        ? 'Tap L/R, swipe, or <span class="kbd">←</span>/<span class="kbd">→</span> (<span class="kbd">A</span>/<span class="kbd">D</span>) · 🚪 warp ↑10 · hit ↓5'
        : 'Tap / <span class="kbd">Space</span> jump · triple-tap floats with a wing';
    }
    hintMode.textContent = mode === 'auto'
      ? (dLabel + ' · ' + (climber ? 'Auto-Climb' : 'Auto-Run'))
      : (dLabel + ' · Play Mode');
    updateLivesUI();
    updateStatsUI(true);
  }
  function refreshLabels() { refreshHint(); }

  // ---- Main 60 FPS Simulation Loop ----
  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.036);
    lastTs = ts;

    // Bass (0-120 Hz, 0..1) + beat pulse from the Sinfinite Sound graph.
    const sr = Sound.read(ts / 1000);
    bassLevel = sr.bass;
    bassFastLevel = sr.bassFast;
    if (sr.beat) beatPulse = 1;
    beatPulse *= Math.exp(-dt * 7);

    if (!paused) {
      time += dt;
      updatePowerTimers(dt);
      updateModeStars(dt);
      const cfg = DIFFICULTIES[difficulty];
      if (gameMode === 'runner') {
      const targetSpeed = gameOver ? 0 : cfg.speed * bossSpeedMul();
      currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 4.5);

      let effSpeed = currentSpeed;
      if (runnerWarpT > 0) {
        runnerWarpT -= dt;
        const stepM = Math.min(runnerWarpRemainingM, runnerWarpSpeedMps * dt);
        runnerWarpRemainingM -= stepM;
        effSpeed = dt > 0 ? (stepM * 18) / dt : currentSpeed;
        if (runnerWarpT <= 0 || runnerWarpRemainingM <= 0) {
          runnerWarpT = 0;
          runnerWarpRemainingM = 0;
          runnerInvulnT = Math.max(runnerInvulnT, RUNNER_WARP_INVULN_S);
          runnerNoFallT = NOFALL_S;
          if (!gameOver) distance += RUNNER_WARP_BONUS_M;
          if (!gameOver) addCoins(25);
        }
      }
      if (runnerInvulnT > 0 && runnerWarpT <= 0) runnerInvulnT = Math.max(0, runnerInvulnT - dt);

      worldScroll += effSpeed * dt;
      hero.x = worldScroll + HERO_X;
      if (!gameOver) distance += (effSpeed * dt) / 18;
      if (!gameOver) {
        const dm = Math.floor(distance / 100);
        if (dm > lastCoinDist) { addCoins((dm - lastCoinDist) * 5); lastCoinDist = dm; }
      }

      ensureRooftops();
      if (!bossActive && !gameOver && runnerWarpT <= 0 && distance >= nextBossDist) {
        spawnBoss();
        nextBossDist += 1000;
      }
      updateBoss(dt);
      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.life += dt; pp.y -= 52 * dt;
        if (pp.life >= pp.maxLife) popups.splice(i, 1);
      }

      if (floatT > 0) floatT = Math.max(0, floatT - dt);
      if (hoverT > 0) hoverT = Math.max(0, hoverT - dt);
      if (sparkleT > 0) sparkleT = Math.max(0, sparkleT - dt);
      if (runnerNoFallT > 0 && runnerWarpT <= 0) runnerNoFallT = Math.max(0, runnerNoFallT - dt);
      updateWingPickups(dt);
      updateRunnerCoins(dt);
      if (perkActive() && perkTier === 3 && !gameOver && Math.random() < dt * 30) spawnSnowPuff(hero.x - 14, hero.y - 4, 3, false);

      // Smoke emission + roof clearance
      smokeTimer += dt;
      const emitSmoke = smokeTimer > 0.42;
      if (emitSmoke) smokeTimer = 0;
      for (const r of rooftops) {
        if (!r.cleared && hero.x > r.x + r.width) {
          r.cleared = true;
          if (!gameOver) roofsCleared++;
        }
        if (emitSmoke) {
          for (const obs of r.obstacles) {
            if (obs.type === 'chimney') {
              const sx = r.x + obs.smokeX;
              if (sx > worldScroll - 40 && sx < worldScroll + W + 40) spawnSmoke(sx, obs.smokeY);
            }
          }
        }
      }

      // Physics & AI
      if (!gameOver) {
        if (mode === 'auto' && runnerWarpT <= 0 && hoverT <= 0 && !(perkActive() && perkTier === 2)) autoRunThink(currentSpeed);
        if (perkActive() && perkTier === 1 && mode === 'play' && hero.grounded && runnerWarpT <= 0) {
          const sroof = getRoofUnder(hero.x);
          if (sroof) {
            for (const obs of sroof.obstacles) {
              const dObs = (sroof.x + obs.x) - hero.x;
              if (dObs < Math.max(70, currentSpeed * 0.26) && dObs > -8) { performJump(false); break; }
            }
          }
        }
        if (perkActive() && perkTier === 2 && runnerWarpT <= 0 && hoverT <= 0) {
          const sroof2 = getRoofUnder(hero.x) || rooftops.find(r => r.x + r.width > hero.x);
          if (sroof2) {
            let surfY = sroof2.y;
            for (const obs of sroof2.obstacles) {
              if (hero.x > sroof2.x + obs.x - 26 && hero.x < sroof2.x + obs.x + obs.w + 26) { surfY = sroof2.y - obs.h - 12; break; }
            }
            hero.y += (surfY - hero.y) * Math.min(1, dt * 9);
            hero.vy = 0;
            hero.grounded = true;
            if (Math.random() < dt * 22) spawnSnowPuff(hero.x - 10, hero.y, 2, false);
          }
        }
        const prevY = hero.y;
        const prevGrounded = hero.grounded;

        if (!hero.grounded) {
          if (hoverT > 0) {
            const aheadRoof = getRoofUnder(hero.x + 180) || getRoofUnder(hero.x) || rooftops.find(r => r.x + r.width > hero.x);
            if (aheadRoof) hero.y += ((aheadRoof.y - 125) - hero.y) * Math.min(1, dt * 5);
            hero.vy = 0;
          } else if (floatT > 0) {
            hero.vy += (GRAVITY * 0.18 - 850) * dt;
            if (hero.vy < -190) hero.vy = -190;
            hero.y += hero.vy * dt;
          } else {
            hero.vy += GRAVITY * (runnerNoFallT > 0 ? 0.35 : 1) * dt;
            hero.y += hero.vy * dt;
          }
          hero.coyoteTimer = Math.max(0, hero.coyoteTimer - dt);
        } else {
          hero.coyoteTimer = 0.14;
        }
        if (hero.y < 96) { hero.y = 96; if (hero.vy < 0) hero.vy = 0; }
        if (hero.jumpBuffer > 0) hero.jumpBuffer = Math.max(0, hero.jumpBuffer - dt);

        const roof = getRoofUnder(hero.x);
        if (roof && hero.vy >= 0 && prevY <= roof.y + 18 && hero.y >= roof.y) {
          hero.y = roof.y; hero.vy = 0; hero.grounded = true; hero.jumpsLeft = 2;
          if (!prevGrounded) {
            hero.squashX = 1.2; hero.squashY = 0.84;
            spawnSnowPuff(hero.x, hero.y, 7, false);
            playSynth(115, 48, 0.08, 'sine', 0.055);
          }
          if (hero.jumpBuffer > 0) performJump(false);
        } else if (!roof && hero.grounded) {
          hero.grounded = false;
        }

        if (roof) {
          const inset = cfg.hitboxInset;
          for (let oi = 0; oi < roof.obstacles.length; oi++) {
            const obs = roof.obstacles[oi];
            const ox1 = roof.x + obs.x + inset;
            const ox2 = roof.x + obs.x + obs.w - inset;
            const oyTop = roof.y - obs.h + inset;
            if (obs.isWarpChimney && obs.type === 'chimney' && runnerWarpT <= 0 && runnerInvulnT <= 0 && hero.x + 8 > ox1 && hero.x - 8 < ox2 && hero.y > roof.y - obs.h - 88 && hero.y < roof.y - obs.h + 14) {
              if (triggerRunnerWarp()) break;
            }
            if (hero.x + 8 > ox1 && hero.x - 8 < ox2 && hero.y > oyTop) {
              if (perkActive() && perkTier === 3) {
                roof.obstacles.splice(oi, 1);
                spawnSnowPuff(hero.x, hero.y - 10, 12, true);
                addPopup(HERO_X, hero.y - 96, 'PLOW!', '#ffffff');
                playSynth(300, 700, 0.16, 'sawtooth', 0.05);
                break;
              } else if (perkActive() && perkTier === 1 && mode === 'play') { hero.y = oyTop; performJump(false); }
              else if (invisT > 0 || perkActive() || runnerWarpT > 0 || runnerInvulnT > 0) {
              } else if (obs.isWarpChimney && triggerRunnerWarp()) {
                break;
              } else if (mode === 'auto') { hero.y = oyTop; performJump(false); }
              else if (shieldT > 0) {
                roof.obstacles.splice(oi, 1);
                addPopup(HERO_X, hero.y - 96, 'SHIELD!', '#67e8f9');
                playSynth(900, 500, 0.14, 'triangle', 0.055);
                break;
              }
              else triggerGameOver(obs.type === 'chimney' ? 'Clipped a snowy brick chimney.' : 'Caught a foot on a rooftop vent.');
            }
          }
        }

        if (hero.y > H + 55) {
          if (runnerWarpT > 0 || runnerNoFallT > 0) {
            const aheadRoof = getRoofUnder(hero.x + 260) || rooftops.find(r => r.x + r.width > hero.x);
            if (aheadRoof) { hero.y = aheadRoof.y; hero.vy = 0; hero.grounded = true; hero.jumpsLeft = 2; }
            else if (mode === 'auto') resetWorld();
            else triggerGameOver('Missed a snowy rooftop gap.');
          }
          else if (mode === 'auto') resetWorld();
          else triggerGameOver('Missed a snowy rooftop gap.');
        }
      }

      // Hero running phase, squash recovery & scarf trail
      runPhase += dt * (hero.grounded ? currentSpeed * 0.036 : 4.2);
      hero.squashX += (1 - hero.squashX) * Math.min(1, dt * 14);
      hero.squashY += (1 - hero.squashY) * Math.min(1, dt * 14);

      const windAnchorX = -3, windAnchorY = -51;
      scarfPts[0].x = windAnchorX; scarfPts[0].y = windAnchorY;
      for (let i = 1; i < SCARF_NODES; i++) {
        const tx = windAnchorX - i * (12.5 + currentSpeed * 0.014);
        const waveAmp = 2.5 + i * 1.6 + (bassReactive ? bassLevel * 3.0 + beatPulse * 2.4 : 0);
        const wave = Math.sin(time * (10.5 + currentSpeed * 0.008) - i * 0.95) * waveAmp;
        const ty = windAnchorY + wave - hero.vy * 0.014 * i;
        scarfPts[i].x += (tx - scarfPts[i].x) * Math.min(1, dt * 16);
        scarfPts[i].y += (ty - scarfPts[i].y) * Math.min(1, dt * (15 - i));
      }

      // Snow drift
      const wind = currentSpeed * 0.22;
      for (const f of snowBack) {
        f.x += (f.vx - wind * 0.22) * dt;
        f.y += f.vy * dt;
        if (f.y > H + 8) { f.y = -8; f.x = rand(0, W + 140); }
        if (f.x < -12) f.x = W + rand(0, 120);
      }
      for (const f of snowFront) {
        f.x += (f.vx - wind * 0.48) * dt;
        f.y += f.vy * dt;
        if (f.y > H + 10) { f.y = -10; f.x = rand(0, W + 180); }
        if (f.x < -14) f.x = W + rand(0, 140);
      }

      // Update pooled particles
      for (const p of smokePool) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) { p.active = false; continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
      for (const p of puffPool) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) { p.active = false; continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 240 * dt;
      }
      for (const r of ringPool) {
        if (!r.active) continue;
        r.life += dt;
        if (r.life >= r.maxLife) { r.active = false; continue; }
        r.y += r.vy * dt;
      }

      } else {
        const targetClimbSpeed = gameOver ? 0 : cfg.climbSpeed * bossSpeedMul() * (perkActive() && perkTier === 1 ? 1.6 : 1);
        climbSpeed += (targetClimbSpeed - climbSpeed) * Math.min(1, dt * 4.5);
        // Mayan-style warp/rewind states: animated fast climb / knockback over
        // exactly N levels in 1.5 s; collisions, spawns and AI freeze meanwhile.
        let scrollSpeed = climbSpeed;
        const stateActive = warpTimer > 0 || rewindTimer > 0;
        if (warpTimer > 0) {
          warpTimer -= dt;
          const stepPx = Math.min(warpRemainingPx, warpSpeedPx * dt);
          warpRemainingPx -= stepPx;
          scrollSpeed = dt > 0 ? stepPx / dt : 0;
          if (warpTimer <= 0 || warpRemainingPx <= 0) {
            warpTimer = 0; warpRemainingPx = 0;
            invulnTimer = Math.max(invulnTimer, 1.6);
          }
        } else if (rewindTimer > 0) {
          rewindTimer -= dt;
          const stepPx = Math.min(rewindRemainingPx, rewindSpeedPx * dt);
          rewindRemainingPx -= stepPx;
          scrollSpeed = dt > 0 ? -stepPx / dt : 0;
          if (rewindTimer <= 0 || rewindRemainingPx <= 0) { rewindTimer = 0; rewindRemainingPx = 0; }
        }
        const scrollDelta = scrollSpeed * dt;
        climbScroll = Math.max(0, climbScroll + scrollDelta);
        if (!gameOver) climbHeight = Math.max(0, climbHeight + scrollDelta / 22);
        if (!gameOver) {
          const lvNow = Math.floor(climbScroll / LEVEL_PX);
          if (lvNow > lastCoinLevel) { addCoins((lvNow - lastCoinLevel) * 2); lastCoinLevel = lvNow; }
        }
        if (!gameOver && !stateActive && mode === 'auto') autoClimbThink();
        climberX += (LANES[climberLane] - climberX) * Math.min(1, dt * (perkActive() && perkTier === 3 ? 34 : 15));
        climberTilt += (0 - climberTilt) * Math.min(1, dt * 10);
        climbPhase += dt * (scrollSpeed * 0.032);
        if (!gameOver && !stateActive) {
          collectTimer -= dt;
          if (collectTimer <= 0) { collectTimer = spawnCollectible() ? cfg.collectInterval * rand(0.78, 1.25) : 0.3; }
          hazardTimer -= dt;
          if (hazardTimer <= 0) { hazardTimer = (!bossActive && spawnHazard()) ? cfg.hazardInterval * rand(0.8, 1.22) : 0.25; }
          extraLifeTimer -= dt;
          if (extraLifeTimer <= 0) {
            if (climbCollectibles.some(c => c.kind === '1up')) extraLifeTimer = rand(120, 240);
            else if (spawnExtraLife()) extraLifeTimer = rand(120, 240);
            else extraLifeTimer = 0.5;
          }
          doorTimer -= dt;
          if (doorTimer <= 0) {
            if (climbDoors.length > 0) doorTimer = rand(18, 30);
            else doorTimer = spawnDoor() ? rand(18, 30) : 0.6;
          }
          if (magnetPending && !climbCollectibles.some(c => c.kind === 'magnet') && spawnMagnetPickup()) {
            magnetPending = false;
            lootTotal = 0;
          }
        }
        if (!bossActive && !gameOver && Math.floor(climbScroll / LEVEL_PX) >= nextBossLevel) {
          spawnBoss();
          nextBossLevel += 100;
        }
        if (!stateActive && invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
        for (let i = climbCollectibles.length - 1; i >= 0; i--) {
          const cc = climbCollectibles[i];
          cc.y += scrollSpeed * dt;
          if (magnetT > 0 && cc.kind !== 'magnet' && Math.abs(cc.y - (CLIMBER_Y - 12)) < 320) {
            cc.x += (climberX - cc.x) * Math.min(1, dt * 6);
            cc.lane = climberLane;
          }
          if (!gameOver && !stateActive && Math.abs(cc.x - climberX) < 38 && Math.abs(cc.y - (CLIMBER_Y - 12)) < 44) {
            if (cc.kind === 'magnet') {
              magnetT = 12;
              addPopup(cc.x, cc.y - 16, 'MAGNET!', '#f0abfc');
              playSynth(440, 880, 0.16, 'triangle', 0.055);
            } else if (cc.kind === 'coin') {
              addCoins(10);
              addPopup(cc.x, cc.y - 16, 'COIN +10', '#ffd166');
              playSynth(990, 1480, 0.1, 'triangle', 0.05);
            } else if (cc.kind === '1up') {
              if (lives < 5) {
                lives++;
                addPopup(cc.x, cc.y - 16, '+1 LIFE ♥', '#fda4af');
              } else {
                climbScore += 100;
                addPopup(cc.x, cc.y - 16, '+100 MAX', '#ffd166');
              }
              updateLivesUI();
              playSynth(660, 990, 0.18, 'triangle', 0.06);
            } else {
              climbScore += cc.pts * (scoreMulT > 0 ? 2 : 1);
              addPopup(cc.x, cc.y - 16, '+' + cc.pts, cc.color);
              playSynth(520 + cc.pts * 3, 780 + cc.pts * 4, 0.12, 'triangle', 0.055);
              if (bossActive && cc.kind !== '1up') {
                const dizzyMul = bossState === 'dizzy' ? 2 : 1;
                if (cc.kind === 'gift') fireBossShot(climberX, CLIMBER_Y - 60, dizzyMul, 'star', 3);
                else if (cc.kind === 'cookie') fireBossShot(climberX, CLIMBER_Y - 60, dizzyMul, 'star', 2);
                else fireBossShot(climberX, CLIMBER_Y - 60, (cc.kind === 'cocoa' ? 2 : 1) * dizzyMul, 'bolt', 1);
              }
              addCoins(3);
              registerLoot(cc.kind);
            }
            climbCollectibles.splice(i, 1);
            continue;
          }
          if (cc.y > CLIMB_H + 60 || cc.y < -160) climbCollectibles.splice(i, 1);
        }
        for (let i = climbDoors.length - 1; i >= 0; i--) {
          const dr = climbDoors[i];
          dr.y += scrollSpeed * dt;
          if (!stateActive && !gameOver && Math.abs(dr.x - climberX) < 42 && Math.abs(dr.y - (CLIMBER_Y - 12)) < 52) {
            if (triggerDoorWarp(dr)) { climbDoors.splice(i, 1); continue; }
          }
          if (dr.y > CLIMB_H + 110 || dr.y < -200) climbDoors.splice(i, 1);
        }
        for (let i = climbHazards.length - 1; i >= 0; i--) {
          const hz = climbHazards[i];
          if (hz.kind === 'shutter') {
            hz.y += scrollSpeed * dt;
            if (hz.y > 140 && hz.warnTimer > 0) hz.warnTimer -= dt;
            else if (hz.warnTimer <= 0) hz.open = Math.min(1, hz.open + dt * 4.2);
          } else {
            hz.y += (hz.vy + (scrollSpeed - climbSpeed)) * dt;
            if (hz.kind === 'ornament') hz.rot += dt * 3.8;
          }
          const hitActive = hz.kind !== 'shutter' || hz.open > 0.45;
          if (!gameOver && !stateActive && perkActive() && perkTier === 3 && hitActive && Math.abs(hz.x - climberX) < 32 && Math.abs(hz.y - (CLIMBER_Y - 12)) < 36) {
            climbHazards.splice(i, 1);
            climbScore += 15;
            addPopup(climberX, CLIMBER_Y - 70, 'ZIP! +15', '#a5f3fc');
            playSynth(700, 1100, 0.1, 'triangle', 0.045);
            continue;
          }
          if (!gameOver && !stateActive && invulnTimer <= 0 && invisT <= 0 && !perkActive() && hitActive && Math.abs(hz.x - climberX) < 30 && Math.abs(hz.y - (CLIMBER_Y - 12)) < 34) {
            if (mode === 'auto') {
              addPopup(climberX, CLIMBER_Y - 58, 'DODGE!', '#93c5fd');
              climbHazards.splice(i, 1);
              continue;
            }
            const why = hz.kind === 'ornament' ? 'Bonked by a falling glass ornament.' : (hz.kind === 'icicle' ? 'Clipped by a sliding icicle.' : 'Smacked by an opening window shutter.');
            climbHazards.splice(i, 1);
            if (shieldT > 0) {
              addPopup(climberX, CLIMBER_Y - 70, 'SHIELD!', '#67e8f9');
              playSynth(900, 500, 0.14, 'triangle', 0.055);
              if (bossActive) bossAttackHit = true;
              continue;
            }
            lives--;
            updateLivesUI();
            if (bossActive) bossAttackHit = true;
            if (lives <= 0) {
              triggerGameOver(why + ' Out of lives!');
            } else {
              invulnTimer = 1.6;
              // Mayan rewind, adapted: knock back 5 levels over 1.5 s
              if (climbScroll > 0) {
                rewindTimer = 1.5;
                rewindRemainingPx = Math.min(KNOCK_LEVELS * LEVEL_PX, climbScroll);
                rewindSpeedPx = (KNOCK_LEVELS * LEVEL_PX) / 1.5;
              }
              addPopup(climberX, CLIMBER_Y - 70, '♥ -1 (' + lives + ' left) ↓5 LVL', '#fda4af');
              playSynth(320, 110, 0.16, 'sawtooth', 0.05);
            }
            continue;
          }
          if (hz.y > CLIMB_H + 90 || hz.y < -180) climbHazards.splice(i, 1);
        }
        updateBoss(dt);
        for (let i = popups.length - 1; i >= 0; i--) {
          const pp = popups[i];
          pp.life += dt; pp.y -= 52 * dt;
          if (pp.life >= pp.maxLife) popups.splice(i, 1);
        }
        for (const f of climbSnow) { f.y += f.vy * dt; if (f.y > CLIMB_H + 10) { f.y = -10; f.x = rand(0, CLIMB_W); } }
      }

      updateStatsUI(false);
    }

    renderFrame();
    if (typeof Clip !== 'undefined' && Clip.frameRendered) Clip.frameRendered();
    requestAnimationFrame(tick);
  }

  function openSwitchModal() {
    const goingPortrait = gameMode === 'runner';
    if (switchTitle) switchTitle.textContent = goingPortrait ? 'Switch to Portrait Mode?' : 'Switch to Widescreen Mode?';
    if (switchDesc) switchDesc.textContent = goingPortrait
      ? 'Starts Ninja Santa Wall Climber (keeps your music playing).'
      : 'Returns to Rooftop Ninja Runner (keeps your music playing).';
    const recording = typeof Clip !== 'undefined' && Clip.isRecording && (Clip.isRecording() || Clip.isStarting());
    if (switchRecWarn) switchRecWarn.classList.toggle('show', !!recording);
    if (switchModal) switchModal.classList.add('visible');
  }
  function closeSwitchModal() { if (switchModal) switchModal.classList.remove('visible'); }
  function performModeSwap(target) {
    gameMode = target;
    applyCanvasResolution();
    refreshHint();
    resetWorld();
    renderFrame();
    showToast(gameMode === 'climber' ? 'Portrait Wall Climber active' : 'Widescreen Runner active');
  }
  function executeModeSwitch() {
    closeSwitchModal();
    const target = gameMode === 'runner' ? 'climber' : 'runner';
    const swap = () => { if (gameMode !== target) performModeSwap(target); };
    if (typeof Clip !== 'undefined' && Clip.stopForModeSwitch && (Clip.isRecording() || Clip.isStarting())) {
      Clip.stopForModeSwitch(swap);
    } else { swap(); }
  }

  // ---- Controls Wiring ----
  function setDifficulty(next) {
    if (!DIFFICULTIES[next]) return;
    difficulty = next;
    diffButtons.forEach(b => b.classList.toggle('active', b.dataset.diff === next));
    refreshHint();
    if (gameOver) resetWorld();
  }

  function setMode(next) {
    mode = next;
    btnMode.textContent = mode === 'auto' ? 'Auto-Run' : 'Play Mode';
    btnMode.classList.toggle('mode-auto', mode === 'auto');
    btnMode.classList.add('active');
    refreshHint();
    if (gameOver && mode === 'auto') resetWorld();
  }

  diffButtons.forEach(b => b.addEventListener('click', (e) => {
    e.stopPropagation();
    setDifficulty(b.dataset.diff);
  }));

  btnMode.addEventListener('click', (e) => {
    e.stopPropagation();
    setMode(mode === 'auto' ? 'play' : 'auto');
  });

  if (btnBoss) btnBoss.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleBoss();
  });

  btnPause.addEventListener('click', (e) => {
    e.stopPropagation();
    paused = !paused;
    btnPause.textContent = paused ? 'Resume' : 'Pause';
    btnPause.classList.toggle('active', paused);
    lastTs = 0;
  });

  btnSound.addEventListener('click', (e) => {
    e.stopPropagation();
    sfxEnabled = !sfxEnabled;
    Sound.setSfxOn(sfxEnabled);
    btnSound.textContent = sfxEnabled ? 'SFX On' : 'SFX Off';
    btnSound.classList.toggle('active', sfxEnabled);
  });

  btnBass.addEventListener('click', (e) => {
    e.stopPropagation();
    bassReactive = !bassReactive;
    btnBass.classList.toggle('on', bassReactive);
    btnBass.textContent = bassReactive ? 'Bass Glow' : 'Bass Off';
  });  if (btnSwitchView) btnSwitchView.addEventListener('click', (e) => { e.stopPropagation(); openSwitchModal(); });
  if (btnSwitchCancel) btnSwitchCancel.addEventListener('click', (e) => { e.stopPropagation(); closeSwitchModal(); });
  if (btnSwitchConfirm) btnSwitchConfirm.addEventListener('click', (e) => { e.stopPropagation(); executeModeSwitch(); });
  if (switchModal) switchModal.addEventListener('click', (e) => { if (e.target === switchModal) closeSwitchModal(); });

  btnRetry.addEventListener('click', (e) => { e.stopPropagation(); resetWorld(); });

  if (btnTrophy) btnTrophy.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = trophyPanel && !trophyPanel.hidden;
    if (trophyPanel) trophyPanel.hidden = open;
    btnTrophy.classList.toggle('active', !open);
    if (!open) renderScoreBoard();
  });
  if (trophyClose) trophyClose.addEventListener('click', () => {
    if (trophyPanel) trophyPanel.hidden = true;
    if (btnTrophy) btnTrophy.classList.remove('active');
  });
  let shopPausedGame = false;
  let playlistPausedGame = false;
  let pickerPausedGame = false;
  function syncPauseBtn() { btnPause.textContent = paused ? 'Resume' : 'Pause'; btnPause.classList.toggle('active', paused); }
  function pauseGameForOverlay(kind) {
    if (paused) return;
    if (kind === 'shop') shopPausedGame = true;
    else if (kind === 'playlist') playlistPausedGame = true;
    else pickerPausedGame = true;
    paused = true; syncPauseBtn(); lastTs = 0;
  }
  function resumeGameFromOverlay(kind) {
    const wasOurs = kind === 'shop' ? shopPausedGame : kind === 'playlist' ? playlistPausedGame : pickerPausedGame;
    if (kind === 'shop') shopPausedGame = false;
    else if (kind === 'playlist') playlistPausedGame = false;
    else pickerPausedGame = false;
    if (!wasOurs || gameOver || shopPausedGame || playlistPausedGame || pickerPausedGame) return;
    if (paused) { paused = false; syncPauseBtn(); lastTs = 0; }
  }
  function openShop() {
    renderShop();
    if (shopModal) shopModal.classList.add('visible');
    pauseGameForOverlay('shop');
  }
  function closeShop() {
    if (shopModal) shopModal.classList.remove('visible');
    resumeGameFromOverlay('shop');
  }
  if (btnShop) btnShop.addEventListener('click', (e) => { e.stopPropagation(); openShop(); });
  if (shopClose) shopClose.addEventListener('click', () => closeShop());
  if (shopModal) shopModal.addEventListener('click', (e) => { if (e.target === shopModal) closeShop(); });
  const plPanelEl = document.getElementById('playlist-panel');
  if (plPanelEl && typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      if (plPanelEl.classList.contains('open')) pauseGameForOverlay('playlist');
      else resumeGameFromOverlay('playlist');
    }).observe(plPanelEl, { attributes: true, attributeFilter: ['class'] });
  }
  if (audioInputEl) {
    const pickerDone = () => resumeGameFromOverlay('picker');
    audioInputEl.addEventListener('change', pickerDone);
    audioInputEl.addEventListener('cancel', pickerDone);
  }
  function setHowtoTab(climber) {
    if (howtoRunner) howtoRunner.hidden = !!climber;
    if (howtoClimber) howtoClimber.hidden = !climber;
    if (howtoTabRunner) howtoTabRunner.classList.toggle('active', !climber);
    if (howtoTabClimber) howtoTabClimber.classList.toggle('active', !!climber);
  }
  function openHowto(tab) {
    setHowtoTab(tab === 'climber' || tab === 'runner' ? tab === 'climber' : gameMode === 'climber');
    if (howtoModal) howtoModal.classList.add('visible');
  }
  function closeHowto() { if (howtoModal) howtoModal.classList.remove('visible'); }
  if (btnHowto) btnHowto.addEventListener('click', (e) => { e.stopPropagation(); openHowto(); });
  if (howtoClose) howtoClose.addEventListener('click', () => closeHowto());
  if (howtoModal) howtoModal.addEventListener('click', (e) => { if (e.target === howtoModal) closeHowto(); });
  if (howtoTabRunner) howtoTabRunner.addEventListener('click', () => setHowtoTab(false));
  if (howtoTabClimber) howtoTabClimber.addEventListener('click', () => setHowtoTab(true));
  const MUSIC_PROMPT_KEY = 'rooftop_cadence_music_prompt_v1';
  function musicPromptSeen() { try { return sessionStorage.getItem(MUSIC_PROMPT_KEY) === '1'; } catch (e) { return false; } }
  function closeMusicModal(mark) { if (mark) { try { sessionStorage.setItem(MUSIC_PROMPT_KEY, '1'); } catch (e) {} } if (musicModal) musicModal.classList.remove('visible'); }
  function maybeShowMusicModal() { if (!musicPromptSeen() && musicModal) musicModal.classList.add('visible'); }
  if (btnMusicLoad) btnMusicLoad.addEventListener('click', (e) => { e.stopPropagation(); closeMusicModal(true); pauseGameForOverlay('picker'); if (audioInputEl) audioInputEl.click(); });
  if (btnMusicPlaylist) btnMusicPlaylist.addEventListener('click', (e) => { e.stopPropagation(); closeMusicModal(true); const bp = document.getElementById('btn-playlist'); if (bp) bp.click(); });
  if (btnMusicSkip) btnMusicSkip.addEventListener('click', (e) => { e.stopPropagation(); closeMusicModal(true); });
  if (musicModal) musicModal.addEventListener('click', (e) => { if (e.target === musicModal) closeMusicModal(true); });
  maybeShowMusicModal();
  function dismissInitials(save) {
    if (save) commitInitials();
    if (goInitialsWrap) goInitialsWrap.hidden = true;
    pendingScore = null;
  }
  if (btnInitialsSave) btnInitialsSave.addEventListener('click', () => dismissInitials(true));
  if (btnInitialsSkip) btnInitialsSkip.addEventListener('click', () => dismissInitials(false));
  if (goInitials) {
    goInitials.addEventListener('input', () => { goInitials.value = goInitials.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); });
    goInitials.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.code === 'Enter') dismissInitials(true);
    });
  }
  btnSwitchAuto.addEventListener('click', (e) => { e.stopPropagation(); setMode('auto'); resetWorld(); });

  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.controls-pill') || e.target.closest('.playlist-panel') || e.target.closest('.overlay-card') || e.target.closest('.trophy-panel')) return;
    Sound.init(); Sound.resume();
    if (gameMode === 'climber') {
      pointerStartX = e.clientX;
      pointerSwiped = false;
      /* Keep receiving move/up even if the finger slides off the stage */
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    triggerJumpInput();
  });

  /* Continuous swipe: every ~36px of horizontal drag steps one lane and
     re-anchors, so one long swipe can cross multiple lanes. */
  stage.addEventListener('pointermove', (e) => {
    if (gameMode !== 'climber' || pointerStartX === null) return;
    const dx = e.clientX - pointerStartX;
    if (Math.abs(dx) >= 36) {
      stepLane(dx > 0 ? 1 : -1);
      pointerSwiped = true;
      pointerStartX = e.clientX;
    }
  });

  stage.addEventListener('pointerup', (e) => {
    if (gameMode !== 'climber' || pointerStartX === null) return;
    const dx = e.clientX - pointerStartX;
    pointerStartX = null;
    if (pointerSwiped) {
      pointerSwiped = false;
      /* finish a fast flick whose tail never fired a move event */
      if (Math.abs(dx) > 28) stepLane(dx > 0 ? 1 : -1);
      return;
    }
    if (Math.abs(dx) > 28) {
      stepLane(dx > 0 ? 1 : -1);
    } else {
      const rect = stage.getBoundingClientRect();
      stepLane(e.clientX < rect.left + rect.width / 2 ? -1 : 1);
    }
  });

  stage.addEventListener('pointercancel', () => {
    pointerStartX = null;
    pointerSwiped = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if ((howtoModal && howtoModal.classList.contains('visible')) || (musicModal && musicModal.classList.contains('visible')) || (shopModal && shopModal.classList.contains('visible'))) return;
    if (gameMode === 'climber' && (e.code === 'ArrowLeft' || e.code === 'KeyA')) {
      e.preventDefault();
      stepLane(-1);
    } else if (gameMode === 'climber' && (e.code === 'ArrowRight' || e.code === 'KeyD')) {
      e.preventDefault();
      stepLane(1);
    } else if (gameMode === 'runner' && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
      e.preventDefault();
      triggerJumpInput();
    } else if (e.code === 'KeyP') {
      paused = !paused;
      btnPause.textContent = paused ? 'Resume' : 'Pause';
      btnPause.classList.toggle('active', paused);
      lastTs = 0;
    } else if (e.code === 'Digit1') {
      setDifficulty('casual');
    } else if (e.code === 'Digit2') {
      setDifficulty('normal');
    } else if (e.code === 'Digit3') {
      setDifficulty('hardcore');
    } else if (e.code === 'KeyR') {
      if (typeof Clip !== 'undefined') Clip.toggle();
    } else if (e.code === 'KeyH' || e.code === 'KeyC') {
      stage.classList.toggle('clean-mode');
    }
  });

  function init() {
    applyCanvasResolution();
    buildScenery();
    buildClimberScenery();
    seedScores();
    updateCoinsUI();
    refreshHint();
    resetWorld();
    requestAnimationFrame(tick);
  }

  return {
    init: init,
    resetWorld: resetWorld,
    renderFrameOnce: function () { renderFrame(); },
    setExportRes: function (res) {
      exportRes = res === '1080p' ? '1080p' : '720p';
      applyCanvasResolution();
    },
    getExportRes: function () { return exportRes; },
    setDifficulty: setDifficulty,
    setMode: setMode,
    jump: triggerJumpInput,
    stepLane: stepLane,
    spawnExtraLife: function (lane, y) { return spawnExtraLife(lane === undefined ? null : lane, y === undefined ? -60 : y, true); },
    spawnHazardAt: spawnHazardAt,
    spawnDoorAt: spawnDoorAt,
    spawnBoss: spawnBoss,
    spawnLootAt: spawnLootAt,
    spawnWarpChimney: function () {
      if (bossActive) return false;
      for (const r of rooftops) {
        if (r.x + r.width < hero.x + 120) continue;
        const chim = r.obstacles.find(o => o.type === 'chimney' && !o.isWarpChimney);
        if (chim) { chim.isWarpChimney = true; return true; }
      }
      return false;
    },
    spawnWingPickup: function () {
      const px = hero.x + 430;
      const r = rooftops.find(r => px >= r.x - 10 && px <= r.x + r.width + 10) || rooftops[rooftops.length - 1];
      if (!r) return false;
      const wx = Math.min(Math.max(px, r.x + 36), r.x + r.width - 24);
      wingPickups.push({ x: wx, y: r.y - 92, bob: rand(0, 6.28) });
      return true;
    },
    spawnCoin: function () {
      if (gameMode === 'climber') {
        climbCollectibles.push({ lane: climberLane, x: LANES[climberLane], y: CLIMBER_Y - 340, kind: 'coin', pts: 10, color: '#ffd166', bob: rand(0, 6.28) });
        return true;
      }
      const px = hero.x + 430;
      const r = rooftops.find(r => px >= r.x - 10 && px <= r.x + r.width + 10) || rooftops[rooftops.length - 1];
      if (!r) return false;
      const wx = Math.min(Math.max(px, r.x + 36), r.x + r.width - 24);
      runnerCoins.push({ x: wx, y: r.y - 92, bob: rand(0, 6.28) });
      return true;
    },
    setCoins: function (n) { coins = Math.max(0, Math.floor(Number(n) || 0)); saveCoins(); updateCoinsUI(); },
    setExtraLifeTimer: function (sec) { extraLifeTimer = Math.max(0, Number(sec) || 0); },
    getGameMode: function () { return gameMode; },
    switchMode: executeModeSwitch,
    openSwitchModal: openSwitchModal,
    openHowTo: openHowto, closeHowTo: closeHowto,
    showMusicPrompt: maybeShowMusicModal, resetMusicPrompt: function () { try { sessionStorage.removeItem(MUSIC_PROMPT_KEY); } catch (e) {} },
    openShop: openShop, closeShop: closeShop,
    getCanvasSize: function () { return { w: canvas.width, h: canvas.height }; },
    debug: function () {
      return {
        x: hero.x, y: hero.y, vy: hero.vy, grounded: hero.grounded, jumpsLeft: hero.jumpsLeft,
        mode: mode, difficulty: difficulty, paused: paused, gameOver: gameOver,
        distance: Math.floor(distance), roofs: roofsCleared, scroll: Math.round(worldScroll),
        speed: Math.round(currentSpeed), rooftopCount: rooftops.length,
        bass: +bassLevel.toFixed(3), bassFast: +bassFastLevel.toFixed(3), beatPulse: +beatPulse.toFixed(3),
        canvasW: canvas.width, canvasH: canvas.height, exportRes: exportRes,
        gameMode: gameMode, climbScore: climbScore, climbHeight: Math.floor(climbHeight),
        climberLane: climberLane, climberX: Math.round(climberX),
        collectibles: climbCollectibles.length, hazards: climbHazards.length,
        lives: lives, extraLifeTimer: Math.round(extraLifeTimer), invuln: +invulnTimer.toFixed(2),
        hasExtraLife: climbCollectibles.some(c => c.kind === '1up'),
        level: Math.floor(climbScroll / LEVEL_PX), climbScrollPx: Math.round(climbScroll),
        doors: climbDoors.length, warp: +warpTimer.toFixed(2), rewind: +rewindTimer.toFixed(2),
        boss: bossActive, bossHP: bossHP, bossMaxHP: bossMaxHP, bossState: bossState, bossWave: bossWave, bossShots: bossShots.length,
        shield: Math.ceil(shieldT), shurikenMode: Math.ceil(shurikenModeT), invis: Math.ceil(invisT), magnet: Math.ceil(magnetT),
        combo: comboKind ? comboKind + 'x' + comboCount : null, lootTotal: lootTotal,
        magnetOnScreen: climbCollectibles.some(c => c.kind === 'magnet') || runnerPickups.some(p => p.kind === 'magnet'),
        runnerWarp: +runnerWarpT.toFixed(2), runnerInvuln: +runnerInvulnT.toFixed(2),
        warpChimneys: rooftops.reduce((n, r) => n + r.obstacles.filter(o => o.isWarpChimney).length, 0),
        warpPerRoofMax: rooftops.reduce((m, r) => Math.max(m, r.obstacles.filter(o => o.isWarpChimney).length), 0),
        chimneyDups: rooftops.reduce((n, r) => { const cs = r.obstacles.filter(o => o.type === 'chimney').sort((a, b) => a.x - b.x); for (let i = 1; i < cs.length; i++) if (cs[i].x - cs[i - 1].x < 36) n++; return n; }, 0),
        nextBossDist: Math.round(nextBossDist),
        wings: wings, floatT: +floatT.toFixed(2), hover: +hoverT.toFixed(2), noFall: +runnerNoFallT.toFixed(2), sparkle: +sparkleT.toFixed(2), wingPickups: wingPickups.length,
        obstaclesOnScreen: rooftops.reduce((n, r) => (r.x < worldScroll + W && r.x + r.width > worldScroll) ? n + r.obstacles.length : n, 0),
        scoresRunner: scoreBoard.runner.length, scoresClimber: scoreBoard.climber.length, freshScore: freshScoreId,
        topRunner: scoreBoard.runner[0] ? scoreBoard.runner[0].score : 0, topClimber: scoreBoard.climber[0] ? scoreBoard.climber[0].score : 0,
        coins: coins, perkTier: perkTier, perk: Math.ceil(perkT), runnerCoinsOn: runnerCoins.length, coinLoaded: !!(coinImg && coinImg.complete && coinImg.naturalWidth > 0),
        pickupGapRunner: (() => { const all = [...runnerCoins, ...wingPickups, ...runnerPickups].map(p => p.x).sort((a, b) => a - b); let m = -1; for (let i = 1; i < all.length; i++) { const g = all[i] - all[i - 1]; if (m < 0 || g < m) m = g; } return m < 0 ? -1 : Math.round(m); })(),
        pickupGapClimber: (() => { let m = -1; for (let i = 0; i < climbCollectibles.length; i++) for (let j = i + 1; j < climbCollectibles.length; j++) { const a = climbCollectibles[i], b = climbCollectibles[j]; if (a.lane !== b.lane) continue; const g = Math.abs(a.y - b.y); if (m < 0 || g < m) m = g; } return m < 0 ? -1 : Math.round(m); })(),
        howtoOpen: !!(howtoModal && howtoModal.classList.contains('visible')),
        musicOpen: !!(musicModal && musicModal.classList.contains('visible')), musicSeen: musicPromptSeen()
      };
    }
  };
})();
