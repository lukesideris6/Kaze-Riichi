// -------------------------------------------------------------------------
// 1. TILE METADATA & EXACT 9x5 PHOTOGRAPHIC SHEET COORDINATES
// -------------------------------------------------------------------------
const PHOTO_COLS = 9;
const PHOTO_ROWS = 5;

const TILE_META = [
  // Manzu 0..8 (Row 2 in uploaded sheet)
  { id: 0, code: '1m', suit: 'm', num: 1, kanji: '一萬', term: true },
  { id: 1, code: '2m', suit: 'm', num: 2, kanji: '二萬', term: false },
  { id: 2, code: '3m', suit: 'm', num: 3, kanji: '三萬', term: false },
  { id: 3, code: '4m', suit: 'm', num: 4, kanji: '四萬', term: false },
  { id: 4, code: '5m', suit: 'm', num: 5, kanji: '伍萬', term: false },
  { id: 5, code: '6m', suit: 'm', num: 6, kanji: '六萬', term: false },
  { id: 6, code: '7m', suit: 'm', num: 7, kanji: '七萬', term: false },
  { id: 7, code: '8m', suit: 'm', num: 8, kanji: '八萬', term: false },
  { id: 8, code: '9m', suit: 'm', num: 9, kanji: '九萬', term: true },
  // Pinzu 9..17 (Row 0 in uploaded sheet)
  { id: 9,  code: '1p', suit: 'p', num: 1, kanji: '一筒', term: true },
  { id: 10, code: '2p', suit: 'p', num: 2, kanji: '二筒', term: false },
  { id: 11, code: '3p', suit: 'p', num: 3, kanji: '三筒', term: false },
  { id: 12, code: '4p', suit: 'p', num: 4, kanji: '四筒', term: false },
  { id: 13, code: '5p', suit: 'p', num: 5, kanji: '五筒', term: false },
  { id: 14, code: '6p', suit: 'p', num: 6, kanji: '六筒', term: false },
  { id: 15, code: '7p', suit: 'p', num: 7, kanji: '七筒', term: false },
  { id: 16, code: '8p', suit: 'p', num: 8, kanji: '八筒', term: false },
  { id: 17, code: '9p', suit: 'p', num: 9, kanji: '九筒', term: true },
  // Souzu 18..26 (Row 1 in uploaded sheet)
  { id: 18, code: '1s', suit: 's', num: 1, kanji: '一索', term: true },
  { id: 19, code: '2s', suit: 's', num: 2, kanji: '二索', term: false },
  { id: 20, code: '3s', suit: 's', num: 3, kanji: '三索', term: false },
  { id: 21, code: '4s', suit: 's', num: 4, kanji: '四索', term: false },
  { id: 22, code: '5s', suit: 's', num: 5, kanji: '五索', term: false },
  { id: 23, code: '6s', suit: 's', num: 6, kanji: '六索', term: false },
  { id: 24, code: '7s', suit: 's', num: 7, kanji: '七索', term: false },
  { id: 25, code: '8s', suit: 's', num: 8, kanji: '八索', term: false },
  { id: 26, code: '9s', suit: 's', num: 9, kanji: '九索', term: true },
  // Honors 27..33 (Row 3, cols 0..6 in uploaded sheet)
  { id: 27, code: '1z', suit: 'z', num: 1, kanji: '東', term: true },
  { id: 28, code: '2z', suit: 'z', num: 2, kanji: '南', term: true },
  { id: 29, code: '3z', suit: 'z', num: 3, kanji: '西', term: true },
  { id: 30, code: '4z', suit: 'z', num: 4, kanji: '北', term: true },
  { id: 31, code: '5z', suit: 'z', num: 5, kanji: '白', term: true },
  { id: 32, code: '6z', suit: 'z', num: 6, kanji: '發', term: true },
  { id: 33, code: '7z', suit: 'z', num: 7, kanji: '中', term: true }
];

function getPhotoAtlasCoords(t34, isAka = false) {
  let col = 0, row = 0;
  if (isAka) {
    row = 4;
    if (t34 === 13) col = 4;      // Red 5p
    else if (t34 === 22) col = 5; // Red 5s
    else if (t34 === 4) col = 6;  // Red 5m
  } else if (t34 >= 9 && t34 <= 17) {
    row = 0; col = t34 - 9;
  } else if (t34 >= 18 && t34 <= 26) {
    row = 1; col = t34 - 18;
  } else if (t34 >= 0 && t34 <= 8) {
    row = 2; col = t34;
  } else if (t34 >= 27 && t34 <= 33) {
    row = 3; col = t34 - 27;
  }
  const insetU = 0.04;
  const insetV = 0.04;
  const uOff = (col + insetU) / PHOTO_COLS;
  const vOff = (row + insetV) / PHOTO_ROWS;
  return { col, row, uOff, vOff };
}

function renderPhotoTile2D(tile, size = 'md', extraClasses = '', onClickJs = '') {
  const { col, row } = getPhotoAtlasCoords(tile.t34, tile.isAka);
  const posX = (col / (PHOTO_COLS - 1)) * 100;
  const posY = (row / (PHOTO_ROWS - 1)) * 100;
  const dims = size === 'sm'
    ? 'w-7 h-10 rounded-md border-b-2'
    : size === 'lg'
    ? 'w-11 h-15 rounded-lg border-b-4'
    : 'w-9 h-13 rounded-lg border-b-3';

  return `
    <div
      ${onClickJs ? `onclick="${onClickJs}"` : ''}
      class="mahjong-tile-2d inline-block shadow-md border border-black/25 border-b-amber-600 bg-white ${dims} ${onClickJs ? 'cursor-pointer' : ''} ${extraClasses}"
      style="background-image: url('${window.TILE_ATLAS_DATA_URI}'); background-size: 900% 500%; background-position: ${posX.toFixed(2)}% ${posY.toFixed(2)}%;"
      title="${tile.code} (${tile.kanji})${tile.isAka ? ' • Red 5 Aka-Dora' : ''}"
    ></div>
  `;
}

const ROUND_KANJI_LIST = ['東一局', '東二局', '東三局', '東四局', '南一局', '南二局', '南三局', '南四局'];

// -------------------------------------------------------------------------
// 3. TWEEN ENGINE & REDRAW SYSTEM
// -------------------------------------------------------------------------
let needsRender = true;
function requestTableRedraw() {
  needsRender = true;
}

const tweenGroup = {
  list: [],
  add(tw) {
    tw.startTime = performance.now();
    tw.impactFired = false;
    this.list.push(tw);
    requestTableRedraw();
  },
  hasActiveTweens() {
    return this.list.length > 0;
  },
  update(now) {
    if (this.list.length === 0) return false;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const tw = this.list[i];
      const raw = Math.min(1, (now - tw.startTime) / tw.duration);
      const spring = raw === 1 ? 1 : 1 - Math.exp(-6.2 * raw) * Math.cos(9.0 * raw);
      if (!tw.impactFired && raw >= (tw.impactRatio || 0.72)) {
        tw.impactFired = true;
        if (tw.onImpact) tw.onImpact();
      }
      if (tw.onUpdate) tw.onUpdate(spring, raw);
      if (raw >= 1) {
        if (tw.onComplete) tw.onComplete();
        this.list.splice(i, 1);
      }
    }
    return true;
  }
};

// -------------------------------------------------------------------------
// 8. GAMEPLAY STATE, PERSONAS & COMPLETE PHYSICAL WALLS & DISCARDS
// -------------------------------------------------------------------------
const PLAYER_NAMES = ['YOU', 'Takahashi', 'Mutou', 'Jounouchi'];
const BOT_TURN_GAP_MS = 320;
const BOT_POST_DRAW_DELAY_MS = 460;
const BOT_POST_CALL_DELAY_MS = 460;
const JANKI_SNAP_DELAY_MS = 1200; // Signature crisp ~1.2s Janki-ryū snap-discard cadence

const BOT_PERSONAS = {
  1: {
    name: 'Takahashi',
    color: 'sky',
    windBg: 'bg-sky-900',
    scoreCls: 'text-sky-400',
    title: 'Takahashi // Mercer St. League',
    tag: 'Tempo & Efficiency',
    baseDesc: 'Mercer St. League • Calls fast Kuitan & Yakuhai to control deal tempo; folds by Suji & Kabe when outpaced.',
    openingLine: '"Opening clean — looking for fast tempo and live tile efficiency."',
    kuitanOpen: true, minOpenDora: 0, maxOpenShanten: 2, keishikiTenpai: true,
    doraKeepWeight: 18, tanyaoWeight: 10, flushWeight: 6, yakuhaiPairWeight: 16,
    safeBufferCount: 0, shiboriWeight: 0,
    pushBase: 0.0, safetyBase: 1.0, riichiMinLiveOuts: 5, damaWhenLeadHan: 2, alwaysRiichiClosed: false
  },
  2: {
    name: 'Mutou',
    color: 'rose',
    windBg: 'bg-rose-900',
    scoreCls: 'text-rose-300',
    title: 'Mutou // 雀鬼流 (Janki-ryū)',
    tag: '👹 雀鬼流 Menzen',
    baseDesc: 'Janki-ryū Dojo • Obeys Turn-1 Dora taboo, rejects cheap open rushing, builds straight closed shapes & snaps 1.2s Soku-Riichi.',
    openingLine: '"真っ直ぐ打つ — straight hand, clean rhythm, no Turn-1 Dora cuts."',
    jankiRyu: true, postDrawDelayMs: JANKI_SNAP_DELAY_MS,
    kuitanOpen: false, minOpenDora: 2, maxOpenShanten: 1, keishikiTenpai: false,
    doraKeepWeight: 38, tanyaoWeight: 4, flushWeight: 18, yakuhaiPairWeight: 14,
    safeBufferCount: 0, shiboriWeight: 0,
    pushBase: 0.38, safetyBase: 0.58, riichiMinLiveOuts: 1, damaWhenLeadHan: 5, alwaysRiichiClosed: true
  },
  3: {
    name: 'Jounouchi',
    color: 'emerald',
    windBg: 'bg-emerald-800',
    scoreCls: 'text-emerald-400',
    title: 'Jounouchi // Doyers St. Club',
    tag: 'Shibori & Betaori',
    baseDesc: 'Doyers St. Club • Hoards safe honors early, sets silent Damaten traps, and locks into full Betaori vs. threats.',
    openingLine: '"Quiet table so far. Watching the rivers before committing."',
    kuitanOpen: false, minOpenDora: 1, maxOpenShanten: 1, keishikiTenpai: true,
    doraKeepWeight: 20, tanyaoWeight: 4, flushWeight: 9, yakuhaiPairWeight: 18,
    safeBufferCount: 2, shiboriWeight: 10,
    pushBase: -0.32, safetyBase: 1.55, riichiMinLiveOuts: 6, damaWhenLeadHan: 2, alwaysRiichiClosed: false
  }
};

const state = {
  fovDeg: 24,
  pitchDeg: 43,
  yawDeg: 0,
  dragYawDeg: 0,
  dragPitchDeg: 0,
  currentPreset: '24',
  isOrtho: false,
  showSensei: true,
  showHandShapes: (typeof localStorage !== 'undefined' ? localStorage.getItem('kaze_show_shapes') !== 'false' : true),
  tableStyle: 'classic',
  bgStyle: 'vapor', // 'classic' | 'rex3'
  feltColor: [0.065, 0.40, 0.23],
  spineColor: [0.98, 0.73, 0.24],
  dealerSeat: undefined, // Initialized via dice roll
  roundWind: '東',
  subRound: 1, // 1=東一局, 2=東二局, 3=東三局, 4=東四局
  roundIdx: 0,
  honbaCount: 0,
  wallRemainingCount: 69,
  hoveredHandIdx: -1,
  hoverLiftProgress: new Array(14).fill(0),
  discardAnim: null,
  diceAnim: null,
  wall: [],
  doraIndicator: null,
  kanDoraIndicators: [],
  kanCount: 0,
  rinshanTilesDrawn: 0,
  rinshanStackIndices: [],
  doraStackIndices: [],
  isRinshanDraw: false,
  scores: [25000, 25000, 25000, 25000],
  riichiSticks: 0,
  riichiDeclared: [false, false, false, false],
  ippatsuEligible: [false, false, false, false],
  doubleRiichi: [false, false, false, false],
  riichiPending: false,
  hands: [[], [], [], []],
  melds: [[], [], [], []],
  discards: [[], [], [], []],
  currentTurn: 0,
  pendingAction: null,
  roundOver: false,
  botObservedPosture: [null, 'neutral', 'neutral', 'neutral'],
  postRiichiSafe: [null, null, null, null],
  allDiscardedHistory: [[], [], [], []],
  tempFuriten: [false, false, false, false],
  tempFuritenTile: [null, null, null, null],
  riichiFuriten: [false, false, false, false],
  riichiFuritenTile: [null, null, null, null]
};

// -------------------------------------------------------------------------
// PHYSICAL TABLE WALL CONSTANTS & DATA STRUCTURES (GLOBAL SCOPE)
// -------------------------------------------------------------------------
const clockwiseLoop = [];
for (let st = 16; st >= 0; st--) clockwiseLoop.push(0 + st);  // Seat 0 (Bottom): Right(+X, st=16) -> Left(-X, st=0), loop 0..16
for (let st = 16; st >= 0; st--) clockwiseLoop.push(51 + st); // Seat 3 (Left):   Right(+Z, st=16) -> Left(-Z, st=0), loop 17..33
for (let st = 0; st <= 16; st++) clockwiseLoop.push(34 + st); // Seat 2 (Top):    Right(-X, st=0)  -> Left(+X, st=16), loop 34..50
for (let st = 0; st <= 16; st++) clockwiseLoop.push(17 + st); // Seat 1 (Right):  Right(-Z, st=0)  -> Left(+Z, st=16), loop 51..67

const wallLoopStarts = { 0: 0, 3: 17, 2: 34, 1: 51 };
let tableStacks = [];
let drawQueue = [];
let breakInfo = { brokenWall: 2, diceRoll: 7, d1: 3, d2: 4, breakStack: 43, breakIdxInLoop: 7 };
