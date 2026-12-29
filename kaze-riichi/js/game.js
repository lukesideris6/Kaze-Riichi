// -------------------------------------------------------------------------
// 12. GAMEPLAY FLOW: DEALING, BOT TURNS & CALLS
// -------------------------------------------------------------------------
function parseShorthand(str) {
  const out = [];
  let buf = [];
  let uid = 5000;
  for (const ch of str) {
    if (ch >= '0' && ch <= '9') buf.push(Number(ch));
    else if (['m', 'p', 's', 'z'].includes(ch)) {
      const base = ch === 'm' ? 0 : ch === 'p' ? 9 : ch === 's' ? 18 : 27;
      for (const n of buf) {
        const isAka = n === 0;
        const num = isAka ? 5 : n;
        const t34 = base + (num - 1);
        out.push({ uid: uid++, t34, isAka, ...TILE_META[t34] });
      }
      buf = [];
    }
  }
  return out.sort((a, b) => a.t34 - b.t34);
}

function buildWall() {
  const w = [];
  let uid = 1;
  for (let t34 = 0; t34 < 34; t34++) {
    for (let c = 0; c < 4; c++) {
      // 3 Red Fives (1x 5m, 1x 5p, 1x 5s) when enabled, or 0 when disabled
      const isAka = state.akaDoraEnabled && c === 0 && (t34 === 4 || t34 === 13 || t34 === 22);
      w.push({ uid: uid++, t34, isAka, ...TILE_META[t34] });
    }
  }
  for (let i = w.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [w[i], w[j]] = [w[j], w[i]];
  }
  return w;
}

// Physical Table Wall Data Structure: Official M-League 17 Stacks of 2 Per Side (68 Stacks = 136 Tiles)
function initializePhysicalWallSystem(shuffledTiles, dealerSeat = 0) {
  // 68 stacks of 2 tiles = 136 tiles total (17 stacks per wall)
  tableStacks = [];
  for (let s = 0; s < 68; s++) {
    tableStacks.push({
      sIdx: s,
      wallIdx: Math.floor(s / 17),
      st: s % 17,
      topTile: shuffledTiles[s * 2],
      bottomTile: shuffledTiles[s * 2 + 1],
      topDrawn: false,
      bottomDrawn: false,
      isKingWall: false,
      isDoraIndicator: false,
      isRinshan: false,
      isFaceDownDora: false
    });
  }

  // Roll 2 six-sided dice: sum 2..12
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const dice = d1 + d2;

  // 68 stacks in continuous clockwise circular loop around the table:
  // Loop order:
  // 1. North Wall (Wall 2, East to West): st = 16 down to 0 (sIdx = 34 + st)
  // 2. West Wall  (Wall 3, North to South): st = 0 up to 16 (sIdx = 51 + st)
  // 3. South Wall (Wall 0, West to East): st = 0 up to 16 (sIdx = 0 + st)
  // 4. East Wall  (Wall 1, South to North): st = 16 down to 0 (sIdx = 17 + st)


  // Official Japanese Riichi Dealer Break Logic:
  // Count counter-clockwise starting from the dealer by dice sum:
  // 1 = Dealer, 2 = Shimocha, 3 = Toimen, 4 = Kamicha, 5 = Dealer, etc.
  const brokenWall = (dealerSeat + (dice - 1)) % 4;
  const wallStart = wallLoopStarts[brokenWall];

  // On brokenWall, count dice stacks from the player's right:
  // In the clockwise loop, that is exactly (wallStart + dice) % 68!
  const breakIdxInLoop = (wallStart + dice) % 68;
  const breakStack = clockwiseLoop[breakIdxInLoop];

  breakInfo = { brokenWall, diceRoll: dice, d1, d2, breakStack, breakIdxInLoop };

  // King's Wall (王牌): 7 stacks (14 tiles) immediately to the RIGHT of the break (counter-clockwise):
  // The 7 stacks immediately preceding the break in the circular loop:
  const kingLoopIndices = [];
  for (let k = 1; k <= 7; k++) {
    kingLoopIndices.push((breakIdxInLoop - k + 68) % 68);
  }
  const kingStackIndices = kingLoopIndices.map(idx => clockwiseLoop[idx]);

  for (let i = 0; i < kingStackIndices.length; i++) {
    const sIdx = kingStackIndices[i];
    const st = tableStacks[sIdx];
    st.isKingWall = true;
    if (i === 0 || i === 1) {
      st.isRinshan = true; // Stacks closest to the break: Rinshan Kan replacement tiles
    } else if (i === 2) {
      st.isDoraIndicator = true; // 3rd stack from break: Flipped face-up Dora Indicator
    } else {
      st.isFaceDownDora = true; // Stacks 4..7: Face-down Doras & Ura-Doras
    }
  }

  state.rinshanStackIndices = [kingStackIndices[0], kingStackIndices[1]];
  state.doraStackIndices = [kingStackIndices[2], kingStackIndices[3], kingStackIndices[4], kingStackIndices[5], kingStackIndices[6]];
  state.doraIndicator = tableStacks[kingStackIndices[2]].topTile;
  state.kanDoraIndicators = [state.doraIndicator];
  state.kanCount = 0;
  state.rinshanTilesDrawn = 0;
  state.isRinshanDraw = false;

  // Live Wall Draw Queue (61 stacks = 122 tiles):
  // Progresses CLOCKWISE around the table starting immediately at the break:
  drawQueue = [];
  for (let i = 0; i < 61; i++) {
    const loopIdx = (breakIdxInLoop + i) % 68;
    const sIdx = clockwiseLoop[loopIdx];
    drawQueue.push({ stackIdx: sIdx, slot: 'top', tile: tableStacks[sIdx].topTile });
    drawQueue.push({ stackIdx: sIdx, slot: 'bottom', tile: tableStacks[sIdx].bottomTile });
  }

  state.wallRemainingCount = drawQueue.length;

  const breakEl = document.getElementById('deck-break-tag');
  if (breakEl) {
    const windLabels = ['East (東)', 'South (南)', 'West (西)', 'North (北)'];
    const seatPlayers = PLAYER_NAMES;
    const relWindIdx = (brokenWall - dealerSeat + 4) % 4;
    breakEl.textContent = `[🎲 ${d1}+${d2}=${dice}] ${windLabels[relWindIdx]} Wall - ${seatPlayers[brokenWall]} • Dora: ${TILE_META[state.doraIndicator.t34].code}`;
  }
}

function popFromLiveWall() {
  if (drawQueue.length === 0) return null;
  const item = drawQueue.shift();
  state.lastDrawnWallSource = { stackIdx: item.stackIdx, isTop: item.slot === 'top' };
  if (item.slot === 'top') {
    tableStacks[item.stackIdx].topDrawn = true;
  } else {
    tableStacks[item.stackIdx].bottomDrawn = true;
  }
  state.wallRemainingCount = drawQueue.length;
  return item.tile;
}

    // -------------------------------------------------------------------------
// FULL KAN SYSTEM: ANKAN, SHOUMINKAN (KAKAN), DAIMINKAN & RINSHAN DRAW
// -------------------------------------------------------------------------
function popRinshanTile() {
  if (state.rinshanTilesDrawn >= 4) return null;
  const stackIdxInRinshan = Math.floor(state.rinshanTilesDrawn / 2);
  const isBottom = (state.rinshanTilesDrawn % 2) === 1;
  const sIdx = state.rinshanStackIndices[stackIdxInRinshan];
  if (sIdx === undefined) return null;

  state.lastDrawnWallSource = { stackIdx: sIdx, isTop: !isBottom };
  const st = tableStacks[sIdx];
  let tile = null;
  if (!isBottom) {
    st.topDrawn = true;
    tile = st.topTile;
  } else {
    st.bottomDrawn = true;
    tile = st.bottomTile;
  }
  state.rinshanTilesDrawn++;

  // When a replacement tile is drawn, 1 tile from the tail of the live wall
  // is incorporated into wanpai to preserve the official 14-tile dead wall:
  if (drawQueue.length > 0) {
    const tailItem = drawQueue.pop();
    if (tailItem && tableStacks[tailItem.stackIdx]) {
      tableStacks[tailItem.stackIdx].isKingWall = true;
    }
    state.wallRemainingCount = drawQueue.length;
  }

  return tile;
}

function revealNewKanDora() {
  if (state.kanCount >= 4) return;
  const nextDoraStackIdx = state.doraStackIndices[state.kanCount + 1];
  if (nextDoraStackIdx !== undefined) {
    const st = tableStacks[nextDoraStackIdx];
    st.isDoraIndicator = true;
    const newDoraTile = st.topTile;
    state.kanDoraIndicators.push(newDoraTile);
    audioEngine.play('clack', 0.85);
  }
  state.kanCount++;
  // Track Suukaikan (四槓散了): 4 Kans declared by 2+ distinct players
  if (state.kanCount >= 4) {
    const kanSeats = new Set();
    for (let s = 0; s < 4; s++) {
      if ((state.melds[s] || []).some(m => m.type === 'ankan' || m.type === 'kakan' || m.type === 'daiminkan')) {
        kanSeats.add(s);
      }
    }
    if (kanSeats.size >= 2) state.pendingSuukaikan = true;
  }

  // Update UI Break & Dora Indicator Tag
  const breakEl = document.getElementById('deck-break-tag');
  if (breakEl) {
    const windLabels = ['East (東)', 'South (南)', 'West (西)', 'North (北)'];
    const seatPlayers = PLAYER_NAMES;
    const relWindIdx = (breakInfo.brokenWall - (state.dealerSeat || 0) + 4) % 4;
    const doraCodes = state.kanDoraIndicators.map(d => TILE_META[d.t34].code).join(' • ');
    breakEl.textContent = `[🎲 ${breakInfo.d1}+${breakInfo.d2}=${breakInfo.diceRoll}] ${windLabels[relWindIdx]} Wall - ${seatPlayers[breakInfo.brokenWall]} • Doras: ${doraCodes}`;
  }
}

// Shared player-Kan helpers: pull matching tiles, common call FX, and the Kan-Dora + Rinshan (嶺上) tail
function takeFromHand(hand, t34, n) {
  const out = [];
  for (let i = hand.length - 1; i >= 0 && out.length < n; i--) {
    if (hand[i].t34 === t34) out.push(hand.splice(i, 1)[0]);
  }
  return out;
}

function startPlayerKanFx() {
  state.ippatsuEligible = [false, false, false, false];
  state.kuikaeForbidden[0] = [];
  document.getElementById('action-call-bar').classList.add('hidden'); hideRiichiWaitPopup();
}

const KAN_RINSHAN_DELAY_MS = 800;

function finishPlayerKan() {
  revealNewKanDora();
  state.currentTurn = -1; // Prevent discarding before the Rinshan tile is drawn
  syncDomHud();
  requestTableRedraw();
  scheduleBotTimer(() => {
    if (state.roundOver) return;
    state.isRinshanDraw = true;
    const rinshanTile = popRinshanTile();
    if (rinshanTile) state.hands[0].push(rinshanTile);
    state.currentTurn = 0;
    syncDomHud();
    requestTableRedraw();
    animateTileDraw(0, rinshanTile, () => {
      if (state.roundOver) return;
      checkPlayerTurnActions();
      syncDomHud();
      requestTableRedraw();
    });
  }, KAN_RINSHAN_DELAY_MS);
}

// Bot Kan tail: flip Kan-Dora, pause 0.8s so the Kan meld settles in the corner, then draw Rinshan
function finishBotKan(seat) {
  revealNewKanDora();
  state.currentTurn = seat;
  syncDomHud();
  requestTableRedraw();
  scheduleBotTimer(() => {
    if (state.roundOver) return;
    state.isRinshanDraw = true;
    const rinshan = popRinshanTile();
    if (rinshan) state.hands[seat].push(rinshan);
    syncDomHud();
    requestTableRedraw();
    animateTileDraw(seat, rinshan, () => {
      const delayMs = (BOT_PERSONAS[seat] && BOT_PERSONAS[seat].postDrawDelayMs) || BOT_POST_DRAW_DELAY_MS;
      scheduleBotTimer(() => continueBotTurnAfterDraw(seat, rinshan), delayMs);
    });
  }, KAN_RINSHAN_DELAY_MS);
}

function checkAndRecordPao(seat, fromSeat) {
  if (fromSeat === undefined || fromSeat === null || fromSeat === seat) return;
  const openMelds = (state.melds[seat] || []).filter(m => m.type === 'pon' || m.type === 'daiminkan' || m.type === 'kakan');
  const dragonMeldSet = new Set();
  const windMeldSet = new Set();
  for (const m of openMelds) {
    const t34 = m.tiles && m.tiles[0] ? m.tiles[0].t34 : -1;
    if (t34 >= 31 && t34 <= 33) dragonMeldSet.add(t34);
    if (t34 >= 27 && t34 <= 30) windMeldSet.add(t34);
  }
  const existing = state.pao && state.pao[seat];
  if (dragonMeldSet.size === 3 && (!existing || existing.yakuman !== 'Daisangen')) {
    state.pao[seat] = { yakuman: 'Daisangen', liableSeat: fromSeat };
  } else if (windMeldSet.size === 4 && (!existing || existing.yakuman !== 'Daisuushii')) {
    state.pao[seat] = { yakuman: 'Daisuushii', liableSeat: fromSeat };
  }
}

function findKokushiChankanSeat(kanSeat, t34) {
  if (typeof isKokushiHand !== 'function') return -1;
  for (let step = 1; step <= 3; step++) {
    const s = (kanSeat + step) % 4;
    if ((state.melds[s] || []).length > 0) continue;
    const h = state.hands[s] || [];
    if (h.length !== 13) continue;
    const fInfo = typeof getSeatFuritenDetails === 'function' ? getSeatFuritenDetails(s, h, 0) : { isFuriten: false };
    if (fInfo.isFuriten) continue;
    const testCounts = tilesToCounts(h);
    testCounts[t34]++;
    if (isKokushiHand(testCounts)) return s;
  }
  return -1;
}

function executePlayerDaiminkan() {
  if (state.callEffectLock || !state.pendingAction) return;
  const { tile, fromSeat } = state.pendingAction;
  state.discards[fromSeat].pop();
  if (state.discardWasCalled) state.discardWasCalled[fromSeat] = true;
  state.melds[0].push({ type: 'daiminkan', fromSeat, tiles: [tile, ...takeFromHand(state.hands[0], tile.t34, 3)] });
  const meldIdx = state.melds[0].length - 1;
  checkAndRecordPao(0, fromSeat);
  state.pendingAction = null;
  startPlayerKanFx();
  playSmallCallFx(0, 'daiminkan', tile, meldIdx, {
    onComplete: () => {
      if (state.roundOver) return;
      finishPlayerKan();
    }
  });
}

function executePlayerAnkan(t34) {
  if (state.callEffectLock || state.roundOver || state.currentTurn !== 0) return;
  const ankanTiles = takeFromHand(state.hands[0], t34, 4);
  if (ankanTiles.length === 0) return;
  state.melds[0].push({ type: 'ankan', tiles: ankanTiles });
  const meldIdx = state.melds[0].length - 1;
  startPlayerKanFx();

  playSmallCallFx(0, 'ankan', ankanTiles[0], meldIdx, {
    onComplete: () => {
      if (state.roundOver) return;
      // Check Kokushi Chankan (国士無双 槍槓) off Ankan
      const kSeat = findKokushiChankanSeat(0, t34);
      if (kSeat >= 1) {
        const chankanTile = { uid: 9000 + t34, t34, isAka: false, ...TILE_META[t34] };
        setBotSpeech(kSeat, `"国士無双 槍槓! Robbing your ${chankanTile.kanji} Ankan!"`);
        state.hands[kSeat].push(chankanTile);
        state.isChankanWin = true;
        claimWin(kSeat, false, 0);
        return;
      }
      finishPlayerKan();
    }
  });
}

function executePlayerKakan(t34) {
  if (state.callEffectLock || state.roundOver || state.currentTurn !== 0) return;
  const handIdx = state.hands[0].findIndex(t => t.t34 === t34);
  if (handIdx === -1) return;
  const meldIdx = state.melds[0].findIndex(m => m.type === 'pon' && m.tiles[0].t34 === t34);
  if (meldIdx === -1) return;
  const addedTile = state.hands[0].splice(handIdx, 1)[0];
  const meld = state.melds[0][meldIdx];
  meld.type = 'kakan';
  meld.tiles.push(addedTile);
  startPlayerKanFx();

  playSmallCallFx(0, 'kakan', addedTile, meldIdx, {
    onComplete: () => {
      if (state.roundOver) return;
      // Check if any AI bot can Chankan (Rob the Kan)!
      for (let s = 1; s <= 3; s++) {
        if (canSeatWin(s, addedTile, false, true)) {
          const sp = document.getElementById(`bot-speech-${s}`);
          if (sp) sp.textContent = `"槍槓 CHANKAN! Robbing your ${addedTile.kanji} Kan for RON!"`;
          state.hands[s].push(addedTile);
          state.isChankanWin = true;
          claimWin(s, false, 0);
          return;
        }
      }
      finishPlayerKan();
    }
  });
}

// -------------------------------------------------------------------------
// AUTHENTIC JAPANESE RIICHI PRELIMINARY DICE DEALER SELECTION (親決め)
// -------------------------------------------------------------------------
function selectInitialDealer() {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const dice = d1 + d2;
  // Authentic Japanese Kari-oya counter-clockwise dealer count from YOU (Seat 0):
  // 1, 5, 9 -> Seat 0 (YOU)
  // 2, 6, 10 -> Seat 1 (Takahashi)
  // 3, 7, 11 -> Seat 2 (Mutou)
  // 4, 8, 12 -> Seat 3 (Jounouchi)
  const dealer = (dice - 1) % 4;
  state.dealerSeat = dealer;
  state.roundWind = '東';
  state.subRound = 1;
  state.honbaCount = 0;
  state.initialRoll = { d1, d2, dice, dealer };
  return dealer;
}

let dealCeremonyTimers = [];
let botTurnTimers = [];
let furitenToastTimer = null;
function showFuritenToast(title, detail, durationMs = 4500) {
  const el = document.getElementById('furiten-toast');
  if (!el) return;
  if (furitenToastTimer) clearTimeout(furitenToastTimer);
  el.innerHTML = `<div class="flex items-start gap-2.5"><span class="text-lg leading-none mt-0.5">⚠️</span><div><div class="text-xs font-extrabold text-rose-300 uppercase tracking-wide">${title}</div><div class="text-[11px] text-rose-100/95 mt-0.5 leading-snug">${detail}</div></div></div>`;
  el.classList.remove('hidden');
  furitenToastTimer = setTimeout(() => {
    el.classList.add('hidden');
    furitenToastTimer = null;
  }, durationMs);
}
function scheduleBotTimer(fn, ms) {
  const tid = setTimeout(() => {
    botTurnTimers = botTurnTimers.filter(id => id !== tid);
    fn();
  }, ms);
  botTurnTimers.push(tid);
  return tid;
}

function clearDealCeremonyTimers() {
  for (const tid of dealCeremonyTimers) clearTimeout(tid);
  dealCeremonyTimers = [];
  for (const tid of botTurnTimers) clearTimeout(tid);
  botTurnTimers = [];
  if (typeof tweenGroup !== 'undefined' && Array.isArray(tweenGroup.list)) {
    tweenGroup.list = tweenGroup.list.filter(tw => !tw.isCeremonyTween);
  }
  if (typeof clearCallEffects === 'function') clearCallEffects();
  if (furitenToastTimer) { clearTimeout(furitenToastTimer); furitenToastTimer = null; }
  const fToast = document.getElementById('furiten-toast');
  if (fToast) fToast.classList.add('hidden');
  const toast = document.getElementById('ceremony-toast');
  if (toast) toast.classList.add('hidden');
  state.wallRiseProgress = 1.0;
  state.wallBreakProgress = 1.0;
  state.hatchFlipProgress = 1.0;
  state.doraRevealed = true;
  state.uraRevealProgress = 0.0;
  state.drawAnim = null;
  state.discardAnim = null;
  state.diceAnim = null;
}

const DIE_PIP_MASKS = {
  1: [0, 0, 0, 0, 2, 0, 0, 0, 0],
  2: [1, 0, 0, 0, 0, 0, 0, 0, 1],
  3: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  4: [1, 0, 1, 0, 0, 0, 1, 0, 1],
  5: [1, 0, 1, 0, 1, 0, 1, 0, 1],
  6: [1, 0, 1, 1, 0, 1, 1, 0, 1]
};

function renderCeremonyDie2D(val, isRolling = false) {
  const safeVal = (val >= 1 && val <= 6) ? val : 1;
  const cells = DIE_PIP_MASKS[safeVal].map(p => {
    if (p === 2) return '<span class="ceremony-die-pip-red"></span>';
    if (p === 1) return '<span class="ceremony-die-pip"></span>';
    return '<span></span>';
  }).join('');
  return `<div class="ceremony-die-2d${isRolling ? ' ceremony-die-rolling' : ''}" aria-label="Die showing ${safeVal}">${cells}</div>`;
}

function resetGameWithDealerRoll() {
  startAnimatedNewGame(true);
}

// Shared per-hand reset used by both the animated deal ceremony and the instant deal
function resetRoundState(turn) {
  clearDealCeremonyTimers();
  Object.assign(state, {
    riichiDeclared: [false, false, false, false], ippatsuEligible: [false, false, false, false],
    doubleRiichi: [false, false, false, false], handRevealProgress: [0, 0, 0, 0],
    handStartScores: state.scores.slice(), riichiPending: false, hands: [[], [], [], []],
    melds: [[], [], [], []], discards: [[], [], [], []], currentTurn: turn,
    pendingAction: null, roundOver: false, hoverLiftProgress: new Array(14).fill(0),
    botObservedPosture: [null, 'neutral', 'neutral', 'neutral'],
    postRiichiSafe: [null, new Set(), new Set(), new Set()],
    allDiscardedHistory: [[], [], [], []],
    tempFuriten: [false, false, false, false],
    tempFuritenTile: [null, null, null, null],
    riichiFuriten: [false, false, false, false],
    riichiFuritenTile: [null, null, null, null],
    kuikaeForbidden: [[], [], [], []],
    firstFourDiscards: [],
    pendingSuukaikan: false,
    pao: [null, null, null, null],
    discardWasCalled: [false, false, false, false]
  });
  ['round-result-modal', 'inspect-table-bar', 'action-call-bar'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  hideRiichiWaitPopup();
}

function setBotSpeech(seat, text) {
  const el = document.getElementById(`bot-speech-${seat}`);
  if (el) el.textContent = text;
}

// Shared round opener: spoiler-free context-aware cues, then start dealer turn
function openRoundForDealer(dealerSeat, botDelay) {
  for (const s of [1, 2, 3]) {
    setBotSpeech(s, getBotOpeningLine(s));
  }
  state.currentTurn = dealerSeat;
  checkPlayerTurnActions();
  syncDomHud();
  requestTableRedraw();
  return dealerSeat !== 0 ? scheduleBotTimer(runBotTurn, botDelay) : null;
}

function startAnimatedNewGame(resetScores = true) {
  if (resetScores || state.dealerSeat === undefined) {
    if (resetScores && typeof shuffleBotSeats === 'function') {
      shuffleBotSeats();
    }
    selectInitialDealer();
    state.scores = [25000, 25000, 25000, 25000];
    state.riichiSticks = 0;
  }

  const fullDeck = buildWall();
  resetRoundState(-1); // -1 locks manual clicks during the Haipai deal ceremony

  const dealerSeat = state.dealerSeat;
  initializePhysicalWallSystem(fullDeck, dealerSeat);

  // Start with all 4 complete walls submerged below the felt, hatches open (voids + air ducts), unbroken, Dora face-down
  state.wallRiseProgress = 0.0;
  state.wallBreakProgress = 0.0;
  state.hatchFlipProgress = 0.0;
  state.doraRevealed = false;
  state.diceAnim = null;

  const seatPlayers = PLAYER_NAMES;
  const shortNames = PLAYER_NAMES;
  const windLabels = ['East (東)', 'South (南)', 'West (西)', 'North (北)'];
  const relWindIdx = (breakInfo.brokenWall - dealerSeat + 4) % 4;
  const toast = document.getElementById('ceremony-toast');
  const breakEl = document.getElementById('deck-break-tag');

  function showToast(html) {
    if (!toast) return;
    toast.innerHTML = html;
    toast.classList.remove('hidden');
  }

  if (breakEl) breakEl.textContent = '🎲 Preparing table...';
  syncDomHud();
  requestTableRedraw();

  // Brief 500ms empty-table beat before walls rise
  const wallRiseDelayMs = 500;

  // STAGE 1: All 4 Complete Walls Rise from the Table (500ms -> 1020ms)
  dealCeremonyTimers.push(setTimeout(() => {
    if (breakEl) breakEl.textContent = '🎲 Elevating walls...';
    showToast(`
      <div class="flex items-center gap-2.5">
        <span class="text-xl">🀄</span>
        <div>
          <div class="text-xs font-extrabold text-amber-300 uppercase tracking-wider">Step 1 • Elevating Complete Walls (136 Tiles)</div>
          <div class="text-[11px] text-emerald-200">4 walls × 17 stacks rising from the automatic table...</div>
        </div>
      </div>
    `);
    audioEngine.play('felt', 0.6);
    tweenGroup.add({
      isCeremonyTween: true,
      duration: 520,
      onUpdate: (s) => {
        state.wallRiseProgress = Math.min(1, s);
      },
      onComplete: () => {
        state.wallRiseProgress = 1.0;
        // Flip the real felt hatch covers up from inside the air ducts until flush & normal
        audioEngine.play('felt', 0.45);
        tweenGroup.add({
          isCeremonyTween: true,
          duration: 380,
          onUpdate: (_sp, raw) => {
            const easeOut = 1 - Math.pow(1 - raw, 3);
            state.hatchFlipProgress = Math.min(1, easeOut);
          },
          onComplete: () => {
            state.hatchFlipProgress = 1.0;
            requestTableRedraw();
          }
        });
      }
    });
    syncDomHud();
    requestTableRedraw();
  }, wallRiseDelayMs));

  // STAGE 2: Dealer Rolls 2d6 Dice (1060ms -> 5060ms = 4.0 seconds total)
  const diceStartMs = wallRiseDelayMs + 560;
  const rollDurationMs = 2700;
  const diceEndMs = diceStartMs + 4000;

  dealCeremonyTimers.push(setTimeout(() => {
    if (breakEl) breakEl.textContent = '🎲 Rolling 2d6...';

    const yRest = 0.72 + DICE_SIZE * 0.5; // Pedestal top (H_c = 0.72) + half die
    const baseTheta = Math.random() * Math.PI * 2;
    const configs = [
      {
        targetVal: breakInfo.d1,
        rest: getDieRestBasis(breakInfo.d1),
        startAngle: baseTheta,
        endAngle: baseTheta + 1.85 * Math.PI,
        startR: 3.5,
        endR: 1.45,
        finalYaw: (Math.random() - 0.5) * 0.65,
        spinX: (Math.random() > 0.5 ? 1 : -1) * (15 + Math.random() * 5),
        spinY: (Math.random() > 0.5 ? 1 : -1) * (14 + Math.random() * 5),
        spinZ: (Math.random() > 0.5 ? 1 : -1) * (15 + Math.random() * 5)
      },
      {
        targetVal: breakInfo.d2,
        rest: getDieRestBasis(breakInfo.d2),
        startAngle: baseTheta + Math.PI + (Math.random() - 0.5) * 0.4,
        endAngle: baseTheta + Math.PI + 1.85 * Math.PI + (Math.random() - 0.5) * 0.35,
        startR: 3.5,
        endR: 1.45,
        finalYaw: (Math.random() - 0.5) * 0.65,
        spinX: (Math.random() > 0.5 ? 1 : -1) * (16 + Math.random() * 5),
        spinY: (Math.random() > 0.5 ? 1 : -1) * (15 + Math.random() * 5),
        spinZ: (Math.random() > 0.5 ? 1 : -1) * (14 + Math.random() * 5)
      }
    ];

    function applyDieFrame(raw) {
      const rClamped = Math.max(0, Math.min(1, raw));
      const rem = Math.pow(1 - rClamped, 2.3);
      const posEase = 1 - Math.pow(1 - rClamped, 2.6);
      const bounceY = Math.abs(Math.cos(rClamped * Math.PI * 4.5)) * 3.4 * Math.pow(1 - rClamped, 1.75);

      return configs.map(cfg => {
        const ang = cfg.startAngle + (cfg.endAngle - cfg.startAngle) * posEase;
        const rad = cfg.startR + (cfg.endR - cfg.startR) * posEase;
        const rx = cfg.spinX * rem;
        const ry = cfg.finalYaw + cfg.spinY * rem;
        const rz = cfg.spinZ * rem;
        return {
          x: Math.cos(ang) * rad,
          y: yRest + bounceY,
          z: Math.sin(ang) * rad,
          Xaxis: rotateVec3World(cfg.rest.Xaxis, rx, ry, rz),
          Yaxis: rotateVec3World(cfg.rest.Yaxis, rx, ry, rz),
          Zaxis: rotateVec3World(cfg.rest.Zaxis, rx, ry, rz),
          scale: 1.0
        };
      });
    }

    state.diceAnim = { dice: applyDieFrame(0) };

    tweenGroup.add({
      isCeremonyTween: true,
      duration: rollDurationMs,
      onUpdate: (_spring, raw) => {
        if (!state.diceAnim) return;
        state.diceAnim.dice = applyDieFrame(raw);
      },
      onComplete: () => {
        if (!state.diceAnim) return;
        state.diceAnim.dice = applyDieFrame(1.0);
        requestTableRedraw();
      }
    });

    // Decelerating dice bounce clacks matching the cosine bounce impacts
    const impactOffsets = [
      [0, 0.72],
      [300, 0.85],
      [900, 0.68],
      [1500, 0.52],
      [2100, 0.38],
      [2700, 0.45]
    ];
    for (const [offsetMs, vol] of impactOffsets) {
      dealCeremonyTimers.push(setTimeout(() => {
        audioEngine.play('clack', vol);
      }, offsetMs));
      dealCeremonyTimers.push(setTimeout(() => {
        audioEngine.play('clack', vol * 0.72);
      }, offsetMs + 28));
    }

    // Decelerating 2D rolling die faces in #ceremony-toast (90ms -> 260ms steps)
    let fTime = 0;
    let fIdx = 0;
    let faceA = Math.floor(Math.random() * 6) + 1;
    let faceB = Math.floor(Math.random() * 6) + 1;
    while (fTime < rollDurationMs - 80) {
      const progress = fTime / rollDurationMs;
      const stepMs = Math.round(90 + 170 * progress * progress);
      const showA = fIdx === 0 ? faceA : ((faceA + 1 + Math.floor(Math.random() * 5) - 1) % 6) + 1;
      const showB = fIdx === 0 ? faceB : ((faceB + 1 + Math.floor(Math.random() * 5) - 1) % 6) + 1;
      faceA = showA;
      faceB = showB;
      dealCeremonyTimers.push(setTimeout(() => {
        showToast(`
          <div class="flex items-center gap-3">
            <div class="flex items-center gap-1.5">
              ${renderCeremonyDie2D(showA, true)}
              ${renderCeremonyDie2D(showB, true)}
            </div>
            <div>
              <div class="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
                Step 2 • Dealer (${shortNames[dealerSeat]} · 東家) Rolling 2d6...
              </div>
              <div class="text-[11px] text-emerald-200">
                Determining break wall &amp; stack count...
              </div>
            </div>
          </div>
        `);
      }, fTime));
      fTime += stepMs;
      fIdx++;
    }

    requestTableRedraw();
  }, diceStartMs));

  // Sub-stage 2B: Settled Dice Display (3260ms -> 4560ms = 1.3s hold)
  dealCeremonyTimers.push(setTimeout(() => {
    if (breakEl) {
      breakEl.textContent = `[🎲 ${breakInfo.d1}+${breakInfo.d2}=${breakInfo.diceRoll}] ${windLabels[relWindIdx]} Wall - ${seatPlayers[breakInfo.brokenWall]} • Dora: ?`;
    }
    showToast(`
      <div class="flex items-center gap-3">
        <div class="flex items-center gap-1.5">
          ${renderCeremonyDie2D(breakInfo.d1, false)}
          ${renderCeremonyDie2D(breakInfo.d2, false)}
        </div>
        <div>
          <div class="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
            Step 2 • Dealer (${shortNames[dealerSeat]} · 東家) Rolled ${breakInfo.d1} + ${breakInfo.d2} = ${breakInfo.diceRoll}
          </div>
          <div class="text-[11px] text-emerald-200">
            Target: <strong>${windLabels[relWindIdx]} Wall (${seatPlayers[breakInfo.brokenWall]})</strong> — Counting <strong>${breakInfo.diceRoll} stacks</strong> from right!
          </div>
        </div>
      </div>
    `);
    requestTableRedraw();
  }, diceStartMs + rollDurationMs));

  // STAGE 3: Break Wall at Stack #diceRoll & Flip Dora Indicator (4560ms)
  dealCeremonyTimers.push(setTimeout(() => {
    audioEngine.play('clack', 0.9);
    state.doraRevealed = true;
    const doraMeta = TILE_META[state.doraIndicator.t34];
    if (breakEl) {
      breakEl.textContent = `[🎲 ${breakInfo.d1}+${breakInfo.d2}=${breakInfo.diceRoll}] ${windLabels[relWindIdx]} Wall - ${seatPlayers[breakInfo.brokenWall]} • Dora: ${doraMeta.code}`;
    }
    tweenGroup.add({
      isCeremonyTween: true,
      duration: 340,
      onUpdate: (s) => {
        state.wallBreakProgress = Math.min(1, s);
      }
    });
    showToast(`
      <div class="flex items-center gap-2.5">
        <span class="text-xl">⚡</span>
        <div>
          <div class="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
            Step 3 • Wall Broken at Stack ${breakInfo.diceRoll} (開門) &amp; Dora Flipped
          </div>
          <div class="text-[11px] text-emerald-200">
            14-Tile King's Wall set • Dora Indicator: <strong class="text-amber-300">${doraMeta.kanji} (${doraMeta.code})</strong>
          </div>
        </div>
      </div>
    `);
    requestTableRedraw();
  }, diceEndMs));

  // STAGE 4: Deal Haipai in Blocks of 4 (×3 rounds), then 1 each, then Dealer's 14th Draw
  const dealSteps = [];
  // 3 rounds of 4 tiles (2 stacks) per player
  for (let blk = 1; blk <= 3; blk++) {
    for (let p = 0; p < 4; p++) {
      const seat = (dealerSeat + p) % 4;
      dealSteps.push({
        seat,
        count: 4,
        desc: `Block ${blk}/3 — Dealing 4 tiles to <strong>${shortNames[seat]}</strong> (${blk * 4} tiles)`
      });
    }
  }
  // 13th tile (1 tile each)
  for (let p = 0; p < 4; p++) {
    const seat = (dealerSeat + p) % 4;
    dealSteps.push({
      seat,
      count: 1,
      desc: `13th Tile — Dealing 1 tile to <strong>${shortNames[seat]}</strong> (13 tiles)`
    });
  }
  // Dealer's 14th tile (Opening Tsumo draw)
  dealSteps.push({
    seat: dealerSeat,
    count: 1,
    desc: `Dealer Opening Draw (第一ツモ) — 14th tile to <strong>${shortNames[dealerSeat]} (親)</strong>!`
  });

  const stepInterval = 200; // 5 deals per second
  const startDealTime = diceEndMs + 1000; // 5560ms

  // Smoothly retract 3D dice from the central console as dealing begins
  dealCeremonyTimers.push(setTimeout(() => {
    if (!state.diceAnim || !state.diceAnim.dice) return;
    tweenGroup.add({
      isCeremonyTween: true,
      duration: 260,
      onUpdate: (_spring, raw) => {
        if (!state.diceAnim || !state.diceAnim.dice) return;
        const sc = Math.max(0, 1 - raw);
        for (const d of state.diceAnim.dice) d.scale = sc;
      },
      onComplete: () => {
        state.diceAnim = null;
        requestTableRedraw();
      }
    });
  }, startDealTime));

  dealSteps.forEach((step, idx) => {
    dealCeremonyTimers.push(setTimeout(() => {
      let lastDealt = null;
      for (let k = 0; k < step.count; k++) {
        const t = popFromLiveWall();
        if (t) {
          state.hands[step.seat].push(t);
          lastDealt = t;
        }
      }
      if (idx === dealSteps.length - 1 && lastDealt) {
        animateTileDraw(step.seat, lastDealt);
      } else {
        audioEngine.play('clack', step.count === 4 ? 0.55 : 0.4);
      }
      showToast(`
        <div class="flex items-center gap-2.5">
          <span class="text-lg">🎴</span>
          <div>
            <div class="text-xs font-extrabold text-emerald-300 uppercase tracking-wider">Step 4 • Haipai Deal (配牌 4-4-4-1-1)</div>
            <div class="text-[11px] text-zinc-200">${step.desc}</div>
          </div>
        </div>
      `);
      syncDomHud();
      requestTableRedraw();
    }, startDealTime + idx * stepInterval));
  });

  // STAGE 5: Sort Hands (Riipai 理牌) & Start Round
  const finishTime = startDealTime + dealSteps.length * stepInterval + 220;
  dealCeremonyTimers.push(setTimeout(() => {
    for (let s = 0; s < 4; s++) {
      state.hands[s].sort((a, b) => a.t34 - b.t34);
    }
    audioEngine.play('clack', 0.7);
    if (toast) toast.classList.add('hidden');
    const botTimer = openRoundForDealer(dealerSeat, 450);
    if (botTimer) dealCeremonyTimers.push(botTimer);
  }, finishTime));
}

// Debug/test hands for Seat 0 (Dora Monster is built from the live Dora indicator below)
const HAND_PRESETS = { ankan_ready: '1111m555z234p678s9p', tenpai: '234m456p23467s33z9m', kokushi: '19m19p19s1234567z1m', daisangen: '555z666z777z234m99p', chiitoitsu: '11m99m22p88p33s77s55z' };

function startNewHand(preset = 'random') {
  const fullDeck = buildWall();
  resetRoundState(0);

  // Authentic Japanese Riichi Dealer Selection:
  // On new game / first hand, dealer is chosen via preliminary dice roll!
  // When testing a specific hand preset, set dealerSeat = 0 so the player has the 14-tile hand on turn!
  if (preset !== 'random') {
    state.dealerSeat = 0;
  } else if (state.dealerSeat === undefined) {
    selectInitialDealer();
  }
  const dealerSeat = state.dealerSeat;
  initializePhysicalWallSystem(fullDeck, dealerSeat);

  // Deal 13 tiles each from the Live Wall starting with the Dealer, then the Dealer's 14th opening draw
  for (let round = 0; round < 13; round++) {
    for (let p = 0; p < 4; p++) state.hands[(dealerSeat + p) % 4].push(popFromLiveWall());
  }
  state.hands[dealerSeat].push(popFromLiveWall());
  state.hands.forEach(h => h.sort((a, b) => a.t34 - b.t34));

  if (preset === 'dora_monster') {
    const dCode = TILE_META[getDoraFromInd(state.doraIndicator.t34)].code;
    state.hands[0] = parseShorthand(`234m056p345s777z${dCode}${dCode}`);
  } else if (HAND_PRESETS[preset]) {
    state.hands[0] = parseShorthand(HAND_PRESETS[preset]);
  }

  audioEngine.play('clack', 0.45);
  openRoundForDealer(dealerSeat, 650);
}

function getDiscardTarget(seat, dIdx, isSideways) {
  // 6-wide pond: rows start snugly against the central console (7.1u), flush tile-to-tile, face UP
  const u = (dIdx % 6 - 2.5) * TILE_W, v = 7.1 + Math.floor(dIdx / 6) * TILE_H;
  const [x, , z] = seatRot(seat, [u, 0, v]);
  const [Xaxis, Yaxis, Zaxis] = seatBasis(seat, isSideways ? 'side' : 'up');
  return { x, y: TILE_D * 0.5, z, Xaxis, Yaxis, Zaxis };
}

function getHandTileStart(seat, idx, len) {
  const oppDist = 24.5;
  const step = TILE_W;
  const tsumoGap = (idx === len - 1 && len % 3 === 2) ? 0.65 : 0;
  let startX = -((len - 1) * step) * 0.5;
  if (seat === 0 && state.melds && state.melds[0] && state.melds[0].length > 0) {
    const meldLeftEdge = 21.5 - (state.melds[0].length * 7.2);
    const handRightEdge = startX + (len - 1) * step + 1.0;
    if (handRightEdge > meldLeftEdge - 1.5) {
      startX -= (handRightEdge - (meldLeftEdge - 1.5));
    }
  }
  const offset = startX + idx * step + tsumoGap;

  if (seat === 0) {
    const box = playerHandHitBoxes[idx];
    if (box && len === playerHandHitBoxes.length) {
      return { x: box.x, y: box.y, z: box.z, Xaxis: [1, 0, 0], Yaxis: [0, 1, 0], Zaxis: [0, 0, 1] };
    }
  }
  // Standing tile facing its owner; opponent hands run in world order so revealed hands read naturally from Seat 0
  const [x, , z] = seatRot(seat, [(seat === 0 || seat === 3) ? offset : -offset, 0, oppDist]);
  return { x, y: TILE_H * 0.5, z, Xaxis: seatRot(seat, [1, 0, 0]), Yaxis: [0, 1, 0], Zaxis: seatRot(seat, [0, 0, 1]) };
}

function animateTileDraw(seat, tile, onComplete) {
  if (!tile) {
    if (onComplete) onComplete();
    return;
  }
  const src = state.lastDrawnWallSource || { stackIdx: breakInfo.breakStack || 0, isTop: true };
  const start = getWallStackWorldTransform(src.stackIdx, src.isTop);
  const handLen = state.hands[seat] ? state.hands[seat].length : 14;
  const target = getHandTileStart(seat, Math.max(0, handLen - 1), handLen);

  state.drawAnim = {
    seat,
    tile,
    x: start.x, y: start.y, z: start.z,
    Xaxis: start.Xaxis.slice(),
    Yaxis: start.Yaxis.slice(),
    Zaxis: start.Zaxis.slice()
  };

  tweenGroup.add({
    duration: 270,
    impactRatio: 0.74,
    onUpdate: (spring, raw) => {
      if (!state.drawAnim) return;
      state.drawAnim.x = start.x + (target.x - start.x) * spring;
      state.drawAnim.z = start.z + (target.z - start.z) * spring;
      const baseY = start.y + (target.y - start.y) * spring;
      state.drawAnim.y = baseY + Math.sin(raw * Math.PI) * 2.8;

      for (let i = 0; i < 3; i++) {
        state.drawAnim.Xaxis[i] = start.Xaxis[i] + (target.Xaxis[i] - start.Xaxis[i]) * spring;
        state.drawAnim.Yaxis[i] = start.Yaxis[i] + (target.Yaxis[i] - start.Yaxis[i]) * spring;
        state.drawAnim.Zaxis[i] = start.Zaxis[i] + (target.Zaxis[i] - start.Zaxis[i]) * spring;
      }
    },
    onImpact: () => {
      audioEngine.play('felt', 0.65);
    },
    onComplete: () => {
      state.drawAnim = null;
      requestTableRedraw();
      if (onComplete) onComplete();
    }
  });
}

function animateTileDiscard(seat, tile, startIdx, initialLen, isSideways, onComplete) {
  const start = getHandTileStart(seat, startIdx, initialLen);
  const dIdx = state.discards[seat].length - 1;
  const target = getDiscardTarget(seat, dIdx, isSideways);

  state.discardAnim = {
    seat,
    tile,
    x: start.x, y: start.y, z: start.z,
    Xaxis: start.Xaxis.slice(),
    Yaxis: start.Yaxis.slice(),
    Zaxis: start.Zaxis.slice()
  };

  tweenGroup.add({
    duration: 270,
    impactRatio: 0.74,
    onUpdate: (spring, raw) => {
      if (!state.discardAnim) return;
      state.discardAnim.x = start.x + (target.x - start.x) * spring;
      state.discardAnim.z = start.z + (target.z - start.z) * spring;
      state.discardAnim.y = (TILE_D * 0.5) + Math.sin(raw * Math.PI) * 2.8;

      for (let i = 0; i < 3; i++) {
        state.discardAnim.Xaxis[i] = start.Xaxis[i] + (target.Xaxis[i] - start.Xaxis[i]) * spring;
        state.discardAnim.Yaxis[i] = start.Yaxis[i] + (target.Yaxis[i] - start.Yaxis[i]) * spring;
        state.discardAnim.Zaxis[i] = start.Zaxis[i] + (target.Zaxis[i] - start.Zaxis[i]) * spring;
      }
    },
    onImpact: () => {
      audioEngine.play('felt', 0.65);
    },
    onComplete: () => {
      state.discardAnim = null;
      if (onComplete) onComplete();
    }
  });
}

function onPlayerDiscard(index) {
  if (state.callEffectLock || state.roundOver || state.currentTurn !== 0 || state.discardAnim || state.drawAnim) return;
  state.isRinshanDraw = false; // Reset replacement draw flag on discard
  const hand = state.hands[0];
  const chosenTile = hand[index];
  if (!chosenTile) return;

  // Enforce Kuikae (喰い替え) swap-calling ban immediately after Pon/Chii
  const forbidden = state.kuikaeForbidden ? state.kuikaeForbidden[0] : [];
  if (forbidden && forbidden.length > 0 && forbidden.includes(chosenTile.t34) && hand.some(t => !forbidden.includes(t.t34))) {
    audioEngine.play('felt', 0.55);
    showFuritenToast(
      '喰い替え Kuikae Forbidden',
      `Cannot swap-discard ${chosenTile.kanji} (${chosenTile.code}) immediately after calling Pon/Chii.`
    );
    return;
  }

  let isDeclaringRiichiNow = false;
  if (state.riichiPending) {
    const viable = getViableRiichiDiscards(hand, state.melds[0].length);
    const isValid = viable.some(v => v.tile.t34 === chosenTile.t34 && v.tile.isAka === chosenTile.isAka);
    if (!isValid) {
      audioEngine.play('felt', 0.6);
      const promptEl = document.getElementById('action-call-prompt');
      if (promptEl) {
        promptEl.innerHTML = `<span class="text-rose-400 font-bold">⚠️ Cannot Riichi off ${chosenTile.kanji}!</span> Must discard a tile resulting in Tenpai with winning waits.`;
      }
      return;
    }
    // Commit Riichi!
    isDeclaringRiichiNow = true;
    const noCallsOnTable = state.melds.every(m => m.length === 0);
    if (state.discards[0].length === 0 && noCallsOnTable) {
      state.doubleRiichi[0] = true;
    }
    state.riichiPending = false;
    state.riichiDeclared[0] = true;
    state.ippatsuEligible[0] = true;
    state.scores[0] -= 1000;
    state.riichiSticks += 1;
  } else if (state.riichiDeclared[0]) {
    // Subsequent discard after Riichi clears Ippatsu
    state.ippatsuEligible[0] = false;
  }

  const initialLen = hand.length;
  const [discarded] = hand.splice(index, 1);
  hand.sort((a, b) => a.t34 - b.t34);
  state.hoverLiftProgress.fill(0);

  const isRiichiTile = isDeclaringRiichiNow || (state.riichiDeclared[0] && !state.discards[0].some(d => d.sideways));
  discarded.sideways = isRiichiTile;
  state.discards[0].push(discarded);
  if (state.allDiscardedHistory && state.allDiscardedHistory[0]) {
    state.allDiscardedHistory[0].push(discarded.t34);
  }
  // Official rule: Temporary Furiten (同巡内振聴) clears on your next discard
  if (state.tempFuriten) {
    state.tempFuriten[0] = false;
    state.tempFuritenTile[0] = null;
  }
  if (state.kuikaeForbidden) state.kuikaeForbidden[0] = [];

  document.getElementById('action-call-bar').classList.add('hidden'); hideRiichiWaitPopup();
  syncDomHud();
  requestTableRedraw();

  if (isDeclaringRiichiNow) {
    let bannerDone = false;
    let discardDone = false;
    const finishRiichiDiscard = () => {
      if (!bannerDone || !discardDone || state.roundOver) return;
      setCallEffectLock(false);
      syncDomHud();
      requestTableRedraw();
      resolvePostDiscard(discarded, 0);
    };
    setCallEffectLock(true);
    if (typeof triggerFigurineAction === 'function') triggerFigurineAction('dance', 3840);
    animateRiichiStickDrop(0, () => {
      if (state.roundOver) return;
      scheduleCallFxTimer(() => {
        if (state.roundOver) return;
        playBigMomentBanner(
          'riichi',
          [{ seat: 0, name: PLAYER_NAMES[0] }],
          state.doubleRiichi[0] ? 'ダブル立直' : 'RIICHI',
          { durationMs: 2500, keepLock: true, onComplete: () => { bannerDone = true; finishRiichiDiscard(); } }
        );
      }, 800);
    });
    animateTileDiscard(0, discarded, index, initialLen, isRiichiTile, () => {
      discardDone = true;
      finishRiichiDiscard();
    });
    return;
  }

  animateTileDiscard(0, discarded, index, initialLen, isRiichiTile, () => {
    syncDomHud();
    requestTableRedraw();
    resolvePostDiscard(discarded, 0);
  });
}

function passChankanInterrupt(botSeat) {
  if (state.callEffectLock) return;
  const pending = state.pendingAction;
  state.pendingAction = null;
  document.getElementById('action-call-bar').classList.add('hidden'); hideRiichiWaitPopup();
  if (pending && pending.canRon && pending.tile) {
    markMissedWinFuriten(0, pending.tile.t34);
    const fInfo = getSeatFuritenDetails(0);
    showFuritenToast(
      `Passed 槍槓 ロン on ${pending.tile.kanji} — 振聴 Active`,
      fInfo.summary
    );
    syncDomHud();
  }
  finishBotKan(botSeat);
}

function extractSpecificTileFromHand(handArr, targetT34, preferAka = null) {
  let idx = -1;
  if (preferAka === true) {
    idx = handArr.findIndex(t => t.t34 === targetT34 && t.isAka);
  } else if (preferAka === false) {
    idx = handArr.findIndex(t => t.t34 === targetT34 && !t.isAka);
  }
  if (idx === -1) idx = handArr.findIndex(t => t.t34 === targetT34);
  if (idx === -1) return null;
  return handArr.splice(idx, 1)[0];
}

function checkPlayerInterruptOnDiscard(discardedTile, fromSeat, multiRonBots = []) {
  const playerHand = state.hands[0];
  const canRon = canSeatWin(0, discardedTile, false, false);
  const sameCount = playerHand.filter(t => t.t34 === discardedTile.t34).length;
  const canPon = !state.riichiDeclared[0] && sameCount >= 2 && playerHand.length >= 3 && playerHand.some(t => t.t34 !== discardedTile.t34);
  const canKan = !state.riichiDeclared[0] && sameCount >= 3 && state.kanCount < 4 && playerHand.length >= 4;
  // Chii is strictly allowed ONLY off Kamicha (left player = Seat 3)
  const rawChii = (!state.riichiDeclared[0] && fromSeat === 3 && playerHand.length >= 3)
    ? getChiiOptions(playerHand, discardedTile)
    : [];
  const chiiOptions = rawChii.filter(opt => {
    const forbid = getKuikaeForbiddenT34s('chii', discardedTile.t34, [opt.tA, opt.tB]);
    const temp = playerHand.slice();
    extractTileFromHand(temp, opt.tA);
    extractTileFromHand(temp, opt.tB);
    return temp.some(t => !forbid.includes(t.t34));
  });
  const canChii = chiiOptions.length > 0;

  if (!canRon && !canPon && !canKan && !canChii) return false;

  const windNames = ['東家', `南家 (${PLAYER_NAMES[1]})`, `西家 (${PLAYER_NAMES[2]})`, `北家 (${PLAYER_NAMES[3]})`];
  const actionBar = document.getElementById('action-call-bar');
  const btnSlot = document.getElementById('action-call-buttons');
  const promptEl = document.getElementById('action-call-prompt');

  state.pendingAction = { tile: discardedTile, fromSeat, canRon, multiRonBots };
  promptEl.textContent = multiRonBots.length > 0 && canRon
    ? `${windNames[fromSeat]} discarded ${discardedTile.kanji} (${discardedTile.code})! (${multiRonBots.length + 1}-way Ron)`
    : `${windNames[fromSeat]} discarded ${discardedTile.kanji} (${discardedTile.code})!`;
  btnSlot.innerHTML = '';

  if (canRon) {
    const ronLabel = multiRonBots.length >= 2
      ? `⚡ トリプルロン (${discardedTile.kanji})`
      : multiRonBots.length === 1
      ? `⚡ ダブルロン (${discardedTile.kanji})`
      : `⚡ ロン RON! (${discardedTile.kanji})`;
    btnSlot.innerHTML += `
      <button onclick="executePlayerRon()" class="px-3 py-1 rounded-[2px] bg-emerald-500 text-black font-extrabold text-xs shadow hover:bg-emerald-400">
        ${ronLabel}
      </button>
    `;
  }
  if (canPon) {
    const isFive = discardedTile.t34 === 4 || discardedTile.t34 === 13 || discardedTile.t34 === 22;
    const akaCount = isFive ? playerHand.filter(t => t.t34 === discardedTile.t34 && t.isAka).length : 0;
    const normCount = isFive ? playerHand.filter(t => t.t34 === discardedTile.t34 && !t.isAka).length : 0;
    if (isFive && akaCount >= 1 && normCount >= 2) {
      btnSlot.innerHTML += `
        <button onclick="executePlayerPon(false)" class="px-3 py-1 rounded-[2px] bg-amber-500 text-black font-bold text-xs shadow hover:bg-amber-400">
          📢 ポン PON (${discardedTile.code})
        </button>
        <button onclick="executePlayerPon(true)" class="px-3 py-1 rounded-[2px] bg-rose-500 text-white font-bold text-xs shadow hover:bg-rose-400">
          📢 ポン 赤${discardedTile.code}
        </button>
      `;
    } else {
      btnSlot.innerHTML += `
        <button onclick="executePlayerPon(null)" class="px-3 py-1 rounded-[2px] bg-amber-500 text-black font-bold text-xs shadow hover:bg-amber-400">
          📢 ポン PON (${discardedTile.kanji})
        </button>
      `;
    }
  }
  if (canKan) {
    btnSlot.innerHTML += `
      <button onclick="executePlayerDaiminkan()" class="px-3 py-1 rounded-[2px] bg-amber-600 text-white font-extrabold text-xs shadow hover:bg-amber-500 transition shadow-amber-900/50">
        🀄 大明槓 KAN (${discardedTile.kanji})
      </button>
    `;
  }
  if (canChii) {
    for (const opt of chiiOptions) {
      const fiveTile = [opt.tA, opt.tB].find(t => t === 4 || t === 13 || t === 22);
      const hasBothFive = fiveTile !== undefined
        && playerHand.some(t => t.t34 === fiveTile && t.isAka)
        && playerHand.some(t => t.t34 === fiveTile && !t.isAka);
      if (hasBothFive) {
        const redLabel = opt.label.replace(TILE_META[fiveTile].code, `赤${TILE_META[fiveTile].code}`);
        btnSlot.innerHTML += `
          <button onclick="executePlayerChii(${opt.tA}, ${opt.tB}, false)" class="px-3 py-1 rounded-[2px] bg-sky-400 text-black font-extrabold text-xs shadow hover:bg-sky-300 transition">
            📢 チー (${opt.label})
          </button>
          <button onclick="executePlayerChii(${opt.tA}, ${opt.tB}, true)" class="px-3 py-1 rounded-[2px] bg-rose-400 text-black font-extrabold text-xs shadow hover:bg-rose-300 transition">
            📢 チー (${redLabel})
          </button>
        `;
      } else {
        btnSlot.innerHTML += `
          <button onclick="executePlayerChii(${opt.tA}, ${opt.tB}, null)" class="px-3 py-1 rounded-[2px] bg-sky-400 text-black font-extrabold text-xs shadow hover:bg-sky-300 transition">
            📢 チー CHII (${opt.label} + ${discardedTile.kanji})
          </button>
        `;
      }
    }
  }
  btnSlot.innerHTML += `
    <button onclick="passInterrupt()" class="px-2.5 py-1 rounded-[2px] bg-white/15 text-white font-semibold text-xs hover:bg-white/25">
      Pass
    </button>
  `;

  actionBar.classList.remove('hidden');
  return true;
}

function executePlayerRon() {
  if (state.callEffectLock || !state.pendingAction) return;
  const { tile, fromSeat, isChankan, multiRonBots } = state.pendingAction;
  state.pendingAction = null;
  document.getElementById('action-call-bar').classList.add('hidden'); hideRiichiWaitPopup();
  if (state.multiRonMode && multiRonBots && multiRonBots.length > 0 && !isChankan) {
    state.hands[0].push(tile);
    for (const bs of multiRonBots) {
      state.hands[bs].push(tile);
      setBotSpeech(bs, `"ロン! ${multiRonBots.length >= 2 ? 'トリプルロン' : 'ダブルロン'} on ${tile.kanji}!"`);
    }
    claimMultiRon([0, ...multiRonBots], fromSeat, tile);
    return;
  }
  state.hands[0].push(tile);
  if (isChankan) state.isChankanWin = true;
  claimWin(0, false, fromSeat);
}

function executePlayerPon(useAka = null) {
  if (state.callEffectLock || !state.pendingAction) return;
  const { tile, fromSeat } = state.pendingAction;
  state.discards[fromSeat].pop();
  if (state.discardWasCalled) state.discardWasCalled[fromSeat] = true;
  let m1, m2;
  if (useAka === true) {
    m1 = extractSpecificTileFromHand(state.hands[0], tile.t34, true);
    m2 = extractSpecificTileFromHand(state.hands[0], tile.t34, false);
  } else if (useAka === false) {
    m1 = extractSpecificTileFromHand(state.hands[0], tile.t34, false);
    m2 = extractSpecificTileFromHand(state.hands[0], tile.t34, false);
  } else {
    m1 = extractTileFromHand(state.hands[0], tile.t34);
    m2 = extractTileFromHand(state.hands[0], tile.t34);
  }
  state.melds[0].push({ type: 'pon', fromSeat, tiles: [tile, m1, m2].filter(Boolean) });
  const meldIdx = state.melds[0].length - 1;
  checkAndRecordPao(0, fromSeat);
  state.kuikaeForbidden[0] = getKuikaeForbiddenT34s('pon', tile.t34);
  state.ippatsuEligible = [false, false, false, false];
  state.pendingAction = null;
  state.currentTurn = 0;
  document.getElementById('action-call-bar').classList.add('hidden'); hideRiichiWaitPopup();
  playSmallCallFx(0, 'pon', tile, meldIdx, {
    onComplete: () => {
      if (state.roundOver) return;
      checkPlayerTurnActions();
      syncDomHud();
      requestTableRedraw();
    }
  });
}

function executePlayerChii(tA, tB, useAka = null) {
  if (state.callEffectLock || !state.pendingAction) return;
  const { tile, fromSeat } = state.pendingAction;
  state.discards[fromSeat].pop();
  if (state.discardWasCalled) state.discardWasCalled[fromSeat] = true;
  const isFiveA = (tA === 4 || tA === 13 || tA === 22);
  const isFiveB = (tB === 4 || tB === 13 || tB === 22);
  const tileA = (useAka !== null && isFiveA)
    ? extractSpecificTileFromHand(state.hands[0], tA, useAka)
    : extractTileFromHand(state.hands[0], tA);
  const tileB = (useAka !== null && isFiveB)
    ? extractSpecificTileFromHand(state.hands[0], tB, useAka)
    : extractTileFromHand(state.hands[0], tB);
  state.melds[0].push({ type: 'chii', fromSeat, tiles: [tile, tileA, tileB].filter(Boolean) });
  const meldIdx = state.melds[0].length - 1;
  state.kuikaeForbidden[0] = getKuikaeForbiddenT34s('chii', tile.t34, [tA, tB]);
  state.ippatsuEligible = [false, false, false, false];
  state.pendingAction = null;
  state.currentTurn = 0;
  document.getElementById('action-call-bar').classList.add('hidden'); hideRiichiWaitPopup();
  playSmallCallFx(0, 'chii', tile, meldIdx, {
    onComplete: () => {
      if (state.roundOver) return;
      checkPlayerTurnActions();
      syncDomHud();
      requestTableRedraw();
    }
  });
}

function passInterrupt() {
  if (state.callEffectLock) return;
  const pending = state.pendingAction;
  const fromSeat = pending ? pending.fromSeat : state.currentTurn;
  const discardedTile = pending ? pending.tile : null;
  const multiRonBots = pending && Array.isArray(pending.multiRonBots) ? pending.multiRonBots : [];
  state.pendingAction = null;
  document.getElementById('action-call-bar').classList.add('hidden'); hideRiichiWaitPopup();

  if (pending && pending.canRon && discardedTile) {
    markMissedWinFuriten(0, discardedTile.t34);
    const fInfo = getSeatFuritenDetails(0);
    showFuritenToast(
      `Passed ロン on ${discardedTile.kanji} (${discardedTile.code}) — 振聴 Active`,
      fInfo.summary
    );
    syncDomHud();
  }

  // If Multiple Ron is active and bots also had Ron, those bots still claim Ron!
  if (state.multiRonMode && discardedTile && multiRonBots.length > 0) {
    for (const bs of multiRonBots) {
      state.hands[bs].push(discardedTile);
      setBotSpeech(bs, `"ロン! ${multiRonBots.length >= 2 ? 'ダブルロン' : 'RON'} on ${discardedTile.kanji}!"`);
    }
    if (multiRonBots.length === 1) {
      claimWin(multiRonBots[0], false, fromSeat);
    } else {
      claimMultiRon(multiRonBots, fromSeat, discardedTile);
    }
    return;
  }

  // If Player passed on a discard, check if next AI seat wants to Chii before advancing turn!
  const nextSeat = (fromSeat + 1) % 4;
  if (discardedTile && nextSeat !== 0 && tryBotChii(nextSeat, discardedTile, fromSeat)) {
    return;
  }
  advanceAfterBotDiscard(fromSeat);
}

function advanceAfterBotDiscard(seat) {
  const next = (seat + 1) % 4;
  state.currentTurn = next;
  if (next === 0) {
    scheduleBotTimer(() => {
      if (state.roundOver || state.currentTurn !== 0) return;
      if (drawQueue.length === 0 || state.wallRemainingCount <= 0) {
        triggerRyuukyoku();
        return;
      }
      const drawn = popFromLiveWall();
      state.hands[0].push(drawn);
      syncDomHud();
      requestTableRedraw();

      const shanten = calcShanten(tilesToCounts(state.hands[0]), state.melds[0].length);

      animateTileDraw(0, drawn, () => {
      if (state.roundOver || state.currentTurn !== 0) return;

      if (state.riichiDeclared[0]) {
        const canAnkanNow = drawn && typeof canRiichiAnkan === 'function' && canRiichiAnkan(state.hands[0], state.melds[0].length, drawn.t34);
        if (shanten === -1 || canAnkanNow) {
          // Winning tile or legal closed Kan drawn in Riichi -> Prompt player!
          checkPlayerTurnActions();
          syncDomHud();
          requestTableRedraw();
          return;
        } else {
          // Non-winning tile drawn in Riichi -> Auto-Tsumogiri after brief visible pause
          syncDomHud();
          requestTableRedraw();
          const el = document.getElementById('hud-hover-raycast');
          if (el) {
            el.innerHTML = `🔒 <strong>立直 RIICHI</strong> → Auto-discarding drawn <strong>${drawn.kanji} (${drawn.code})</strong>...`;
          }
          setTimeout(() => {
            if (state.currentTurn === 0 && !state.roundOver && state.riichiDeclared[0]) {
              onPlayerDiscard(state.hands[0].length - 1);
            }
          }, 350);
          return;
        }
      }

        checkPlayerTurnActions();
        syncDomHud();
        requestTableRedraw();
      });
    }, BOT_TURN_GAP_MS);
  } else {
    scheduleBotTimer(runBotTurn, BOT_TURN_GAP_MS);
  }
}

function canDeclareKyuushuKyuuhai(seat) {
  if (!state.discards || !state.melds || !state.hands) return false;
  if ((state.discards[seat] || []).length > 0) return false;
  if (!state.melds.every(m => m.length === 0)) return false;
  const hand = state.hands[seat] || [];
  if (hand.length !== 14) return false;
  const uniqueTerms = new Set(hand.filter(t => t.term).map(t => t.t34));
  return uniqueTerms.size >= 9;
}

function executeKyuushuKyuuhai() {
  if (state.callEffectLock || state.roundOver || state.currentTurn !== 0 || !canDeclareKyuushuKyuuhai(0)) return;
  triggerAbortiveDraw('九種九牌', 'Kyuushu Kyuuhai', '9+ unique terminals/honors on opening draw — player declared abortive draw.');
}

function triggerAbortiveDraw(jpTitle, enTitle, detail) {
  if (state.roundOver) return;
  state.roundOver = true;
  document.getElementById('action-call-bar').classList.add('hidden');
  hideRiichiWaitPopup();

  const oldDealer = state.dealerSeat || 0;
  const startScores = state.handStartScores ? state.handStartScores.slice() : state.scores.slice();
  const netDeltas = [0, 1, 2, 3].map(s => state.scores[s] - startScores[s]);

  // Abortive draw: no Bappu exchange, dealer retains seat, Honba increments, Riichi sticks carry over
  state.honbaCount = (state.honbaCount || 0) + 1;

  const badgeEl = document.getElementById('result-badge');
  badgeEl.textContent = '途中流局 ABORTIVE DRAW';
  badgeEl.className = 'text-xs font-bold uppercase px-2 py-0.5 rounded-[2px] bg-amber-500 text-black';
  document.getElementById('result-title').textContent = `${jpTitle} (${enTitle}) • 連荘 RENCHAN (Dealer Stays)`;
  document.getElementById('result-tier').textContent = 'Abortive Draw';

  const ptsEl = document.getElementById('result-points');
  ptsEl.textContent = '±0点';
  ptsEl.className = 'text-xl font-mono font-extrabold text-zinc-300';

  const playerAllTiles = [...state.hands[0], ...state.melds[0].flatMap(m => m.tiles)];
  document.getElementById('result-winning-tiles').innerHTML = playerAllTiles.map(t => renderPhotoTile2D(t, 'sm')).join('');

  const statusTags = [0, 1, 2, 3].map(s =>
    state.riichiDeclared[s] ? `<span class="px-1 py-0.2 rounded-[2px] bg-rose-600 text-white text-[9px] font-bold">立直</span>` : ''
  );
  const standingsEl = document.getElementById('result-scores-standings');
  if (standingsEl) standingsEl.innerHTML = renderStandingsHTML(oldDealer, netDeltas, statusTags);

  document.getElementById('result-yaku-list').innerHTML = `
    <div class="py-1.5 px-2 rounded-[2px] bg-white/5 text-amber-200 font-semibold">${detail}</div>
  `;
  document.getElementById('result-fu-breakdown').innerHTML = `
    <div class="font-bold text-amber-300 mb-0.5">途中流局規定 (Abortive Draw Rules):</div>
    <div>▸ No score or Noten Bappu transfer occurs.</div>
    <div>▸ Dealer retains seat; Honba incremented to <strong>${state.honbaCount} 本場</strong>.</div>
    <div>▸ Riichi pot (<strong>${(state.riichiSticks || 0) * 1000}点</strong>) carries over to the next hand.</div>
  `;

  syncDomHud();
  requestTableRedraw();

  const toast = document.getElementById('ceremony-toast');
  if (toast) {
    toast.innerHTML = `<div class="flex items-center gap-2.5"><span class="text-xl">🔄</span><div><div class="text-xs font-extrabold text-amber-300 uppercase">${jpTitle} • ${enTitle}</div><div class="text-[11px] text-zinc-200">${detail}</div></div></div>`;
    toast.classList.remove('hidden');
  }
  dealCeremonyTimers.push(setTimeout(() => {
    if (toast) toast.classList.add('hidden');
    document.getElementById('round-result-modal').classList.remove('hidden');
  }, 1100));
}

function checkPlayerTurnActions() {
  const hand = state.hands[0];
  const openCount = state.melds[0].length;
  const shanten = calcShanten(tilesToCounts(hand), openCount);
  const actionBar = document.getElementById('action-call-bar');
  const btnSlot = document.getElementById('action-call-buttons');
  const promptEl = document.getElementById('action-call-prompt');
  btnSlot.innerHTML = '';

  let hasAction = false;
  let addedRiichiPass = false;

  // 0. Kyuushu Kyuuhai (九種九牌 — Abortive Draw on 9+ unique terminals/honors on turn 1)
  if (!state.riichiPending && canDeclareKyuushuKyuuhai(0)) {
    hasAction = true;
    promptEl.innerHTML = `🔄 <strong>九種九牌:</strong> 9+ unique terminals/honors — Abort Draw available.`;
    btnSlot.innerHTML += `
      <button onclick="executeKyuushuKyuuhai()" class="px-3 py-1 rounded-[2px] bg-amber-500 text-black font-extrabold text-xs hover:bg-amber-400 transition">
        🔄 九種九牌 ABORT DRAW
      </button>
    `;
  }

  // 1. Tsumo Win (-1 Shanten)
  if (shanten === -1 && canSeatWin(0, null, true, false)) {
    hasAction = true;
    const winTile = hand[hand.length - 1];
    promptEl.innerHTML = `🏆 <strong class="text-emerald-400">TSUMO WIN!</strong> Completed on <strong>${winTile ? winTile.kanji : ''}</strong>!`;
    btnSlot.innerHTML += `
      <button onclick="claimWin(0, true)" class="px-4 py-1.5 rounded-[2px] bg-emerald-500 text-black font-extrabold text-xs shadow hover:bg-emerald-400 transition animate-pulse">
        🏆 ツモ TSUMO (WIN!)
      </button>
    `;
    if (state.riichiDeclared[0]) {
      addedRiichiPass = true;
      btnSlot.innerHTML += `
        <button onclick="passRiichiTsumo()" class="px-3 py-1 rounded-[2px] bg-white/15 text-white font-semibold text-xs hover:bg-white/25">
          Pass
        </button>
      `;
    }
  }

  // 2. Kan Opportunities on Turn (Ankan & Kakan)
  if (hand.length % 3 === 2 && !state.riichiPending && state.kanCount < 4) {
    // Ankan (Closed Kan: 4 matching tiles in hand; allowed in Riichi only when waits & decompositions are unchanged)
    const tCounts = tilesToCounts(hand);
    let addedRiichiAnkan = false;
    for (let t = 0; t < 34; t++) {
      if (tCounts[t] === 4) {
        const legalInRiichi = !state.riichiDeclared[0] || (typeof canRiichiAnkan === 'function' && canRiichiAnkan(hand, openCount, t));
        if (legalInRiichi) {
          hasAction = true;
          if (state.riichiDeclared[0]) {
            addedRiichiAnkan = true;
            promptEl.innerHTML = `🀄 <strong>立直 暗槓:</strong> Legal closed Kan available on <strong>${TILE_META[t].kanji}</strong>!`;
          }
          const meta = TILE_META[t];
          btnSlot.innerHTML += `
            <button onclick="executePlayerAnkan(${t})" class="px-3 py-1 rounded-[2px] bg-amber-600 text-white font-extrabold text-xs shadow hover:bg-amber-500 transition shadow-amber-900/50">
              🀄 暗槓 ANKAN (${meta.kanji})
            </button>
          `;
        }
      }
    }
    if (addedRiichiAnkan && !addedRiichiPass) {
      btnSlot.innerHTML += `
        <button onclick="passRiichiTsumo()" class="px-3 py-1 rounded-[2px] bg-white/15 text-white font-semibold text-xs hover:bg-white/25">
          Pass
        </button>
      `;
    }

    // Kakan / Shouminkan (Added Kan on an existing open Pon)
    if (!state.riichiDeclared[0]) {
      for (const m of state.melds[0]) {
        if (m.type === 'pon') {
          const ponT34 = m.tiles[0].t34;
          if (hand.some(t => t.t34 === ponT34)) {
            hasAction = true;
            const meta = TILE_META[ponT34];
            btnSlot.innerHTML += `
              <button onclick="executePlayerKakan(${ponT34})" class="px-3 py-1 rounded-[2px] bg-amber-500 text-black font-extrabold text-xs shadow hover:bg-amber-400 transition shadow-amber-800/40">
                🀄 加槓 KAKAN (${meta.kanji})
              </button>
            `;
          }
        }
      }
    }
  }

  // 3. Riichi Declaration Flow (Requires closed hand, 1000+ pts, >= 4 live wall tiles, and viable Tenpai cuts)
  if (!state.riichiDeclared[0] && openCount === 0 && state.scores[0] >= 1000 && state.wallRemainingCount >= 4 && !state.riichiPending) {
    const viable = getViableRiichiDiscards(hand, 0);
    if (viable.length > 0) {
      hasAction = true;
      promptEl.innerHTML = `🔥 <strong>Tenpai Ready!</strong> Declare 立直?`;
      btnSlot.innerHTML += `
        <button onclick="initiatePlayerRiichi()" class="px-4 py-1.5 rounded-[2px] bg-rose-600 text-white font-extrabold text-xs shadow hover:bg-rose-500 transition shadow-rose-900/50">
          🔥 立直 DECLARE RIICHI (-1,000)
        </button>
      `;
    }
  } else if (state.riichiPending) {
    hasAction = true;
    const viable = getViableRiichiDiscards(hand, 0);
    const viableNames = viable.map(v => `<span class="text-amber-300 font-bold">${v.tile.kanji}</span>`).join(', ');
    promptEl.innerHTML = `🔥 <strong>Select Riichi Discard:</strong> Click one of the highlighted Tenpai cuts (${viableNames})`;
    btnSlot.innerHTML += `
      <button onclick="cancelPlayerRiichi()" class="px-3 py-1 rounded-[2px] bg-zinc-700 text-zinc-200 font-semibold text-xs hover:bg-zinc-600">
        Cancel
      </button>
    `;
  }

  actionBar.classList.toggle('hidden', !hasAction);
}

function initiatePlayerRiichi() {
  if (state.callEffectLock || state.riichiDeclared[0]) return;
  state.riichiPending = true;
  audioEngine.play('clack', 0.6);
  state.currentTurn = 0;
  checkPlayerTurnActions();
  syncDomHud();
  requestTableRedraw();
}

function cancelPlayerRiichi() {
  if (state.callEffectLock) return;
  state.riichiPending = false;
  hideRiichiWaitPopup();
  state.currentTurn = 0;
  checkPlayerTurnActions();
  syncDomHud();
  requestTableRedraw();
}

function passRiichiTsumo() {
  if (state.callEffectLock) return;
  document.getElementById('action-call-bar').classList.add('hidden'); hideRiichiWaitPopup();
  if (state.riichiDeclared[0]) {
    onPlayerDiscard(state.hands[0].length - 1);
  }
}

function renderStandingsHTML(oldDealer, deltas, statusTags = null) {
  const winds = ['東家', '南家', '西家', '北家'];
  const pNames = PLAYER_NAMES;
  let html = `<div class="text-[11px] font-bold text-emerald-400 uppercase tracking-wider mb-1">📊 Round Point Standings &amp; Deltas</div>`;
  for (let s = 0; s < 4; s++) {
    const w = winds[(s - oldDealer + 4) % 4];
    const isDealer = (s === oldDealer);
    const d = deltas[s] || 0;
    const dStr = d > 0 ? `+${d.toLocaleString()}` : d < 0 ? `${d.toLocaleString()}` : '±0';
    const dColor = d > 0 ? 'text-emerald-400' : d < 0 ? 'text-rose-400' : 'text-zinc-400';
    const badge = statusTags && statusTags[s] ? statusTags[s] : '';
    html += `
      <div class="flex items-center justify-between py-1 px-2 rounded-[2px] bg-white/5 border ${s === 0 ? 'border-emerald-500/40' : 'border-white/5'}">
        <div class="flex items-center gap-1.5">
          <span class="px-1.5 py-0.5 rounded-[2px] ${isDealer ? 'bg-amber-500 text-black font-black' : 'bg-zinc-800 text-zinc-300 font-bold'} text-[10px]">${w}${isDealer ? '·親' : ''}</span>
          <span class="font-bold ${s === 0 ? 'text-amber-300' : 'text-white'}">${pNames[s]}</span>
          ${badge}
        </div>
        <div class="flex items-center gap-2.5 font-mono">
          <span class="text-zinc-200 font-bold">${state.scores[s].toLocaleString()}点</span>
          <span class="font-extrabold ${dColor} min-w-[58px] text-right">(${dStr})</span>
        </div>
      </div>
    `;
  }
  return html;
}

function triggerRyuukyoku() {
  if (state.roundOver) return;
  state.roundOver = true;
  document.getElementById('action-call-bar').classList.add('hidden');
  hideRiichiWaitPopup();

  const oldDealer = state.dealerSeat || 0;
  const startScores = state.handStartScores ? state.handStartScores.slice() : state.scores.slice();

  // Check Nagashi Mangan (流し満貫): all discards are terminals/honors and NONE were called
  const nagashiSeats = [0, 1, 2, 3].filter(s => {
    const dList = state.discards[s] || [];
    const wasCalled = !!(state.discardWasCalled && state.discardWasCalled[s]);
    return dList.length > 0 && !wasCalled && dList.every(d => d.term);
  });

  // Determine Tenpai (shanten <= 0) for each seat
  const isTenpai = [0, 1, 2, 3].map(s => {
    const sh = calcShanten(tilesToCounts(state.hands[s]), state.melds[s].length);
    return sh <= 0;
  });
  const tenpaiCount = isTenpai.filter(Boolean).length;

  const bappuDelta = [0, 0, 0, 0];
  if (nagashiSeats.length > 0) {
    // Nagashi Mangan replaces Noten Bappu with Mangan Tsumo payouts
    for (const ns of nagashiSeats) {
      const isDealerNs = (ns === oldDealer);
      let gain = 0;
      for (let s = 0; s < 4; s++) {
        if (s === ns) continue;
        const loss = (isDealerNs || s === oldDealer) ? 4000 : 2000;
        state.scores[s] -= loss;
        bappuDelta[s] -= loss;
        gain += loss;
      }
      state.scores[ns] += gain;
      bappuDelta[ns] += gain;
    }
  } else if (tenpaiCount > 0 && tenpaiCount < 4) {
    // Official Noten Bappu (ノーテン罰符: 3,000 points total exchanged between Noten and Tenpai)
    const gainPerTenpai = 3000 / tenpaiCount;
    const lossPerNoten = -3000 / (4 - tenpaiCount);
    for (let s = 0; s < 4; s++) {
      bappuDelta[s] = isTenpai[s] ? gainPerTenpai : lossPerNoten;
      state.scores[s] += bappuDelta[s];
    }
  }

  // Total net score change for the round (including any -1,000 Riichi deposits)
  const netDeltas = [0, 1, 2, 3].map(s => state.scores[s] - startScores[s]);

  // Dealer Rotation on Ryuukyoku:
  // Honba always increments by +1 on a draw. Dealer stays if Tenpai, rotates if Noten!
  state.honbaCount = (state.honbaCount || 0) + 1;
  const dealerTenpai = isTenpai[oldDealer];
  if (!dealerTenpai) {
    state.dealerSeat = (oldDealer + 1) % 4;
    state.subRound++;
    if (state.subRound > 4) {
      state.subRound = 1;
      state.roundWind = (state.roundWind === '東') ? '南' : '東';
    }
  }

  const outcomeText = dealerTenpai
    ? '連荘 RENCHAN (Dealer Tenpai — Stays)'
    : '親流れ OYA-NAGARE (Dealer Noten — Rotates)';

  const badgeEl = document.getElementById('result-badge');
  badgeEl.textContent = nagashiSeats.length > 0 ? '流し満貫 NAGASHI MANGAN' : '流局 RYUUKYOKU (DRAW)';
  badgeEl.className = 'text-xs font-bold uppercase px-2 py-0.5 rounded-[2px] bg-amber-500 text-black';

  document.getElementById('result-title').textContent = nagashiSeats.length > 0
    ? `Nagashi Mangan (${nagashiSeats.map(s => PLAYER_NAMES[s]).join(', ')}) • ${outcomeText}`
    : `Exhaustive Draw (荒牌平局) • ${outcomeText}`;
  document.getElementById('result-tier').textContent = `${tenpaiCount} 聴牌 Tenpai / ${4 - tenpaiCount} 不聴 Noten`;

  const pDelta = netDeltas[0];
  const pDeltaStr = pDelta > 0 ? `+${pDelta.toLocaleString()}点` : pDelta < 0 ? `${pDelta.toLocaleString()}点` : '±0点';
  const ptsEl = document.getElementById('result-points');
  ptsEl.textContent = pDeltaStr;
  ptsEl.className = `text-xl font-mono font-extrabold ${pDelta > 0 ? 'text-emerald-400' : pDelta < 0 ? 'text-rose-400' : 'text-zinc-300'}`;

  const fuDetEl = document.getElementById('result-fu-detail');
  if (fuDetEl) fuDetEl.textContent = (tenpaiCount > 0 && tenpaiCount < 4) ? 'ノーテン罰符 (3,000 pt Bappu Pool)' : 'ノーテン罰符なし (No Bappu Transfer)';

  // Show Player's final hand in the top tile box
  const playerAllTiles = [...state.hands[0], ...state.melds[0].flatMap(m => m.tiles)];
  document.getElementById('result-winning-tiles').innerHTML = playerAllTiles.map(t => renderPhotoTile2D(t, 'sm')).join('');

  const statusTags = [0, 1, 2, 3].map(s => {
    const riichiTag = state.riichiDeclared[s] ? `<span class="px-1 py-0.2 rounded-[2px] bg-rose-600 text-white text-[9px] font-bold">立直</span>` : '';
    const tpTag = isTenpai[s]
      ? `<span class="px-1.5 py-0.2 rounded-[2px] bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-bold">聴牌 TENPAI</span>`
      : `<span class="px-1.5 py-0.2 rounded-[2px] bg-zinc-800 text-zinc-400 text-[10px] font-semibold">不聴 NOTEN</span>`;
    return `${tpTag}${riichiTag}`;
  });

  const standingsEl = document.getElementById('result-scores-standings');
  if (standingsEl) {
    standingsEl.innerHTML = renderStandingsHTML(oldDealer, netDeltas, statusTags);
  }

  const pNames = PLAYER_NAMES;
  document.getElementById('result-yaku-list').innerHTML = [0, 1, 2, 3].map(s => {
    const bDelta = bappuDelta[s];
    const bStr = bDelta > 0 ? `+${bDelta.toLocaleString()}` : bDelta < 0 ? `${bDelta.toLocaleString()}` : '0';
    const rNote = state.riichiDeclared[s] ? ' (立直 -1,000 stick)' : '';
    return `
      <div class="flex items-center justify-between py-1 px-2 rounded-[2px] bg-white/5">
        <span>${pNames[s]} — ${isTenpai[s] ? '聴牌 Tenpai (Ready Hand)' : '不聴 Noten (Unready)'}${rNote}</span>
        <span class="font-mono font-bold ${bDelta > 0 ? 'text-emerald-300' : bDelta < 0 ? 'text-rose-300' : 'text-zinc-400'}">Bappu: ${bStr}</span>
      </div>
    `;
  }).join('');

  document.getElementById('result-fu-breakdown').innerHTML = `
    <div class="font-bold text-amber-300 mb-0.5">流局規定 (Exhaustive Draw Rules):</div>
    <div>▸ Live wall exhausted (70 tiles drawn; 14-tile King's Wall preserved).</div>
    <div>▸ Noten Bappu: 3,000 pts total paid from Noten players to Tenpai players.</div>
    <div>▸ Honba incremented to <strong>${state.honbaCount} 本場</strong>; Riichi pot (<strong>${(state.riichiSticks || 0) * 1000} pts</strong>) carries over.</div>
  `;

  syncDomHud();
  requestTableRedraw();

  const tenpaiSeats = [0, 1, 2, 3].filter(s => isTenpai[s]);
  const tenpaiNames = tenpaiSeats.map(s => pNames[s]).join(', ') || 'None (All Noten)';
  animateHandsFallForward(
    tenpaiSeats,
    `<div class="flex items-center gap-2.5"><span class="text-xl">🀄</span><div><div class="text-xs font-extrabold text-amber-300 uppercase">流局 Ryuukyoku • Tenpai Hands Revealed (倒牌)</div><div class="text-[11px] text-emerald-200">Tenpai: <strong>${tenpaiNames}</strong></div></div></div>`,
    () => {
      document.getElementById('round-result-modal').classList.remove('hidden');
    }
  );
}

function animateHandsFallForward(seatsToReveal, bannerHtml, onComplete, revealUraDora = false) {
  if (!state.handRevealProgress) state.handRevealProgress = [0, 0, 0, 0];
  const toast = document.getElementById('ceremony-toast');
  if (toast && bannerHtml) {
    toast.innerHTML = bannerHtml;
    toast.classList.remove('hidden');
  }
  if (seatsToReveal && seatsToReveal.length > 0) {
    audioEngine.play('clack', 0.9);
    tweenGroup.add({
      duration: 420,
      onUpdate: (s) => {
        const p = Math.min(1, s);
        for (const seat of seatsToReveal) {
          state.handRevealProgress[seat] = p;
        }
      }
    });
  }
  if (revealUraDora) {
    dealCeremonyTimers.push(setTimeout(() => {
      audioEngine.play('clack', 0.85);
      tweenGroup.add({
        duration: 380,
        onUpdate: (s) => {
          state.uraRevealProgress = Math.min(1, s);
        }
      });
    }, 320));
  }
  dealCeremonyTimers.push(setTimeout(() => {
    if (toast) toast.classList.add('hidden');
    if (onComplete) onComplete();
  }, revealUraDora ? 1350 : 1150));
}

function claimWin(winnerSeat, isTsumo, loserSeat = 1) {
  if (state.roundOver) return;
  state.roundOver = true;
  const bar = document.getElementById('action-call-bar');
  if (bar) bar.classList.add('hidden');
  hideRiichiWaitPopup();
  const oldDealer = state.dealerSeat || 0;
  const startScores = state.handStartScores ? state.handStartScores.slice() : state.scores.slice();
  const allTiles = [...state.hands[winnerSeat]];
  for (const m of state.melds[winnerSeat]) allTiles.push(...m.tiles);

  // Execute full Han & Fu evaluator with situational Yaku context
  const roundWind34 = (state.roundWind === '南') ? 28 : 27;
  const seatWind34 = 27 + ((winnerSeat - oldDealer + 4) % 4);
  const noCallsOnTable = state.melds.every(m => m.length === 0);
  const noDiscardsYet = (state.discards[winnerSeat] || []).length === 0;
  const extraCtx = {
    isIppatsu: !!(state.ippatsuEligible && state.ippatsuEligible[winnerSeat]),
    isDoubleRiichi: !!(state.doubleRiichi && state.doubleRiichi[winnerSeat]),
    isRinshan: !!(isTsumo && state.isRinshanDraw),
    isHaitei: !!(isTsumo && state.wallRemainingCount === 0 && !state.isRinshanDraw),
    isHoutei: !!(!isTsumo && state.wallRemainingCount === 0),
    isChankan: !!(!isTsumo && state.isChankanWin),
    isFirstTurnNoCalls: !!(isTsumo && noCallsOnTable && noDiscardsYet)
  };
  const wasChankan = extraCtx.isChankan;
  state.isChankanWin = false;
  const evalRes = evaluateWinningHand(
    allTiles,
    isTsumo,
    state.riichiDeclared[winnerSeat],
    allTiles[allTiles.length - 1],
    roundWind34,
    seatWind34,
    winnerSeat,
    extraCtx
  );

  const honbaBonus = (state.honbaCount || 0) * 300;
  const honbaEach = (state.honbaCount || 0) * 100;
  let totalFromLosers = 0;
  let paoNote = '';
  const seatPao = state.pao && state.pao[winnerSeat];
  const paoMatches = !!(seatPao && evalRes.yakuList && evalRes.yakuList.some(y => y.name.includes(seatPao.yakuman)));

  if (isTsumo) {
    if (paoMatches) {
      // Pao on Tsumo: liable player pays the entire Yakuman + Honba alone
      totalFromLosers = evalRes.totalPoints + honbaBonus;
      state.scores[seatPao.liableSeat] -= totalFromLosers;
      paoNote = `⚠️ 責任払い Pao (${seatPao.yakuman}): ${PLAYER_NAMES[seatPao.liableSeat]} pays full amount alone.`;
    } else {
      const isDealerWinTsumo = (winnerSeat === oldDealer);
      for (let s = 0; s < 4; s++) {
        if (s === winnerSeat) continue;
        const pay = (isDealerWinTsumo || s === oldDealer)
          ? evalRes.tsumoDealerPay
          : evalRes.tsumoNonDealerPay;
        const loss = pay + honbaEach;
        state.scores[s] -= loss;
        totalFromLosers += loss;
      }
    }
  } else {
    if (paoMatches && loserSeat !== seatPao.liableSeat) {
      // Pao on Ron (different discarder): split base Yakuman 50/50, loser pays Honba
      const half = Math.floor(evalRes.totalPoints / 2);
      const otherHalf = evalRes.totalPoints - half;
      state.scores[seatPao.liableSeat] -= half;
      state.scores[loserSeat] -= (otherHalf + honbaBonus);
      totalFromLosers = evalRes.totalPoints + honbaBonus;
      paoNote = `⚠️ 責任払い Pao (${seatPao.yakuman}): ${PLAYER_NAMES[seatPao.liableSeat]} (${half.toLocaleString()}点) & ${PLAYER_NAMES[loserSeat]} (${(otherHalf + honbaBonus).toLocaleString()}点) split payment.`;
    } else {
      totalFromLosers = evalRes.totalPoints + honbaBonus;
      state.scores[loserSeat] -= totalFromLosers;
    }
  }
  const gain = totalFromLosers + state.riichiSticks * 1000;
  state.scores[winnerSeat] += gain;
  state.riichiSticks = 0;

  const netDeltas = [0, 1, 2, 3].map(s => state.scores[s] - startScores[s]);

  // Authentic Japanese Riichi Dealer Rotation:
  // If dealer won (Renchan / 連荘): Dealer retains seat, honba increments!
  // If dealer lost (Oya-nagare / 親流れ): Dealer rotates counter-clockwise (s+1)%4, honba resets!
  const isDealerWin = (winnerSeat === oldDealer);
  if (isDealerWin) {
    state.honbaCount++;
  } else {
    state.dealerSeat = (oldDealer + 1) % 4;
    state.subRound++;
    if (state.subRound > 4) {
      state.subRound = 1;
      state.roundWind = (state.roundWind === '東') ? '南' : '東';
    }
    state.honbaCount = 0;
  }

  const winds = ['東家', '南家', '西家', '北家'];
  const pNames = PLAYER_NAMES;
  const winnerWind = winds[(winnerSeat - oldDealer + 4) % 4];
  const outcomeText = isDealerWin ? '連荘 RENCHAN (Dealer Stays)' : '親流れ OYA-NAGARE (Dealer Rotates)';

  const badgeEl = document.getElementById('result-badge');
  badgeEl.textContent = isTsumo ? 'ツモ和了 TSUMO' : 'ロン和了 RON';
  badgeEl.className = 'text-xs font-bold uppercase px-2 py-0.5 rounded-[2px] bg-emerald-500 text-black';

  document.getElementById('result-title').textContent = `${winnerWind} (${pNames[winnerSeat]}) Won! • ${outcomeText}`;
  document.getElementById('result-tier').textContent = evalRes.tier;
  const ptsEl = document.getElementById('result-points');
  ptsEl.textContent = `+${gain.toLocaleString()}点`;
  ptsEl.className = 'text-xl font-mono font-extrabold text-emerald-400';
  document.getElementById('result-winning-tiles').innerHTML = allTiles.map(t => renderPhotoTile2D(t, 'sm')).join('');

  const winStatusTags = [0, 1, 2, 3].map(s => {
    if (s === winnerSeat) return `<span class="px-1.5 py-0.2 rounded-[2px] bg-emerald-500 text-black text-[10px] font-extrabold">${isTsumo ? 'ツモ WIN' : 'ロン WIN'}</span>`;
    if (!isTsumo && s === loserSeat) return `<span class="px-1.5 py-0.2 rounded-[2px] bg-rose-500/25 border border-rose-500/50 text-rose-300 text-[10px] font-bold">放銃 Deal-in</span>`;
    return '';
  });
  const standingsEl = document.getElementById('result-scores-standings');
  if (standingsEl) {
    standingsEl.innerHTML = renderStandingsHTML(oldDealer, netDeltas, winStatusTags);
  }
  document.getElementById('result-yaku-list').innerHTML = evalRes.yakuList.map(y => `
    <div class="flex items-center justify-between py-1 px-2 rounded-[2px] bg-white/5">
      <span>${y.name}</span>
      <span class="font-mono font-bold text-amber-300">+${y.han} 翻</span>
    </div>
  `).join('');
  document.getElementById('result-fu-breakdown').innerHTML = `
    ${paoNote ? `<div class="font-bold text-amber-300 mb-1">${paoNote}</div>` : ''}
    <div class="font-bold text-emerald-400 mb-0.5">符計算詳細 (Fu Calculation Breakdown):</div>
    ${evalRes.fuBreakdown.map(f => `<div>▸ ${f}</div>`).join('')}
  `;

  syncDomHud();
  requestTableRedraw();

  const revealsUraDora = !!state.riichiDeclared[winnerSeat];
  const bannerKind = isTsumo ? 'tsumo' : 'ron';
  const bannerSub = wasChankan ? '槍槓 CHANKAN' : evalRes.tier;
  const handFallDelayMs = revealsUraDora ? 700 : 420;

  if (typeof setCallEffectLock === 'function') setCallEffectLock(true);
  if (typeof triggerFigurineAction === 'function') triggerFigurineAction('dance', handFallDelayMs + 800 + 2500);
  animateHandsFallForward([winnerSeat], null, null, revealsUraDora);

  scheduleCallFxTimer(() => {
    if (!state.roundOver) return;
    if (typeof playBigMomentBanner === 'function') {
      playBigMomentBanner(
        bannerKind,
        [{ seat: winnerSeat, name: pNames[winnerSeat] }],
        bannerSub,
        {
          durationMs: 2500,
          keepLock: false,
          onComplete: () => {
            if (!state.roundOver) return;
            document.getElementById('round-result-modal').classList.remove('hidden');
          }
        }
      );
    } else {
      if (typeof setCallEffectLock === 'function') setCallEffectLock(false);
      document.getElementById('round-result-modal').classList.remove('hidden');
    }
  }, handFallDelayMs + 800);
}

function claimMultiRon(winnerSeats, loserSeat, winTile) {
  if (state.roundOver) return;
  state.roundOver = true;
  const bar = document.getElementById('action-call-bar');
  if (bar) bar.classList.add('hidden');
  hideRiichiWaitPopup();
  const oldDealer = state.dealerSeat || 0;
  const startScores = state.handStartScores ? state.handStartScores.slice() : state.scores.slice();

  // Order winners counter-clockwise starting from loserSeat (head-bump order for Honba & Riichi pot)
  const ordered = winnerSeats.slice().sort((a, b) => ((a - loserSeat + 4) % 4) - ((b - loserSeat + 4) % 4));
  const roundWind34 = (state.roundWind === '南') ? 28 : 27;
  const honbaBonus = (state.honbaCount || 0) * 300;
  const potBonus = (state.riichiSticks || 0) * 1000;
  state.riichiSticks = 0;

  const winnerSummaries = [];
  const paoNotes = [];
  for (let i = 0; i < ordered.length; i++) {
    const ws = ordered[i];
    const allTiles = [...state.hands[ws]];
    for (const m of state.melds[ws]) allTiles.push(...m.tiles);
    const seatWind34 = 27 + ((ws - oldDealer + 4) % 4);
    const evalRes = evaluateWinningHand(
      allTiles,
      false,
      state.riichiDeclared[ws],
      winTile || allTiles[allTiles.length - 1],
      roundWind34,
      seatWind34,
      ws,
      {
        isIppatsu: !!(state.ippatsuEligible && state.ippatsuEligible[ws]),
        isDoubleRiichi: !!(state.doubleRiichi && state.doubleRiichi[ws]),
        isHoutei: state.wallRemainingCount === 0
      }
    );

    const wHonba = (i === 0) ? honbaBonus : 0;
    const wPot = (i === 0) ? potBonus : 0;
    const seatPao = state.pao && state.pao[ws];
    const paoMatches = !!(seatPao && evalRes.yakuList && evalRes.yakuList.some(y => y.name.includes(seatPao.yakuman)));
    if (paoMatches && loserSeat !== seatPao.liableSeat) {
      const half = Math.floor(evalRes.totalPoints / 2);
      const otherHalf = evalRes.totalPoints - half;
      state.scores[seatPao.liableSeat] -= half;
      state.scores[loserSeat] -= (otherHalf + wHonba);
      paoNotes.push(`⚠️ 責任払い Pao (${seatPao.yakuman}): ${PLAYER_NAMES[seatPao.liableSeat]} (${half.toLocaleString()}点) & ${PLAYER_NAMES[loserSeat]} (${(otherHalf + wHonba).toLocaleString()}点) split.`);
    } else {
      state.scores[loserSeat] -= (evalRes.totalPoints + wHonba);
    }
    const gain = evalRes.totalPoints + wHonba + wPot;
    state.scores[ws] += gain;
    winnerSummaries.push({ seat: ws, allTiles, evalRes, gain });
  }

  const netDeltas = [0, 1, 2, 3].map(s => state.scores[s] - startScores[s]);
  const dealerWon = ordered.includes(oldDealer);
  if (dealerWon) {
    state.honbaCount++;
  } else {
    state.dealerSeat = (oldDealer + 1) % 4;
    state.subRound++;
    if (state.subRound > 4) {
      state.subRound = 1;
      state.roundWind = (state.roundWind === '東') ? '南' : '東';
    }
    state.honbaCount = 0;
  }

  const isTriple = ordered.length >= 3;
  const badgeEl = document.getElementById('result-badge');
  badgeEl.textContent = isTriple ? 'トリプルロン TRIPLE RON' : 'ダブルロン DOUBLE RON';
  badgeEl.className = 'text-xs font-bold uppercase px-2 py-0.5 rounded-[2px] bg-emerald-500 text-black';

  const outcomeText = dealerWon ? '連荘 RENCHAN (Dealer Stays)' : '親流れ OYA-NAGARE (Dealer Rotates)';
  document.getElementById('result-title').textContent = `${ordered.map(s => PLAYER_NAMES[s]).join(' & ')} Won! • ${outcomeText}`;
  document.getElementById('result-tier').textContent = isTriple ? '3 Winners' : '2 Winners';
  const totalPaid = winnerSummaries.reduce((acc, w) => acc + w.gain, 0);
  const ptsEl = document.getElementById('result-points');
  ptsEl.textContent = `${totalPaid.toLocaleString()}点`;
  ptsEl.className = 'text-xl font-mono font-extrabold text-emerald-400';

  document.getElementById('result-winning-tiles').innerHTML = winnerSummaries.map(w => `
    <div class="w-full space-y-1">
      <div class="text-[11px] font-bold text-amber-300">${PLAYER_NAMES[w.seat]} — ${w.evalRes.tier} (+${w.gain.toLocaleString()}点)</div>
      <div class="flex flex-wrap gap-0.5">${w.allTiles.map(t => renderPhotoTile2D(t, 'sm')).join('')}</div>
    </div>
  `).join('');

  const statusTags = [0, 1, 2, 3].map(s => {
    if (ordered.includes(s)) return `<span class="px-1.5 py-0.2 rounded-[2px] bg-emerald-500 text-black text-[10px] font-extrabold">ロン WIN</span>`;
    if (s === loserSeat) return `<span class="px-1.5 py-0.2 rounded-[2px] bg-rose-500/25 border border-rose-500/50 text-rose-300 text-[10px] font-bold">放銃 Deal-in</span>`;
    return '';
  });
  const standingsEl = document.getElementById('result-scores-standings');
  if (standingsEl) standingsEl.innerHTML = renderStandingsHTML(oldDealer, netDeltas, statusTags);

  document.getElementById('result-yaku-list').innerHTML = winnerSummaries.map(w => `
    <div class="py-1 px-2 rounded-[2px] bg-white/5 space-y-0.5">
      <div class="font-bold text-emerald-300">${PLAYER_NAMES[w.seat]} (+${w.gain.toLocaleString()}点)</div>
      ${w.evalRes.yakuList.map(y => `<div class="flex justify-between text-[11px]"><span>${y.name}</span><span class="font-mono text-amber-300">+${y.han} 翻</span></div>`).join('')}
    </div>
  `).join('');

  document.getElementById('result-fu-breakdown').innerHTML = `
    ${paoNotes.map(n => `<div class="font-bold text-amber-300 mb-0.5">${n}</div>`).join('')}
    <div class="font-bold text-emerald-400 mb-0.5">複数ロン規定 (Multiple Ron Rules):</div>
    <div>▸ Riichi pot (${potBonus.toLocaleString()}点) &amp; Honba (${honbaBonus.toLocaleString()}点) awarded to ${PLAYER_NAMES[ordered[0]]} (closest to ${PLAYER_NAMES[loserSeat]}).</div>
  `;

  syncDomHud();
  requestTableRedraw();

  const revealsUraDora = ordered.some(s => state.riichiDeclared[s]);
  const handFallDelayMs = revealsUraDora ? 700 : 420;

  if (typeof setCallEffectLock === 'function') setCallEffectLock(true);
  if (typeof triggerFigurineAction === 'function') triggerFigurineAction('dance', handFallDelayMs + 800 + 2500);
  animateHandsFallForward(ordered, null, null, revealsUraDora);

  scheduleCallFxTimer(() => {
    if (!state.roundOver) return;
    if (typeof playBigMomentBanner === 'function') {
      playBigMomentBanner(
        'ron',
        ordered.map(s => ({ seat: s, name: PLAYER_NAMES[s] })),
        isTriple ? 'トリプルロン TRIPLE RON' : 'ダブルロン DOUBLE RON',
        {
          durationMs: 2500,
          keepLock: false,
          onComplete: () => {
            if (!state.roundOver) return;
            document.getElementById('round-result-modal').classList.remove('hidden');
          }
        }
      );
    } else {
      if (typeof setCallEffectLock === 'function') setCallEffectLock(false);
      document.getElementById('round-result-modal').classList.remove('hidden');
    }
  }, handFallDelayMs + 800);
}

function toggleInspectTable(inspecting) {
  const modal = document.getElementById('round-result-modal');
  const inspectBar = document.getElementById('inspect-table-bar');
  if (inspecting) {
    if (modal) modal.classList.add('hidden');
    if (inspectBar) inspectBar.classList.remove('hidden');
  } else {
    if (inspectBar) inspectBar.classList.add('hidden');
    if (modal) modal.classList.remove('hidden');
  }
  audioEngine.play('clack', 0.4);
}

function closeResultAndDeal(preset, advanceRound = false) {
  const inspectBar = document.getElementById('inspect-table-bar');
  if (inspectBar) inspectBar.classList.add('hidden');
  if (preset === 'random' && advanceRound) {
    startAnimatedNewGame(false);
  } else {
    startNewHand(preset);
  }
}
