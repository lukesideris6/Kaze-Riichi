// -------------------------------------------------------------------------
// 13. DOM HUD & SENSEI COACH CONTROLLERS
// -------------------------------------------------------------------------
function setOpticalPreset(fov, pitch, isOrtho, yaw = 0, presetKey = '24') {
  if (state.currentPreset === presetKey && !tweenGroup.list.some(tw => tw.isCameraTween)) return;
  tweenGroup.list = tweenGroup.list.filter(tw => !tw.isCameraTween);
  const startFov = state.fovDeg;
  const startPitch = state.pitchDeg;
  const startYaw = state.yawDeg || 0;
  state.isOrtho = isOrtho;
  state.currentPreset = presetKey;

  ['24', '36', 'pro', 'ortho'].forEach(k => {
    const b = document.getElementById(`cam-btn-${k}`);
    if (!b) return;
    const active = (presetKey === k);
    b.className = active
      ? 'px-2.5 py-1 font-semibold bg-[#4a7c63]/25 text-[#d8ede1] border-b-2 border-b-[#86b89c] transition'
      : 'px-2.5 py-1 font-medium text-[#86ad97] hover:text-[#d8ede1] hover:bg-[#4a7c63]/12 border-b-2 border-b-transparent transition';
  });

  tweenGroup.add({
    isCameraTween: true,
    duration: 360,
    onUpdate: (s) => {
      state.fovDeg = startFov + (fov - startFov) * s;
      state.pitchDeg = startPitch + (pitch - startPitch) * s;
      state.yawDeg = startYaw + (yaw - startYaw) * s;
    },
    onComplete: () => {
      state.fovDeg = fov;
      state.pitchDeg = pitch;
      state.yawDeg = yaw;
      requestTableRedraw();
    }
  });
}

function toggleScoreHudCompact() {
  state.compactScoreHud = !state.compactScoreHud;
  const expEl = document.getElementById('hud2d-expanded-view');
  const colEl = document.getElementById('hud2d-compact-view');
  if (state.compactScoreHud) {
    if (expEl) expEl.classList.add('hidden');
    if (colEl) colEl.classList.remove('hidden');
  } else {
    if (colEl) colEl.classList.add('hidden');
    if (expEl) expEl.classList.remove('hidden');
  }
  audioEngine.play('clack', 0.35);
}

function update2DConsoleHud() {
  // Every value is mirrored in the expanded compass view and the compact column view
  const eachEl = (ids, fn) => ids.forEach(id => { const el = document.getElementById(id); if (el) fn(el); });
  const setText = (ids, txt) => eachEl(ids, el => { el.textContent = txt; });
  setText(['hud2d-round-text', 'hud2d-col-round'], `${state.roundWind || '東'}${['一','二','三','四'][(state.subRound || 1) - 1]}局`);
  setText(['hud2d-honba', 'hud2d-col-honba'], `${state.honbaCount || 0}`);
  const elRem = document.getElementById("hud2d-remaining"); if (elRem) elRem.innerHTML = `<span class="text-[13px] leading-none">残</span> ${state.wallRemainingCount}`;
  const elColRem = document.getElementById("hud2d-col-remaining"); if (elColRem) elColRem.textContent = `${state.wallRemainingCount}`;
  setText(['hud2d-riichi-pot', 'hud2d-col-pot'], `${state.riichiSticks || 0}`);

  const winds = ['東', '南', '西', '北'];
  const windColorByTheme = {
    sky: 'bg-sky-950 text-sky-300 border-sky-500/40',
    rose: 'bg-rose-950 text-rose-300 border-rose-500/40',
    emerald: 'bg-teal-950 text-teal-300 border-teal-500/40'
  };
  const colors = [
    'bg-zinc-800 text-zinc-200 border-zinc-400/50',
    windColorByTheme[(BOT_PERSONAS[1] && BOT_PERSONAS[1].color) || 'sky'],
    windColorByTheme[(BOT_PERSONAS[2] && BOT_PERSONAS[2].color) || 'rose'],
    windColorByTheme[(BOT_PERSONAS[3] && BOT_PERSONAS[3].color) || 'emerald']
  ];

  for (let s = 0; s < 4; s++) {
    setText([`hud2d-score-${s}`, `hud2d-col-score-${s}`], `${state.scores[s].toLocaleString()}点`);
    setText([`hud2d-name-${s}`], PLAYER_NAMES[s]);
    if (s >= 1) {
      const p = BOT_PERSONAS[s];
      if (p) {
        const scCls = p.scoreCls || 'text-emerald-400';
        const expSc = document.getElementById(`hud2d-score-${s}`);
        if (expSc) {
          expSc.className = s === 2
            ? `font-mono tabular-nums font-bold text-xs ${scCls}`
            : `font-mono tabular-nums font-bold text-xs ${scCls} mt-1 whitespace-nowrap`;
        }
        const colSc = document.getElementById(`hud2d-col-score-${s}`);
        if (colSc) colSc.className = `font-mono tabular-nums text-[11px] font-bold ${scCls}`;
      }
    }

    const isDealer = (state.dealerSeat === s);
    const wind = winds[(s - (state.dealerSeat || 0) + 4) % 4];
    const badgeClass = isDealer
      ? 'w-4 h-4 shrink-0 rounded-[2px] bg-amber-500 text-black font-black flex items-center justify-center text-[9px] border border-amber-300'
      : `w-4 h-4 shrink-0 rounded-[2px] ${colors[s]} font-extrabold flex items-center justify-center text-[9px] border`;
    eachEl([`hud2d-wind-${s}`, `hud2d-col-wind-${s}`], el => { el.textContent = wind; el.className = badgeClass; });
    eachEl([`hud2d-oya-${s}`, `hud2d-col-oya-${s}`], el => el.classList.toggle('hidden', !isDealer));

    const isTurn = state.currentTurn === s;
    [`hud2d-seat-${s}`, `hud2d-col-seat-${s}`].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('border-transparent', !isTurn);
      el.classList.toggle('border-[#86b89c]', isTurn);
      el.classList.toggle('bg-[#4a7c63]/20', isTurn);
    });

    // Viewport side badges (Takahashi, Mutou, Jounouchi)
    const vpWind = document.getElementById(`vp-wind-${s}`);
    if (vpWind) {
      vpWind.textContent = wind;
    }
    const vpOya = document.getElementById(`vp-oya-${s}`);
    if (vpOya) {
      vpOya.classList.toggle('hidden', !isDealer);
    }
  }
}

function syncDomHud() {
  updateCenterConsoleTexture();
  update2DConsoleHud();

  for (let s = 0; s < 4; s++) {
    const scEl = document.getElementById(`seat-score-${s}`);
    if (scEl) scEl.textContent = `${state.scores[s].toLocaleString()}点`;
    if (s >= 1) {
      const st = computeBotStance(s);
      const rkEl = document.getElementById(`bot-rank-${s}`);
      if (rkEl) {
        rkEl.textContent = st.rankLabel;
        rkEl.className = `text-[9px] font-extrabold px-1.5 py-0.5 rounded-[2px] border ${st.rankCls}`;
      }
      const stEl = document.getElementById(`bot-stance-${s}`);
      if (stEl) {
        stEl.textContent = st.badgeLabel;
        stEl.className = `inline-block text-[10px] px-1.5 py-0.5 rounded-[2px] border font-semibold mt-0.5 ${st.badgeCls}`;
      }
      const dsEl = document.getElementById(`bot-desc-${s}`);
      if (dsEl) dsEl.textContent = st.liveDesc;

      const mEl = document.getElementById(`bot-melds-${s}`);
      if (mEl) {
        const sMelds = state.melds[s] || [];
        if (sMelds.length === 0) {
          mEl.classList.add('hidden');
          mEl.innerHTML = '';
        } else {
          mEl.classList.remove('hidden');
          mEl.innerHTML = sMelds.map(m => {
            const tag = m.type === 'chii' ? 'チー' : m.type === 'pon' ? 'ポン' : 'カン';
            const codes = m.tiles.map(t => t.kanji).join('');
            return `<span class="px-1.5 py-0.5 rounded-[2px] bg-[#4a7c63]/20 border border-[#5c8d74]/45 text-[#d8ede1] text-[10px] font-bold">${tag}: ${codes}</span>`;
          }).join('');
        }
      }
    }
  }

  const analysis = analyzeUkeire(state.hands[0], state.melds[0].length);
  const sTag = analysis.curShanten === -1
    ? '🏆 和了 AGARI'
    : analysis.curShanten === 0
    ? '🔥 聴牌 TENPAI'
    : `${analysis.curShanten}向聴 (${analysis.curShanten}-Shanten)`;
  const shb = document.getElementById('hud-shanten-badge'); if (shb) shb.textContent = sTag;
  document.getElementById('coach-shanten-tag').textContent = sTag;

  const fBadge = document.getElementById('coach-furiten-badge');
  if (fBadge) {
    const fInfo = getSeatFuritenDetails(0, state.hands[0], state.melds[0].length);
    const showFuriten = (analysis.curShanten === 0) && fInfo.isFuriten;
    fBadge.classList.toggle('hidden', !showFuriten);
    if (showFuriten) {
      fBadge.title = `${fInfo.summary} (Click to open 振聴 guide)`;
    }
  }

  const blocksSlot = document.getElementById('sensei-hand-blocks');
  if (blocksSlot) {
    const showBlocks = state.showHandShapes;
    blocksSlot.classList.toggle('hidden', !showBlocks);
    if (showBlocks) {
      const is14 = (state.hands[0].length % 3 === 2) && analysis.options.length > 0;
      const cutTile = (state.showSensei && is14) ? analysis.options[0].tile : null;
      const previewHand = cutTile ? state.hands[0].filter(t => t.uid !== cutTile.uid) : state.hands[0];
      const b = buildHandBlocks(previewHand, state.melds[0] || []);
      const chip = (label, cls, tiles) => `<div class="inline-flex items-center gap-1 px-1.5 py-1 rounded-[2px] border border-[#5c8d74]/25 border-l-2 bg-[#03130c] ${cls}"><span class="text-[10px] font-semibold whitespace-nowrap">${label}</span><div class="flex items-center gap-0.5">${tiles.map(t => renderPhotoTile2D(t, 'sm')).join('')}</div></div>`;
      const parts = [];
      (b.openMelds || []).forEach(m => parts.push(chip('副露 Meld', 'border-l-[#86b89c] text-[#d8ede1]', m.tiles || [])));
      if (b.kind === 'chiitoi') {
        b.pairs.forEach(p => parts.push(chip('七対子 Pair', 'border-l-amber-400 text-amber-200', p)));
      } else if (b.kind === 'kokushi') {
        if (b.orphans.length) parts.push(chip('国士 Orphans', 'border-l-purple-400 text-purple-200', b.orphans));
      } else {
        b.melds.forEach(m => parts.push(chip('面子 Meld', 'border-l-[#86b89c] text-[#b7d9c6]', m)));
        if (b.pair) parts.push(chip('雀頭 Pair', 'border-l-amber-400 text-amber-300', b.pair));
        b.taatsu.forEach(t => parts.push(chip(`搭子 ${t.label}`, 'border-l-sky-400 text-sky-300', t.tiles)));
      }
      if (b.floating.length) parts.push(chip('浮き牌 Float', 'border-l-zinc-500 text-zinc-300', b.floating));
      const cutBadge = cutTile ? `<span class="text-[12px] text-[#86ad97] font-mono">after cutting tile: <span class="text-[16pt]">${cutTile.kanji}</span></span>` : '';
      blocksSlot.innerHTML = `<div class="flex items-center justify-between"><span class="text-[10px] font-bold uppercase tracking-wider text-[#9bc2ac]">Tile Melds</span>${cutBadge}</div><div class="flex flex-wrap gap-1.5">${parts.join('')}</div>`;
    }
  }

  const ukeireSection = document.getElementById('sensei-ukeire-section');
  if (ukeireSection) ukeireSection.classList.toggle('hidden', !state.showSensei);

  const topSlot = document.getElementById('sensei-top-discards');
  if (state.showSensei && topSlot) {
    const is13TileWait = (state.hands[0].length % 3 === 1);
    topSlot.innerHTML = analysis.options.slice(0, 3).map((opt, rank) => {
      const handIdx = state.hands[0].findIndex(t => t.t34 === opt.tile.t34 && t.isAka === opt.tile.isAka);
      const validIdx = handIdx >= 0 ? handIdx : state.hands[0].findIndex(t => t.t34 === opt.tile.t34);
      const gen = getTileGenbutsuInfo(opt.tile.t34);
      const genPill = gen.safeAgainstRiichi.length > 0
        ? `<span class="px-1.5 py-0.5 rounded-[2px] bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold">現物 Safe vs ${gen.safeAgainstRiichi.join(', ')}</span>`
        : gen.safeAgainst.length > 0
        ? `<span class="px-1.5 py-0.5 rounded-[2px] bg-[#4a7c63]/20 border border-[#5c8d74]/40 text-[#b7d9c6] text-[10px] font-semibold">現物 Safe vs ${gen.safeAgainst.join(', ')}</span>`
        : '';
      const def = (typeof getTileDefenseInfo === 'function')
        ? getTileDefenseInfo(opt.tile.t34, opt.tile.isAka, state.hands[0])
        : null;
      const defPill = (!gen.safeAgainstRiichi.length && def && def.activeRiichi && def.label)
        ? (def.grade === 'suji'
          ? `<span class="px-1.5 py-0.5 rounded-[2px] bg-sky-500/20 border border-sky-400/45 text-sky-300 text-[10px] font-semibold">${def.label}</span>`
          : def.grade === 'kabe'
          ? `<span class="px-1.5 py-0.5 rounded-[2px] bg-[#4a7c63]/25 border border-[#86b89c]/50 text-[#d8ede1] text-[10px] font-semibold">${def.label}</span>`
          : `<span class="px-1.5 py-0.5 rounded-[2px] bg-rose-950/90 border border-rose-500/70 text-rose-300 text-[10px] font-bold">${def.label}</span>`)
        : '';
      const isTurn1DoraCut = (state.discards[0] || []).length === 0 && (opt.tile.isAka || getActiveDoraT34List().includes(opt.tile.t34));
      const jankiPill = isTurn1DoraCut
        ? `<span class="px-1.5 py-0.5 rounded-[2px] bg-rose-950/90 border border-rose-500/60 text-rose-300 text-[10px] font-bold" title="雀鬼流 第一打の掟: Avoid cutting Dora on Turn 1">👹 第一打ドラ Taboo</span>`
        : '';
      const waitsLabel = is13TileWait
        ? `<span class="text-[#9bc2ac]">Waiting for draw (13 tiles)</span>`
        : opt.breaksShape
        ? `<span class="text-rose-400 font-semibold">Breaks shape (+1向聴)</span> • ${opt.outsList.slice(0, 4).join(', ') || 'No waits'}`
        : `Waits: ${opt.outsList.slice(0, 4).join(', ') || 'No immediate waits'}`;
      return `
        <div onclick="onPlayerDiscard(${validIdx})" class="cursor-pointer py-2 px-2.5 border-l-2 ${rank === 0 ? 'border-l-[#86b89c] bg-[#4a7c63]/12' : 'border-l-transparent hover:bg-[#4a7c63]/10'} flex items-center justify-between gap-2 transition">
          <div class="flex items-center gap-2 min-w-0">
            ${renderPhotoTile2D(opt.tile, 'sm')}
            <div class="min-w-0">
              <div class="text-xs font-bold text-white flex flex-wrap items-center gap-1.5">
                <span>#${rank + 1} Cut <span class="text-[#b7d9c6] font-bold">${opt.tile.kanji}</span> (${opt.tile.code}) ${rank === 0 ? '★ Optimal' : ''}</span>
                ${genPill}${defPill}${jankiPill}
              </div>
              <div class="text-[11px] text-[#86ad97]/80 truncate">
                ${waitsLabel}
              </div>
            </div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-xs font-mono tabular-nums font-bold ${opt.breaksShape && !is13TileWait ? 'text-rose-400' : 'text-[#b7d9c6]'}">${is13TileWait ? '—' : opt.outs + ' outs'}</div>
            <div class="text-[11px] text-zinc-400">${opt.afterShanten === 0 ? '聴牌' : opt.afterShanten + '向聴'}</div>
          </div>
        </div>
      `;
    }).join('');
  }
}

function toggleAudio() {
  audioEngine.enabled = !audioEngine.enabled;
  document.getElementById('btn-audio').textContent = `🔊 Clacks: ${audioEngine.enabled ? 'ON' : 'OFF'}`;
}

function toggleBgStyle() {
  state.bgStyle = (state.bgStyle === "vapor") ? "void" : "vapor";
  const isVapor = state.bgStyle === "vapor";
  const b = document.getElementById("btn-bg-style");
  if (b) {
    b.textContent = isVapor ? "Bg: Vaporwave" : "Bg: Dark Void";
    b.className = isVapor
      ? "px-2.5 py-1 font-semibold bg-purple-800/80 hover:bg-purple-700/85 text-purple-100 transition"
      : "px-2.5 py-1 font-medium bg-[#03130c] hover:bg-[#4a7c63]/15 text-[#86ad97] transition";
  }
  requestTableRedraw();
}

function toggleTableStyle() {
  state.tableStyle = state.tableStyle === 'rex3' ? 'classic' : 'rex3';
  const isRex = state.tableStyle === 'rex3';
  const btn = document.getElementById('btn-table-style');
  if (btn) {
    btn.textContent = isRex ? 'Table: AMOS REX III' : 'Table: Classic Felt';
    btn.className = isRex
      ? 'px-2.5 py-1 font-semibold bg-[#4a7c63]/45 hover:bg-[#4a7c63]/60 text-[#e6f5ec] transition'
      : 'px-2.5 py-1 font-medium bg-[#0d5435] hover:bg-[#126b44] text-[#e6f5ec] transition';
  }
  requestTableRedraw();
}

function toggleHandShapes() {
  state.showHandShapes = !state.showHandShapes;
  try { localStorage.setItem('kaze_show_shapes', String(state.showHandShapes)); } catch (_) {}
  const btn = document.getElementById('btn-toggle-shapes');
  if (btn) {
    btn.className = state.showHandShapes
      ? 'px-2 py-0.5 rounded-[2px] text-[11px] font-semibold bg-[#4a7c63]/25 text-[#d8ede1] border border-[#86b89c]/50 transition'
      : 'px-2 py-0.5 rounded-[2px] text-[11px] font-medium bg-transparent text-[#86ad97] border border-[#5c8d74]/30 hover:text-[#d8ede1] transition';
  }
  syncDomHud();
}

function toggleSensei() {
  state.showSensei = !state.showSensei;
  document.getElementById('btn-sensei').textContent = `Jansei HUD: ${state.showSensei ? 'ON' : 'OFF'}`;
  syncDomHud();
  requestTableRedraw();
}

function toggleMultiRon() {
  state.multiRonMode = !state.multiRonMode;
  const btn = document.getElementById('btn-multi-ron');
  if (btn) {
    btn.textContent = state.multiRonMode ? 'Ron: Multiple Ron' : 'Ron: Atamahane';
    btn.className = state.multiRonMode
      ? 'px-2.5 py-1 font-semibold bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 transition'
      : 'px-2.5 py-1 font-medium text-[#a3c4b1] hover:text-[#d8ede1] hover:bg-[#4a7c63]/15 transition';
  }
  audioEngine.play('clack', 0.35);
}

function toggleAkaDora() {
  state.akaDoraEnabled = !state.akaDoraEnabled;
  const btn = document.getElementById('btn-aka-dora');
  if (btn) {
    btn.textContent = state.akaDoraEnabled ? 'Red 5s: ON' : 'Red 5s: OFF';
    btn.className = state.akaDoraEnabled
      ? 'px-2.5 py-1 font-semibold bg-rose-800/80 hover:bg-rose-700/85 text-rose-100 transition'
      : 'px-2.5 py-1 font-medium bg-[#03130c] hover:bg-[#4a7c63]/15 text-[#a3c4b1] transition';
  }
  audioEngine.play('clack', 0.35);
}

// -------------------------------------------------------------------------
// 14. SENSEI KNOWLEDGE BASE: ARTICLES & MASTER GUIDES CONTROLLER
// -------------------------------------------------------------------------
function switchSenseiTab(tabName) {
  const vLive = document.getElementById('sensei-view-live');
  const vArticles = document.getElementById('sensei-view-articles');
  const bLive = document.getElementById('tab-btn-live');
  const bArticles = document.getElementById('tab-btn-articles');

  const activeCls = 'px-2.5 py-1.5 -mb-px text-xs font-bold text-[#d8ede1] border-b-2 border-[#86b89c] transition';
  const inactiveCls = 'px-2.5 py-1.5 -mb-px text-xs font-medium text-[#86ad97] border-b-2 border-transparent hover:text-[#d8ede1] transition';

  if (tabName === 'articles') {
    if (vLive) vLive.classList.add('hidden');
    if (vArticles) vArticles.classList.remove('hidden');
    if (bLive) bLive.className = inactiveCls;
    if (bArticles) bArticles.className = activeCls;
  } else {
    if (vLive) vLive.classList.remove('hidden');
    if (vArticles) vArticles.classList.add('hidden');
    if (bLive) bLive.className = activeCls;
    if (bArticles) bArticles.className = inactiveCls;
  }
}

function openFullScreenCheatSheet() {
  const m = document.getElementById('yaku-cheatsheet-fullscreen-modal');
  if (m) m.classList.remove('hidden');
}

function closeFullScreenCheatSheet() {
  const m = document.getElementById('yaku-cheatsheet-fullscreen-modal');
  if (m) m.classList.add('hidden');
}

function syncSettingsUI() {
  const nameInput = document.getElementById('settings-player-name');
  if (nameInput && document.activeElement !== nameInput) {
    nameInput.value = state.playerName || 'YOU';
  }
  const activeColor = (typeof TILE_BACK_COLORS !== 'undefined' && TILE_BACK_COLORS.find(c => c.id === state.tileBackId)) || { name: 'Gold', hex: '#fab93d' };
  const swatch = document.getElementById('settings-tile-back-swatch');
  if (swatch) swatch.style.backgroundColor = activeColor.hex;
  const nameLabel = document.getElementById('settings-tile-back-name');
  if (nameLabel) nameLabel.textContent = activeColor.name;
}

function positionSettingsCard() {
  const btn = document.getElementById('btn-new-game');
  const card = document.getElementById('settings-card');
  if (!btn || !card) return;
  const r = btn.getBoundingClientRect();
  const cardW = card.offsetWidth || 420;
  const left = Math.max(12, Math.min(r.left, window.innerWidth - cardW - 12));
  const top = Math.max(12, r.bottom + 6);
  card.style.left = `${Math.round(left)}px`;
  card.style.top = `${Math.round(top)}px`;
}

function openSettingsModal() {
  syncSettingsUI();
  closeTileBackWheel();
  const m = document.getElementById('settings-modal');
  if (m) m.classList.remove('hidden');
  positionSettingsCard();
  audioEngine.play('clack', 0.35);
}

window.addEventListener('resize', () => {
  const m = document.getElementById('settings-modal');
  if (m && !m.classList.contains('hidden')) positionSettingsCard();
});

function closeSettingsModal() {
  closeTileBackWheel();
  const m = document.getElementById('settings-modal');
  if (m) m.classList.add('hidden');
}

function updatePlayerName(rawVal) {
  const clean = String(rawVal || '').trim().slice(0, 16) || 'YOU';
  state.playerName = clean;
  PLAYER_NAMES[0] = clean;
  try { localStorage.setItem('kaze_player_name', clean); } catch (_) {}
  renderHudTemplates();
  update2DConsoleHud();
  syncDomHud();
}

function renderTileBackWheel() {
  const ring = document.getElementById('tile-back-wheel-ring');
  if (!ring || typeof TILE_BACK_COLORS === 'undefined') return;
  const cx = 18; // center of w-9 h-9 (36px) swatch
  const cy = 18;
  const radius = 48;
  const size = 24;
  ring.innerHTML = TILE_BACK_COLORS.map((col, idx) => {
    const angle = (-90 + idx * (360 / TILE_BACK_COLORS.length)) * (Math.PI / 180);
    const left = Math.round(cx + Math.cos(angle) * radius - size / 2);
    const top = Math.round(cy + Math.sin(angle) * radius - size / 2);
    const isActive = col.id === state.tileBackId;
    const borderCls = isActive ? 'border-2 border-white ring-2 ring-amber-300/80 scale-110' : 'border border-white/60 hover:border-white hover:scale-110';
    return `<button type="button" onclick="selectTileBackColor('${col.id}')" onmouseenter="const l=document.getElementById('settings-tile-back-name');if(l)l.textContent='${col.name}'" onmouseleave="syncSettingsUI()" title="${col.name}" aria-label="${col.name}" class="pointer-events-auto absolute rounded-[2px] shadow-lg cursor-pointer transition ${borderCls}" style="left:${left}px;top:${top}px;width:${size}px;height:${size}px;background-color:${col.hex};"></button>`;
  }).join('');
}

function toggleTileBackWheel() {
  const ring = document.getElementById('tile-back-wheel-ring');
  if (!ring) return;
  if (ring.classList.contains('hidden')) {
    syncSettingsUI();
    renderTileBackWheel();
    ring.classList.remove('hidden');
  } else {
    ring.classList.add('hidden');
  }
  audioEngine.play('clack', 0.35);
}

function closeTileBackWheel() {
  const ring = document.getElementById('tile-back-wheel-ring');
  if (ring) ring.classList.add('hidden');
}

function selectTileBackColor(id) {
  if (typeof TILE_BACK_COLORS === 'undefined') return;
  const chosen = TILE_BACK_COLORS.find(c => c.id === id);
  if (!chosen) return;
  state.tileBackId = chosen.id;
  state.spineColor = chosen.rgb.slice();
  try { localStorage.setItem('kaze_tile_back', chosen.id); } catch (_) {}
  syncSettingsUI();
  renderTileBackWheel();
  audioEngine.play('clack', 0.45);
  requestTableRedraw();
}

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const ring = document.getElementById('tile-back-wheel-ring');
  if (ring && !ring.classList.contains('hidden')) {
    closeTileBackWheel();
    return;
  }
  const settings = document.getElementById('settings-modal');
  if (settings && !settings.classList.contains('hidden')) {
    closeSettingsModal();
    return;
  }
  closeFullScreenCheatSheet();
});

function switchArticle(artId) {
  const list = ['starter', 'defense', 'furiten', 'janki', 'yaku', 'fu', 'scoring', 'cheatsheet'];
  list.forEach(id => {
    const el = document.getElementById('art-content-' + id);
    const btn = document.getElementById('art-btn-' + id);
    if (!el || !btn) return;
    if (id === artId) {
      el.classList.remove('hidden');
      btn.className = '-mb-px px-2 py-1.5 border-b-2 font-bold text-[#d8ede1] border-[#86b89c] transition';
    } else {
      el.classList.add('hidden');
      btn.className = '-mb-px px-2 py-1.5 border-b-2 font-medium text-[#86ad97] border-transparent hover:text-[#d8ede1] transition';
    }
  });
  if (artId === 'cheatsheet') openFullScreenCheatSheet();
}

function openArticlesModal(artId = 'defense') {
  switchSenseiTab('articles');
  switchArticle(artId);
  const coachEl = document.getElementById('sensei-view-articles');
  if (coachEl) {
    coachEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

// Data-driven Yaku handbook: [name, tagStyleIdx, tagText, descHtml, spanTwoCols?]
const YAKU_TAG_CLS = ["bg-rose-950 text-rose-300 border border-rose-500/30", "bg-emerald-950 text-emerald-300 border border-emerald-500/30", "bg-amber-950 text-amber-300 border border-amber-500/30", "bg-sky-950 text-sky-300 border border-sky-500/30", "bg-amber-900 text-amber-200", "bg-rose-900 text-rose-200", "bg-purple-900 text-purple-300"];
const YAKU_CARD_CLS = [["bg-black/30 border border-white/10", "text-white"], ["bg-amber-950/30 border border-amber-500/30", "text-amber-200"], ["bg-purple-950/40 border border-purple-500/30", "text-purple-200"]];
const YAKU_GUIDE = [
  { head: "text-emerald-400", title: "1-翻 役 &amp; 偶発役 (一翻役・偶発役)", card: 0, items: [
    ["リーチ (立直)", 0, "1 翻 • 門前のみ", "Declare tenpai (聴牌) with a 1,000-pt stick deposit. Unlocks 一発 and 裏ドラ."],
    ["イッパツ (一発)", 0, "1 翻 • リーチ特典", "Ippatsu: Win by ツモ or ロン within 1 uncalled turn cycle after declaring リーチ (cancelled if any player calls チー・ポン・カン)."],
    ["メンゼンツモ (門前清自摸和)", 0, "1 翻", "Menzen Tsumo: Winning by self-draw (ツモ) with a concealed hand (暗槓・アンカン allowed)."],
    ["タンヤオ (断么九)", 1, "1 翻 • 門前 / 喰いタン", "No terminals: Only numbered tiles 2–8 (中張牌) and zero winds/dragons (喰いタン is enabled)."],
    ["ピンフ (平和)", 0, "1 翻 • 門前のみ", "All 4 sets are sequences (順子・シュンツ), valueless pair (non-三元牌, non-場風/自風), two-sided 両面 (リャンメン) wait (20 符 ツモ / 30 符 ロン)."],
    ["ヤクハイ (役牌)", 1, "1 翻 Each • 門前 / 副露", "Triplet/Quad of 白, 發, 中, 場風 (ばかぜ), or 自風 (じかぜ). Double wind (連風牌・ダブ東/ダブ南) stacks to 2 翻!"],
    ["イーペーコー (一盃口)", 0, "1 翻 • 門前のみ", "Pure Double Sequence: Two identical sequences (順子) in the same suit (e.g., 234m + 234m)."],
    ["リンシャンカイホウ (嶺上開花)", 1, "1 翻 • 偶発役", "After a カン: Winning by ツモ on the 王牌 (ワンパイ) replacement tile drawn immediately after calling any カン."],
    ["チャンカン (槍槓)", 1, "1 翻 • 偶発役", "Robbing a カン: Calling ロン on the tile an opponent adds to upgrade an open ポン into a 加槓 (カカン)."],
    ["ハイテイ / ホウテイ (海底摸月・河底撈魚)", 1, "1 翻 • 偶発役", "<strong>海底摸月 (ハイテイラオユエ):</strong> ツモ on the very last drawable tile of the live wall. <strong>河底撈魚 (ホウテイラオユイ):</strong> ロン on the final discard of the hand."],
  ] },
  { head: "text-amber-400", title: "2-翻 役 (二翻役 — 喰い下がり Open Penalty Shown)", card: 0, items: [
    ["ダブルリーチ (ダブル立直)", 0, "2 翻 • 1巡目門前", "Declaring リーチ on your very first discard of the round before any チー, ポン, or カン has been called."],
    ["チートイツ (七対子)", 0, "2 翻 • 門前のみ (25符)", "Seven Pairs: 7 distinct pairs (4 identical tiles do not count as 2 pairs). Fixed 25 符."],
    ["サンショクドウジュン (三色同順)", 2, "2 翻 (副露 1 翻)", "Three Color Triple Sequence: The exact same numerical sequence across all 3 suits (e.g., 234m, 234p, 234s)."],
    ["イッツー (一気通貫)", 2, "2 翻 (副露 1 翻)", "Pure Straight: 1-2-3, 4-5-6, and 7-8-9 all within a single suit."],
    ["チャンタ (混全帯幺九)", 2, "2 翻 (副露 1 翻)", "Half Outside Hand: Every set (at least 1 順子) and the pair contains a terminal (1, 9) or honor tile (字牌)."],
    ["トイトイ (対々和)", 1, "2 翻 • 門前 / 副露", "All Triplets: All 4 sets are triplets/quads (刻子・槓子, zero sequences) plus 1 pair."],
    ["サンアンコウ (三暗刻)", 1, "2 翻 • 門前 / 副露", "Three Concealed Triplets: 3 concealed triplets/quads (暗刻・暗槓) formed in hand without calling them."],
    ["サンショクドウコウ (三色同刻)", 1, "2 翻 • 門前 / 副露", "Triple Triplets: Triplets (刻子) of the same number in all 3 suits (e.g., 777m, 777p, 777s)."],
    ["サンカンツ (三槓子)", 1, "2 翻 • 門前 / 副露", "Three Kans: 3 カン (any combination of 暗槓・アンカン, 大明槓・ダイミンカン, or 加槓・カカン) declared by the winner."],
    ["ホンロウトウ (混老頭)", 1, "2 翻 • 常に+対々和/七対子", "All Terminals &amp; Honors: Hand consists 100% of 1s, 9s, winds, and dragons (么九牌; always stacks with 対々和・トイトイ or 七対子・チートイツ for 4+ 翻)."],
    ["ショウサンゲン (小三元)", 1, "2 翻 (+2 役牌 = 計4翻〜)", "Little Three Dragons: Two dragon triplets/quads plus the third dragon as the pair (always combines with 2× 役牌・ヤクハイ for at least 4 翻).", 1],
  ] },
  { head: "text-sky-400", title: "3〜6-翻 上位役 (三翻〜六翻役)", card: 0, items: [
    ["ホンイツ (混一色)", 3, "3 翻 (副露 2 翻)", "Half Flush: Hand formed using only one numbered suit plus honor tiles (字牌・ジハイ)."],
    ["ジュンチャン (純全帯幺九)", 3, "3 翻 (副露 2 翻)", "Pure Terminals: Every single set and the pair contains a terminal (老頭牌 1 or 9) with zero honors (e.g., 123, 789, 111, 99)."],
    ["リャンペーコー (二盃口)", 0, "3 翻 • 門前のみ", "Twice Pure Double Sequence: Two separate pairs of identical sequences (4 順子 total; supersedes 七対子・チートイツ)."],
    ["チンイツ (清一色)", 3, "6 翻 (副露 5 翻)", "Full Flush: Entire 14-tile hand composed purely of a single suit (萬子・筒子・索子) with zero honors."],
  ] },
  { head: "text-amber-300", title: "✨ ドラ・懸賞牌 (ボーナス翻 — 要1役以上)", card: 1, items: [
    ["ドラ (表ドラ・オモテドラ)", 4, "+1 翻 / 枚", "The tile immediately following the face-up 王牌 (ワンパイ) indicator in sequence (9 wraps to 1; 東→南→西→北→東; 白→發→中→白)."],
    ["アカドラ (赤ドラ / 赤五)", 5, "+1 翻 / 赤5", "3 Red Fives in the 136-tile deck (1× <code class=\"text-rose-300\">0m</code>, 1× <code class=\"text-rose-300\">0p</code>, 1× <code class=\"text-rose-300\">0s</code>) when Red 5s are enabled. Each adds +1 翻 automatically."],
    ["カンドラ (槓ドラ)", 4, "+1 表示牌 / カン", "Every カン (暗槓・大明槓・加槓) flips a new top 王牌 (ワンパイ) ドラ indicator (up to 5 total indicators)."],
    ["ウラドラ・カンウラ (裏ドラ・槓裏)", 4, "リーチ和了限定", "Winning after declaring リーチ (立直) reveals the bottom tiles directly beneath every active ドラ and カンドラ indicator as bonus 裏ドラ (ウラドラ)!"],
  ] },
  { head: "text-purple-300", title: "🏆 全役満 (ヤクマン — 13翻以上 • 子 32,000 / 親 48,000)", card: 2, items: [
    ["コクシムソウ (国士無双)", 6, "門前のみ • 役満", "Thirteen Orphans: One of each 1 and 9 in all 3 suits, all 4 風牌 (フォンパイ), and all 3 三元牌 (サンゲンパイ), plus any 1 duplicate among those 13 tiles."],
    ["スーアンコウ (四暗刻)", 6, "門前のみ • 役満", "Four Concealed Triplets: 4 self-drawn triplets (ツモ on 双碰・シャンポン wait, or ツモ/ロン on 単騎・タンキ single-tile pair wait)."],
    ["ダイサンゲン (大三元)", 6, "門前 / 副露 • 役満", "Big Three Dragons: Triplets or quads (刻子・槓子) of all three dragons (白・發・中)."],
    ["ショウスーシー / ダイスーシー (小四喜 / 大四喜)", 6, "門前 / 副露 • 役満", "<strong>小四喜 (ショウスーシー):</strong> 3 wind triplets + 1 wind pair. <strong>大四喜 (ダイスーシー):</strong> Triplets/quads of all 4 winds (東・南・西・北)."],
    ["ツーイーソー (字一色)", 6, "門前 / 副露 • 役満", "All Honors: Entire hand (4 sets + pair, or 7 pairs) composed exclusively of winds and dragons (字牌・ジハイ)."],
    ["チンロウトウ (清老頭)", 6, "門前 / 副露 • 役満", "All Terminals: Entire hand composed exclusively of 1s and 9s (老頭牌・ロウトウパイ; zero 2–8s and zero honors)."],
    ["リューイーソー (緑一色)", 6, "門前 / 副露 • 役満", "All Green: Composed exclusively of all-green bamboo tiles (<code class=\"text-emerald-300\">2s, 3s, 4s, 6s, 8s</code>) and 發 (<code class=\"text-emerald-300\">ハツ</code>)."],
    ["チューレンポウトウ (九蓮宝燈)", 6, "門前のみ • 役満", "Nine Gates: <code class=\"text-amber-300\">1112345678999</code> in a single suit plus any 1 extra tile of that same suit."],
    ["スーカンツ (四槓子)", 6, "門前 / 副露 • 役満", "Four Quads: 4 カン (槓子・カンツ) declared by a single player plus a single pair wait."],
    ["テンホウ / チーホウ (天和 / 地和)", 6, "第一ツモ • 役満", "<strong>天和 (テンホウ):</strong> 親 (おや) wins on initial 14-tile deal. <strong>地和 (チーホウ):</strong> 子 (こ) wins on very first ツモ draw with no prior calls."],
    ["カゾエヤクマン (数え役満) &amp; ダブル役満 (ダブルヤクマン)", 6, "13翻以上 / 複合役満", "Any non-役満 hand that reaches <strong>13+ total 翻 (ハン)</strong> (via stacked 役 + ドラ・赤ドラ・裏ドラ) scores as a full <strong>数え役満 (カゾエヤクマン — 32,000 / 48,000)</strong>. Multiple simultaneous 役満 patterns stack as <strong>ダブル役満 (2× 役満)</strong>!", 1],
  ] },
];
function renderYakuGuide() {
  const host = document.getElementById('yaku-guide-sections');
  if (!host) return;
  host.outerHTML = YAKU_GUIDE.map((sec, si) => `<div class="space-y-1.5${si ? ' pt-1' : ''}"><div class="text-xs font-bold ${sec.head} uppercase tracking-wider flex items-center gap-1"><span>${sec.title}</span></div><div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">` +
    sec.items.map(([name, tagIdx, tag, desc, wide]) => `<div class="p-2 rounded-[2px] ${YAKU_CARD_CLS[sec.card][0]} space-y-0.5${wide ? ' md:col-span-2' : ''}"><div class="flex items-center justify-between font-bold ${YAKU_CARD_CLS[sec.card][1]}"><span>${name}</span><span class="text-[10px] px-1.5 py-0.2 rounded-[2px] ${YAKU_TAG_CLS[tagIdx]}">${tag}</span></div><p class="text-[11px] text-zinc-300">${desc}</p></div>`).join('') + '</div></div>').join('');
}

// Compact score rows helper (built dynamically from current seat personas)
function getCompactHudRows() {
  return [
    [PLAYER_NAMES[0], 'bg-transparent border-transparent', 'font-black text-amber-300', 'font-extrabold text-zinc-200'],
    [PLAYER_NAMES[1], 'bg-transparent border-transparent', 'font-bold text-zinc-200', `font-bold ${(BOT_PERSONAS[1] && BOT_PERSONAS[1].scoreCls) || 'text-sky-400'}`],
    [PLAYER_NAMES[2], 'bg-transparent border-transparent', 'font-bold text-zinc-200', `font-bold ${(BOT_PERSONAS[2] && BOT_PERSONAS[2].scoreCls) || 'text-rose-300'}`],
    [PLAYER_NAMES[3], 'bg-transparent border-transparent', 'font-bold text-zinc-200', `font-bold ${(BOT_PERSONAS[3] && BOT_PERSONAS[3].scoreCls) || 'text-emerald-400'}`]
  ];
}
const BOT_THEME_CLS = {
  sky: {
    leftBar: 'border-l-sky-400',
    barHex: '#38bdf8',
    wind: 'bg-sky-900 text-sky-200 border-sky-400/40',
    title: 'text-sky-300',
    score: 'text-sky-400',
    stance: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
    speech: 'text-sky-100/85 border-sky-400/35'
  },
  rose: {
    leftBar: 'border-l-rose-400',
    barHex: '#fb7185',
    wind: 'bg-rose-900 text-rose-200 border-rose-400/40',
    title: 'text-rose-300',
    score: 'text-rose-300',
    stance: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
    speech: 'text-rose-100/85 border-rose-400/35'
  },
  emerald: {
    leftBar: 'border-l-emerald-400',
    barHex: '#34d399',
    wind: 'bg-emerald-800 text-emerald-200 border-emerald-400/40',
    title: 'text-emerald-300',
    score: 'text-emerald-400',
    stance: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
    speech: 'text-emerald-100/85 border-emerald-400/35'
  }
};
function renderHudTemplates() {
  const rows = document.getElementById('hud2d-col-rows');
  if (rows) rows.innerHTML = getCompactHudRows().map(([name, box, nameCls, scoreCls], s) => `<div id="hud2d-col-seat-${s}" class="flex items-center justify-between px-2 py-1 rounded-[2px] border transition ${box}"><div class="flex items-center gap-1.5"><span id="hud2d-col-wind-${s}" class="w-4 h-4 shrink-0 rounded-[2px]"></span><span class="text-[11px] ${nameCls}">${name}</span><span id="hud2d-col-oya-${s}" class="px-1 py-0.2 rounded-[2px] bg-amber-500 text-black font-black text-[8px] leading-none hidden">親</span></div><span id="hud2d-col-score-${s}" class="font-mono tabular-nums text-[11px] ${scoreCls}">25,000点</span></div>`).join('');
  const cards = document.getElementById('bot-cards');
  if (cards) cards.innerHTML = [1, 2, 3].map(s => { const p = BOT_PERSONAS[s]; const t = BOT_THEME_CLS[p.color] || BOT_THEME_CLS.emerald; return `<div id="bot-card-${s}" style="border-left-color: ${t.barHex};" class="py-2.5 pl-2.5 pr-1 border-l-2 ${t.leftBar} space-y-1.5"><div class="flex items-start justify-between gap-2"><div class="flex items-start gap-2 min-w-0"><span id="vp-wind-${s}" class="w-5 h-5 mt-0.5 shrink-0 rounded-[2px] ${t.wind} font-bold flex items-center justify-center text-[10px] border"></span><div class="min-w-0"><div class="font-bold ${t.title} flex items-center gap-1.5"><span class="truncate">${p.title}</span><span id="vp-oya-${s}" class="px-1.5 py-0.5 rounded-[2px] bg-amber-500 text-black font-black text-[9px] leading-none shrink-0 hidden">親</span></div><div id="bot-desc-${s}" class="text-[11px] text-zinc-300/90 leading-snug mt-0.5">${p.baseDesc}</div></div></div><div class="text-right shrink-0"><div class="flex items-center justify-end gap-1.5"><span id="bot-rank-${s}" class="text-[9px] font-extrabold px-1.5 py-0.5 rounded-[2px] border bg-zinc-700/60 text-zinc-200 border-zinc-500/40">2nd</span><span id="seat-score-${s}" class="font-mono tabular-nums font-bold text-xs ${t.score}">25,000点</span></div><span id="bot-stance-${s}" class="inline-block text-[10px] px-1.5 py-0.5 rounded-[2px] border ${t.stance} font-semibold mt-1">${p.tag}</span></div></div><div id="bot-melds-${s}" class="hidden flex flex-wrap items-center gap-1.5 pt-0.5"></div><div id="bot-speech-${s}" class="text-[11px] ${t.speech} italic border-l pl-2 py-0.5">${p.openingLine}</div></div>`; }).join('');
}

// -------------------------------------------------------------------------
// 15. CALL FX CONTROLLERS (FACETED STRIP, HANKO STAMP, MELD SLAM, SLASH BANNER)
// -------------------------------------------------------------------------
let callEffectTimers = [];

function scheduleCallFxTimer(fn, ms) {
  const tid = setTimeout(() => {
    callEffectTimers = callEffectTimers.filter(id => id !== tid);
    fn();
  }, ms);
  callEffectTimers.push(tid);
  return tid;
}

function setCallEffectLock(locked) {
  state.callEffectLock = !!locked;
  if (state.callEffectLock) {
    state.hoveredHandIdx = -1;
    if (Array.isArray(state.hoverLiftProgress)) state.hoverLiftProgress.fill(0);
    const canvas = document.getElementById('webgl-table-canvas');
    if (canvas) canvas.classList.remove('hovering-tile');
    if (typeof hideRiichiWaitPopup === 'function') hideRiichiWaitPopup();
  }
}

function clearCallEffects() {
  for (const tid of callEffectTimers) clearTimeout(tid);
  callEffectTimers = [];
  if (typeof tweenGroup !== 'undefined' && Array.isArray(tweenGroup.list)) {
    tweenGroup.list = tweenGroup.list.filter(tw => !tw.isCallFxTween);
  }
  state.callEffectLock = false;
  state.meldSlamAnims = {};
  state.riichiStickAnims = [null, null, null, null];
  state.dustParticles = [];
  if (typeof figurineAnim !== 'undefined') figurineAnim.mode = 'idle';
  const layer = document.getElementById('call-fx-layer');
  if (layer) layer.innerHTML = '';
  const flash = document.getElementById('call-fx-edge-flash');
  if (flash) {
    flash.classList.add('hidden');
    flash.className = 'call-fx-edge-flash hidden';
  }
}

function getCallStripTheme(seat) {
  if (seat === 0) return { cls: 'call-strip-gold', dot: '#fde68a', textCls: 'text-amber-100' };
  const c = (BOT_PERSONAS[seat] && BOT_PERSONAS[seat].color) || 'emerald';
  if (c === 'sky') return { cls: 'call-strip-sky', dot: '#bae6fd', textCls: 'text-sky-100' };
  if (c === 'rose') return { cls: 'call-strip-rose', dot: '#fecdd3', textCls: 'text-rose-100' };
  return { cls: 'call-strip-emerald', dot: '#a7f3d0', textCls: 'text-emerald-100' };
}

function animateMeldSlam(seat, meldIdx) {
  if (!state.meldSlamAnims) state.meldSlamAnims = {};
  const key = `${seat}_${meldIdx}`;
  state.meldSlamAnims[key] = { yOffset: 0 };
  let impacted = false;

  tweenGroup.add({
    isCallFxTween: true,
    duration: 360,
    onUpdate: (_spring, raw) => {
      const entry = state.meldSlamAnims && state.meldSlamAnims[key];
      if (!entry) return;
      if (raw < 0.62) {
        // Keynote hover-lift: rises ~6.2 units and decelerates gracefully at apex
        const u = raw / 0.62;
        const easeOut = 1 - Math.pow(1 - u, 3);
        entry.yOffset = 6.2 * easeOut;
      } else {
        // Accelerating slam down to table felt
        const u = (raw - 0.62) / 0.38;
        entry.yOffset = 6.2 * (1 - u * u * u);
      }
      if (!impacted && raw >= 0.94) {
        impacted = true;
        audioEngine.play('meldThud', 0.92);
        if (typeof spawnMeldDust === 'function') spawnMeldDust(seat, meldIdx);
      }
    },
    onComplete: () => {
      if (!impacted) {
        impacted = true;
        audioEngine.play('meldThud', 0.92);
        if (typeof spawnMeldDust === 'function') spawnMeldDust(seat, meldIdx);
      }
      if (state.meldSlamAnims) delete state.meldSlamAnims[key];
      requestTableRedraw();
    }
  });
}

function animateRiichiStickDrop(seat, onImpact = null) {
  if (!state.riichiStickAnims) state.riichiStickAnims = [null, null, null, null];
  state.riichiStickAnims[seat] = { yOffset: 5.8, pitchRad: 0.34, rollRad: -0.18, scale: 0.86 };
  let impacted = false;

  tweenGroup.add({
    isCallFxTween: true,
    duration: 540,
    onUpdate: (_spring, raw) => {
      const anim = state.riichiStickAnims && state.riichiStickAnims[seat];
      if (!anim) return;
      // Flowing Apple-style hover then smooth accelerating landing onto the console
      if (raw < 0.48) {
        const u = raw / 0.48;
        const floatEase = 1 - Math.pow(1 - u, 2.2);
        anim.yOffset = 5.8 - 1.4 * floatEase;
        anim.pitchRad = 0.34 * (1 - floatEase * 0.65);
        anim.rollRad = -0.18 * (1 - floatEase * 0.7);
        anim.scale = 0.86 + 0.14 * floatEase;
      } else {
        const u = (raw - 0.48) / 0.52;
        const dropEase = u * u * (2.2 - 1.2 * u);
        anim.yOffset = 4.4 * (1 - Math.min(1, dropEase));
        anim.pitchRad = 0.12 * (1 - u);
        anim.rollRad = -0.054 * (1 - u);
        anim.scale = 1.0;
      }
      if (!impacted && raw >= 0.92) {
        impacted = true;
        audioEngine.play('stickThud', 0.74);
        if (typeof spawnRiichiDust === 'function') spawnRiichiDust(seat);
        if (onImpact) onImpact();
      }
    },
    onComplete: () => {
      if (!impacted) {
        impacted = true;
        audioEngine.play('stickThud', 0.74);
        if (typeof spawnRiichiDust === 'function') spawnRiichiDust(seat);
        if (onImpact) onImpact();
      }
      if (state.riichiStickAnims) state.riichiStickAnims[seat] = null;
      requestTableRedraw();
    }
  });
}

function playSmallCallFx(seat, callType, tile, meldIdx, opts = {}) {
  const labels = {
    chii:      { stamp: 'チー', sub: 'CHII' },
    pon:       { stamp: 'ポン', sub: 'PON' },
    kan:       { stamp: 'カン', sub: 'KAN' },
    daiminkan: { stamp: 'カン', sub: '大明槓 KAN' },
    ankan:     { stamp: 'カン', sub: '暗槓 ANKAN' },
    kakan:     { stamp: 'カン', sub: '加槓 KAKAN' }
  };
  const info = labels[callType] || labels.pon;
  const theme = getCallStripTheme(seat);
  const callerName = PLAYER_NAMES[seat] || `Seat ${seat}`;
  const durationMs = opts.durationMs || 3000;

  setCallEffectLock(true);
  audioEngine.play('whoosh', 0.42);
  scheduleCallFxTimer(() => audioEngine.play('stamp', 0.86), 680);
  if (typeof triggerFigurineAction === 'function') triggerFigurineAction('cheer', durationMs);

  const layer = document.getElementById('call-fx-layer');
  if (layer) {
    const tileHtml = tile ? renderPhotoTile2D(tile, 'sm', 'shadow-lg') : '';
    const tileLabel = tile ? `${tile.kanji}` : '';
    layer.innerHTML = `
      <div class="call-small-strip call-fx-facets ${theme.cls}">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-2.5 h-2.5 rounded-[2px] shrink-0 shadow" style="background:${theme.dot};"></span>
          <div class="min-w-0 leading-tight">
            <div class="text-sm font-black tracking-wide text-white drop-shadow truncate">${callerName}</div>
            <div class="text-[10px] font-bold uppercase tracking-widest ${theme.textCls}/90">${info.sub}</div>
          </div>
        </div>
        ${tile ? `
          <div class="flex items-center gap-1.5 px-2 py-1 rounded-[2px] bg-black/35 border border-white/25 shrink-0">
            ${tileHtml}
            <span class="text-xs font-extrabold text-white/95">${tileLabel}</span>
          </div>
        ` : ''}
        <div class="call-hanko-stamp call-fx-font-gothic">${info.stamp}</div>
      </div>
    `;
  }

  if (meldIdx !== undefined && meldIdx !== null && meldIdx >= 0) {
    animateMeldSlam(seat, meldIdx);
  }
  syncDomHud();
  requestTableRedraw();

  scheduleCallFxTimer(() => {
    if (layer) layer.innerHTML = '';
    if (!opts.keepLock) setCallEffectLock(false);
    if (opts.onComplete) opts.onComplete();
  }, durationMs);
}

function playBigMomentBanner(kind, winners, subLabel = '', opts = {}) {
  const cfg = {
    riichi: { title: '立直', bannerCls: 'call-banner-riichi', edgeCls: 'call-edge-riichi', chipCls: 'bg-blue-950/75 border-blue-300/60 text-blue-100' },
    ron:    { title: 'ロン', bannerCls: 'call-banner-ron',    edgeCls: 'call-edge-ron',    chipCls: 'bg-rose-950/80 border-rose-300/65 text-rose-100' },
    tsumo:  { title: 'ツモ', bannerCls: 'call-banner-tsumo',  edgeCls: 'call-edge-tsumo',  chipCls: 'bg-slate-900/85 border-slate-400/70 text-white' }
  }[kind] || { title: 'ロン', bannerCls: 'call-banner-ron', edgeCls: 'call-edge-ron', chipCls: 'bg-rose-950/80 border-rose-300/65 text-rose-100' };

  const durationMs = opts.durationMs || 2500;
  setCallEffectLock(true);
  audioEngine.play('whoosh', 0.52);
  if (typeof triggerFigurineAction === 'function' && (typeof figurineAnim === 'undefined' || figurineAnim.mode !== 'dance')) {
    triggerFigurineAction('dance', durationMs);
  }

  const flash = document.getElementById('call-fx-edge-flash');
  if (flash) {
    flash.className = 'call-fx-edge-flash hidden';
    void flash.offsetWidth;
    flash.className = `call-fx-edge-flash ${cfg.edgeCls}`;
  }

  const layer = document.getElementById('call-fx-layer');
  if (layer) {
    const winnerList = Array.isArray(winners) ? winners : [];
    const winnerChips = winnerList.map(w => {
      const th = getCallStripTheme(w.seat);
      return `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] border text-xs font-extrabold tracking-wide shadow ${cfg.chipCls}"><span class="w-2 h-2 rounded-[1px]" style="background:${th.dot};"></span>${w.name}</span>`;
    }).join('');
    const subTag = subLabel
      ? `<span class="px-2 py-0.5 rounded-[2px] bg-black/55 border border-white/35 text-[10px] font-black uppercase tracking-widest text-amber-200">${subLabel}</span>`
      : '';

    layer.innerHTML = `
      <div class="call-big-banner call-fx-facets ${cfg.bannerCls}">
        <div class="call-big-title call-fx-font-gothic" data-text="${cfg.title}">${cfg.title}</div>
        <div class="flex flex-wrap items-center justify-center gap-2 z-10">
          ${winnerChips}
          ${subTag}
        </div>
      </div>
    `;
  }

  scheduleCallFxTimer(() => {
    if (layer) layer.innerHTML = '';
    if (flash) {
      flash.className = 'call-fx-edge-flash hidden';
    }
    if (!opts.keepLock) setCallEffectLock(false);
    if (opts.onComplete) opts.onComplete();
  }, durationMs);
}

function bootApp() {
  if (window._booted) return;
  window._booted = true;
  renderYakuGuide();
  renderHudTemplates();
  syncSettingsUI();
  try {
    initWebGL2();
    startNewHand('random');
    requestAnimationFrame(animate);
  } catch (err) {
    const b = document.getElementById('global-error-banner');
    if (b) {
      b.classList.remove('hidden');
      b.innerHTML = `⚠️ <b>WebGL Initialization Error:</b> ${err.message}`;
    }
    console.error('Boot error caught:', err);
  }
}

if (document.readyState === 'complete' || document.readyState === 'interactive') {
  setTimeout(bootApp, 10);
} else {
  window.addEventListener('DOMContentLoaded', bootApp);
}
