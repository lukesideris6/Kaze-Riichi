// -------------------------------------------------------------------------
// 13. DOM HUD & SENSEI COACH CONTROLLERS
// -------------------------------------------------------------------------
function setOpticalPreset(fov, pitch, isOrtho, yaw = 0, presetKey = '24') {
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
      ? 'px-2.5 py-1 rounded-lg font-semibold bg-emerald-600 text-white shadow ring-1 ring-emerald-300/40'
      : 'px-2.5 py-1 rounded-lg font-semibold bg-[#051c13] text-emerald-200 border border-emerald-500/30 hover:border-emerald-400';
  });

  tweenGroup.add({
    duration: 360,
    onUpdate: (s) => {
      state.fovDeg = startFov + (fov - startFov) * s;
      state.pitchDeg = startPitch + (pitch - startPitch) * s;
      state.yawDeg = startYaw + (yaw - startYaw) * s;
    }
  });
}

function toggleScoreHudCompact() {
  state.compactScoreHud = !state.compactScoreHud;
  const rootEl = document.getElementById('amos-console-hud-2d');
  const expEl = document.getElementById('hud2d-expanded-view');
  const colEl = document.getElementById('hud2d-compact-view');
  if (state.compactScoreHud) {
    if (expEl) expEl.classList.add('hidden');
    if (colEl) colEl.classList.remove('hidden');
    if (rootEl) {
      rootEl.classList.remove('w-[368px]', 'p-2.5');
      rootEl.classList.add('w-auto', 'p-1.5');
    }
  } else {
    if (colEl) colEl.classList.add('hidden');
    if (expEl) expEl.classList.remove('hidden');
    if (rootEl) {
      rootEl.classList.remove('w-auto', 'p-1.5');
      rootEl.classList.add('w-[368px]', 'p-2.5');
    }
  }
  audioEngine.play('clack', 0.35);
}

function update2DConsoleHud() {
  // Every value is mirrored in the expanded compass view and the compact column view
  const eachEl = (ids, fn) => ids.forEach(id => { const el = document.getElementById(id); if (el) fn(el); });
  const setText = (ids, txt) => eachEl(ids, el => { el.textContent = txt; });
  setText(['hud2d-round-text', 'hud2d-col-round'], `${state.roundWind || '東'}${['一','二','三','四'][(state.subRound || 1) - 1]}局`);
  setText(['hud2d-honba', 'hud2d-col-honba'], `${state.honbaCount || 0}`);
  const elRem = document.getElementById("hud2d-remaining"); if (elRem) elRem.textContent = `残 ${state.wallRemainingCount}`;
  const elColRem = document.getElementById("hud2d-col-remaining"); if (elColRem) elColRem.textContent = `${state.wallRemainingCount}`;
  setText(['hud2d-riichi-pot', 'hud2d-col-pot'], `${(state.riichiSticks || 0) * 1000}`);

  const winds = ['東', '南', '西', '北'];
  const colors = [
    'bg-emerald-950 text-emerald-300 border-emerald-500/40',
    'bg-sky-950 text-sky-300 border-sky-500/40',
    'bg-rose-950 text-rose-300 border-rose-500/40',
    'bg-teal-950 text-teal-300 border-teal-500/40'
  ];

  for (let s = 0; s < 4; s++) {
    setText([`hud2d-score-${s}`, `hud2d-col-score-${s}`], state.scores[s].toLocaleString());

    const isDealer = (state.dealerSeat === s);
    const wind = winds[(s - (state.dealerSeat || 0) + 4) % 4];
    const badgeClass = isDealer
      ? 'w-4 h-4 shrink-0 rounded bg-amber-500 text-black font-black flex items-center justify-center text-[9px] border border-amber-300 shadow'
      : `w-4 h-4 shrink-0 rounded ${colors[s]} font-extrabold flex items-center justify-center text-[9px] border`;
    eachEl([`hud2d-wind-${s}`, `hud2d-col-wind-${s}`], el => { el.textContent = wind; el.className = badgeClass; });
    eachEl([`hud2d-oya-${s}`, `hud2d-col-oya-${s}`], el => el.classList.toggle('hidden', !isDealer));

    const isTurn = state.currentTurn === s;
    [[`hud2d-seat-${s}`, 'ring-2'], [`hud2d-col-seat-${s}`, 'ring-1']].forEach(([id, ring]) =>
      eachEl([id], el => [ring, 'ring-amber-400', 'bg-amber-950/40'].forEach(c => el.classList.toggle(c, isTurn))));

    // Viewport side badges (Takahashi, Mutou, Seto)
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
    if (scEl) scEl.textContent = state.scores[s].toLocaleString();
    if (s >= 1) {
      const st = computeBotStance(s);
      const rkEl = document.getElementById(`bot-rank-${s}`);
      if (rkEl) {
        rkEl.textContent = st.rankLabel;
        rkEl.className = `text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${st.rankCls}`;
      }
      const stEl = document.getElementById(`bot-stance-${s}`);
      if (stEl) {
        stEl.textContent = st.badgeLabel;
        stEl.className = `inline-block text-[10px] px-1.5 py-0.5 rounded border font-semibold mt-0.5 ${st.badgeCls}`;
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
            return `<span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">${tag}: ${codes}</span>`;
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
    const showBlocks = state.showSensei && state.showHandShapes;
    blocksSlot.classList.toggle('hidden', !showBlocks);
    if (showBlocks) {
      const is14 = (state.hands[0].length % 3 === 2) && analysis.options.length > 0;
      const cutTile = is14 ? analysis.options[0].tile : null;
      const previewHand = cutTile ? state.hands[0].filter(t => t.uid !== cutTile.uid) : state.hands[0];
      const b = buildHandBlocks(previewHand, state.melds[0] || []);
      const chip = (label, cls, tiles) => `<div class="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border ${cls}"><span class="text-[10px] font-bold whitespace-nowrap">${label}</span><div class="flex items-center gap-0.5">${tiles.map(t => renderPhotoTile2D(t, 'sm')).join('')}</div></div>`;
      const parts = [];
      (b.openMelds || []).forEach(m => parts.push(chip('副露 Meld', 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200', m.tiles || [])));
      if (b.kind === 'chiitoi') {
        b.pairs.forEach(p => parts.push(chip('七対子 Pair', 'bg-amber-950/50 border-amber-400/40 text-amber-200', p)));
      } else if (b.kind === 'kokushi') {
        if (b.orphans.length) parts.push(chip('国士 Orphans', 'bg-purple-950/50 border-purple-400/40 text-purple-200', b.orphans));
      } else {
        b.melds.forEach(m => parts.push(chip('面子 Meld', 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300', m)));
        if (b.pair) parts.push(chip('雀頭 Pair', 'bg-amber-950/50 border-amber-400/40 text-amber-300', b.pair));
        b.taatsu.forEach(t => parts.push(chip(`搭子 ${t.label}`, 'bg-sky-950/50 border-sky-400/40 text-sky-300', t.tiles)));
      }
      if (b.floating.length) parts.push(chip('浮き牌 Float', 'bg-zinc-900/70 border-zinc-600/50 text-zinc-300', b.floating));
      const cutBadge = cutTile ? `<span class="text-[10px] text-emerald-300/80 font-mono">after cut ✂ ${cutTile.kanji}</span>` : '';
      blocksSlot.innerHTML = `<div class="flex items-center justify-between"><span class="text-[10px] font-bold uppercase tracking-wider text-emerald-300">🧩 5-Block Hand Shapes</span>${cutBadge}</div><div class="flex flex-wrap gap-1.5">${parts.join('')}</div>`;
    }
  }

  const topSlot = document.getElementById('sensei-top-discards');
  const is13TileWait = (state.hands[0].length % 3 === 1);
  topSlot.innerHTML = analysis.options.slice(0, 3).map((opt, rank) => {
    const handIdx = state.hands[0].findIndex(t => t.t34 === opt.tile.t34 && t.isAka === opt.tile.isAka);
    const validIdx = handIdx >= 0 ? handIdx : state.hands[0].findIndex(t => t.t34 === opt.tile.t34);
    const gen = getTileGenbutsuInfo(opt.tile.t34);
    const genPill = gen.safeAgainstRiichi.length > 0
      ? `<span class="px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/50 text-amber-300 text-[10px] font-bold">現物 Safe vs ${gen.safeAgainstRiichi.join(', ')}</span>`
      : gen.safeAgainst.length > 0
      ? `<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold">現物 Safe vs ${gen.safeAgainst.join(', ')}</span>`
      : '';
    const isTurn1DoraCut = (state.discards[0] || []).length === 0 && (opt.tile.isAka || getActiveDoraT34List().includes(opt.tile.t34));
    const jankiPill = isTurn1DoraCut
      ? `<span class="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-500/60 text-rose-300 text-[10px] font-bold" title="雀鬼流 第一打の掟: Avoid cutting Dora on Turn 1">👹 第一打ドラ Taboo</span>`
      : '';
    const waitsLabel = is13TileWait
      ? `<span class="text-amber-300/80">Waiting for draw (13 tiles)</span>`
      : opt.breaksShape
      ? `<span class="text-rose-400 font-semibold">Breaks shape (+1向聴)</span> • ${opt.outsList.slice(0, 4).join(', ') || 'No waits'}`
      : `Waits: ${opt.outsList.slice(0, 4).join(', ') || 'No immediate waits'}`;
    return `
      <div onclick="onPlayerDiscard(${validIdx})" class="cursor-pointer p-2 rounded-xl bg-[#041a10] border ${rank === 0 ? 'border-emerald-500/60' : 'border-emerald-500/20'} hover:border-emerald-400 flex items-center justify-between gap-2 transition">
        <div class="flex items-center gap-2 min-w-0">
          ${renderPhotoTile2D(opt.tile, 'sm')}
          <div class="min-w-0">
            <div class="text-xs font-bold text-white flex flex-wrap items-center gap-1.5">
              <span>#${rank + 1} Cut <span class="text-emerald-400 font-bold">${opt.tile.kanji}</span> (${opt.tile.code}) ${rank === 0 ? '★ Optimal' : ''}</span>
              ${genPill}${jankiPill}
            </div>
            <div class="text-[11px] text-emerald-200/60 truncate">
              ${waitsLabel}
            </div>
          </div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-xs font-mono font-bold ${opt.breaksShape && !is13TileWait ? 'text-rose-400' : 'text-emerald-400'}">${is13TileWait ? '—' : opt.outs + ' outs'}</div>
          <div class="text-[11px] text-zinc-400">${opt.afterShanten === 0 ? '聴牌' : opt.afterShanten + '向聴'}</div>
        </div>
      </div>
    `;
  }).join('');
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
    b.textContent = isVapor ? "✨ Bg: Vaporwave" : "🌌 Bg: Dark Void";
    b.className = isVapor
      ? "px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-500/20 text-purple-200 border border-purple-400/50 hover:bg-purple-500/35 transition shadow"
      : "px-2.5 py-1 rounded-lg text-xs font-bold bg-zinc-800 text-zinc-300 border border-zinc-600 hover:bg-zinc-700 transition shadow";
  }
  requestTableRedraw();
}

function toggleTableStyle() {
  state.tableStyle = state.tableStyle === 'rex3' ? 'classic' : 'rex3';
  const isRex = state.tableStyle === 'rex3';
  const btn = document.getElementById('btn-table-style');
  if (btn) {
    btn.textContent = isRex ? '🟢 Table: AMOS REX III' : '🀄 Table: Classic Felt';
    btn.className = isRex
      ? 'px-2.5 py-1 rounded-lg text-xs font-extrabold bg-emerald-500 text-black border border-emerald-200 hover:bg-emerald-400 transition shadow-md'
      : 'px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/50 hover:bg-emerald-500/35 transition shadow';
  }
  requestTableRedraw();
}

function toggleHandShapes() {
  state.showHandShapes = !state.showHandShapes;
  try { localStorage.setItem('kaze_show_shapes', String(state.showHandShapes)); } catch (_) {}
  const btn = document.getElementById('btn-toggle-shapes');
  if (btn) {
    btn.className = state.showHandShapes
      ? 'px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-600 text-white border border-emerald-400/50 shadow transition'
      : 'px-2 py-0.5 rounded text-[11px] font-semibold bg-black/40 text-emerald-300 border border-emerald-500/30 hover:text-white transition';
  }
  syncDomHud();
}

function toggleSensei() {
  state.showSensei = !state.showSensei;
  document.getElementById('btn-sensei').textContent = `✨ Sensei HUD: ${state.showSensei ? 'ON' : 'OFF'}`;
  syncDomHud();
  requestTableRedraw();
}

// -------------------------------------------------------------------------
// 14. SENSEI KNOWLEDGE BASE: ARTICLES & MASTER GUIDES CONTROLLER
// -------------------------------------------------------------------------
function switchSenseiTab(tabName) {
  const vLive = document.getElementById('sensei-view-live');
  const vArticles = document.getElementById('sensei-view-articles');
  const bLive = document.getElementById('tab-btn-live');
  const bArticles = document.getElementById('tab-btn-articles');

  if (tabName === 'articles') {
    if (vLive) vLive.classList.add('hidden');
    if (vArticles) vArticles.classList.remove('hidden');
    if (bLive) {
      bLive.className = 'px-2.5 py-0.5 rounded font-semibold text-emerald-300 hover:text-white transition';
    }
    if (bArticles) {
      bArticles.className = 'px-2.5 py-0.5 rounded font-bold bg-emerald-600 text-white shadow transition';
    }
  } else {
    if (vLive) vLive.classList.remove('hidden');
    if (vArticles) vArticles.classList.add('hidden');
    if (bLive) {
      bLive.className = 'px-2.5 py-0.5 rounded font-bold bg-emerald-600 text-white shadow transition';
    }
    if (bArticles) {
      bArticles.className = 'px-2.5 py-0.5 rounded font-semibold text-emerald-300 hover:text-white transition';
    }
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

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeFullScreenCheatSheet();
});

function switchArticle(artId) {
  const list = ['starter', 'defense', 'furiten', 'janki', 'yaku', 'fu', 'scoring', 'cheatsheet'];
  list.forEach(id => {
    const el = document.getElementById('art-content-' + id);
    const btn = document.getElementById('art-btn-' + id);
    if (!el || !btn) return;
    if (id === artId) {
      el.classList.remove('hidden');
      btn.className = 'px-2.5 py-1 rounded-lg font-bold bg-emerald-600 text-white shadow';
    } else {
      el.classList.add('hidden');
      btn.className = 'px-2.5 py-1 rounded-lg font-semibold text-emerald-200 hover:bg-white/10';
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
    ["リーチ (立直)", 0, "1 翻 • 門前のみ", "Declare ready hand (聴牌・テンパイ) with a 1,000-pt stick deposit. Unlocks 一発 (イッパツ) and 裏ドラ (ウラドラ)."],
    ["イッパツ (一発)", 0, "1 翻 • リーチ特典", "One-Shot Win: Win by ツモ or ロン within 1 uncalled turn cycle after declaring リーチ (立直) (cancelled if any player calls チー・ポン・カン)."],
    ["メンゼンツモ (門前清自摸和)", 0, "1 翻 • 門前のみ", "門前清自摸和 (メンゼンツモ): Winning by self-draw (ツモ) with a completely concealed hand (暗槓・アンカン allowed)."],
    ["タンヤオ (断么九)", 1, "1 翻 • 門前 / 喰いタン", "All Simples: Only numbered tiles 2–8 (中張牌). Zero terminals (1, 9) and zero winds/dragons (喰いタン enabled)."],
    ["ピンフ (平和)", 0, "1 翻 • 門前のみ", "All 4 sets are sequences (順子・シュンツ), valueless pair (non-三元牌, non-場風/自風), two-sided 両面 (リャンメン) wait (20 符 ツモ / 30 符 ロン)."],
    ["ヤクハイ (役牌)", 1, "1 翻 Each • 門前 / 副露", "Triplet/Quad of 白 (ハク), 發 (ハツ), 中 (チュン), 場風 (ばかぜ), or 自風 (じかぜ). Double wind (連風牌・ダブ東/ダブ南) stacks to 2 翻!"],
    ["イーペーコー (一盃口)", 0, "1 翻 • 門前のみ", "Pure Double Sequence: Two identical sequences (順子) in the same suit (e.g., 234m + 234m)."],
    ["リンシャンカイホウ (嶺上開花)", 1, "1 翻 • 偶発役", "嶺上開花 (リンシャンカイホウ — After a カン): Winning by ツモ on the 王牌 (ワンパイ) replacement tile drawn immediately after calling any カン."],
    ["チャンカン (槍槓)", 1, "1 翻 • 偶発役", "Robbing a カン: Calling ロン on the tile an opponent adds to upgrade an open ポン into a 加槓 (カカン)."],
    ["ハイテイ / ホウテイ (海底摸月・河底撈魚)", 1, "1 翻 • 偶発役", "<strong>海底摸月 (ハイテイラオユエ):</strong> ツモ on the very last drawable tile of the live wall. <strong>河底撈魚 (ホウテイラオユイ):</strong> ロン on the final discard of the hand."],
  ] },
  { head: "text-amber-400", title: "2-翻 役 (二翻役 — 喰い下がり Open Penalty Shown)", card: 0, items: [
    ["ダブルリーチ (ダブル立直)", 0, "2 翻 • 1巡目門前", "Declaring リーチ (立直) on your very first discard of the round before any チー, ポン, or カン has been called."],
    ["チートイツ (七対子)", 0, "2 翻 • 門前のみ (25符)", "Seven Unique Pairs: 7 distinct pairs (対子・トイツ; 4 identical tiles do not count as 2 pairs). Fixed 25 符."],
    ["サンショクドウジュン (三色同順)", 2, "2 翻 (副露 1 翻)", "Mixed Triple Sequence: The exact same numerical sequence across all 3 suits (e.g., 234m, 234p, 234s)."],
    ["イッツー (一気通貫)", 2, "2 翻 (副露 1 翻)", "Pure Straight: 1-2-3, 4-5-6, and 7-8-9 all within a single suit."],
    ["チャンタ (混全帯幺九)", 2, "2 翻 (副露 1 翻)", "Half Outside Hand: Every set (at least 1 順子) and the pair contains a terminal (1, 9) or honor tile (字牌)."],
    ["トイトイ (対々和)", 1, "2 翻 • 門前 / 副露", "All Triplets: All 4 sets are triplets/quads (刻子・槓子, zero sequences) plus 1 pair."],
    ["サンアンコウ (三暗刻)", 1, "2 翻 • 門前 / 副露", "Three Concealed Triplets: 3 concealed triplets/quads (暗刻・暗槓) formed in hand without calling them."],
    ["サンショクドウコウ (三色同刻)", 1, "2 翻 • 門前 / 副露", "Triple Triplets: Triplets (刻子) of the same number in all 3 suits (e.g., 777m, 777p, 777s)."],
    ["サンカンツ (三槓子)", 1, "2 翻 • 門前 / 副露", "Three Quads: 3 カン (any combination of 暗槓・アンカン, 大明槓・ダイミンカン, or 加槓・カカン) declared by the winner."],
    ["ホンロウトウ (混老頭)", 1, "2 翻 • 常に+対々和/七対子", "All Terminals &amp; Honors: Hand consists 100% of 1s, 9s, winds, and dragons (么九牌; always stacks with 対々和・トイトイ or 七対子・チートイツ for 4+ 翻)."],
    ["ショウサンゲン (小三元)", 1, "2 翻 (+2 役牌 = 計4翻〜)", "Little Three Dragons: Two dragon triplets/quads plus the third dragon as the pair (always combines with 2× 役牌・ヤクハイ for at least 4 翻).", 1],
  ] },
  { head: "text-sky-400", title: "3〜6-翻 上位役 (三翻〜六翻役)", card: 0, items: [
    ["ホンイツ (混一色)", 3, "3 翻 (副露 2 翻)", "Half Flush: Hand formed using only one numbered suit plus honor tiles (字牌・ジハイ)."],
    ["ジュンチャン (純全帯幺九)", 3, "3 翻 (副露 2 翻)", "Pure Outside Hand: Every single set and the pair contains a terminal (老頭牌 1 or 9) with zero honors (e.g., 123, 789, 111, 99)."],
    ["リャンペーコー (二盃口)", 0, "3 翻 • 門前のみ", "Twice Pure Double Sequence: Two separate pairs of identical sequences (4 順子 total; supersedes 七対子・チートイツ)."],
    ["チンイツ (清一色)", 3, "6 翻 (副露 5 翻)", "Full Flush: Entire 14-tile hand composed purely of a single suit (萬子・筒子・索子) with zero honors."],
  ] },
  { head: "text-amber-300", title: "✨ ドラ・懸賞牌 (ボーナス翻 — 要1役以上)", card: 1, items: [
    ["ドラ (表ドラ・オモテドラ)", 4, "+1 翻 / 枚", "The tile immediately following the face-up 王牌 (ワンパイ) indicator in sequence (9 wraps to 1; 東→南→西→北→東; 白→發→中→白)."],
    ["アカドラ (赤ドラ / 赤五)", 5, "+1 翻 / 赤5", "4 Red Fives in the 136-tile deck (1× <code class=\"text-rose-300\">0m</code>, 2× <code class=\"text-rose-300\">0p</code>, 1× <code class=\"text-rose-300\">0s</code>). Each adds +1 翻 automatically."],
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
    sec.items.map(([name, tagIdx, tag, desc, wide]) => `<div class="p-2 rounded-lg ${YAKU_CARD_CLS[sec.card][0]} space-y-0.5${wide ? ' md:col-span-2' : ''}"><div class="flex items-center justify-between font-bold ${YAKU_CARD_CLS[sec.card][1]}"><span>${name}</span><span class="text-[10px] px-1.5 py-0.2 rounded ${YAKU_TAG_CLS[tagIdx]}">${tag}</span></div><p class="text-[11px] text-zinc-300">${desc}</p></div>`).join('') + '</div></div>').join('');
}

// Compact score rows: [name, row bg + border, name class, score class]
const COMPACT_HUD_ROWS = [
  [PLAYER_NAMES[0], 'bg-[#062417] border-emerald-400/70', 'font-black text-amber-300', 'font-extrabold text-emerald-300'],
  [PLAYER_NAMES[1], 'bg-[#04150e] border-zinc-700/60', 'font-bold text-zinc-200', 'font-bold text-sky-400'],
  [PLAYER_NAMES[2], 'bg-[#04150e] border-zinc-700/60', 'font-bold text-zinc-200', 'font-bold text-rose-300'],
  [PLAYER_NAMES[3], 'bg-[#04150e] border-zinc-700/60', 'font-bold text-zinc-200', 'font-bold text-emerald-400']
];
function renderHudTemplates() {
  const rows = document.getElementById('hud2d-col-rows');
  if (rows) rows.innerHTML = COMPACT_HUD_ROWS.map(([name, box, nameCls, scoreCls], s) => `<div id="hud2d-col-seat-${s}" class="flex items-center justify-between px-2 py-1 rounded border ${box}"><div class="flex items-center gap-1.5"><span id="hud2d-col-wind-${s}" class="w-4 h-4 shrink-0 rounded"></span><span class="text-[11px] ${nameCls}">${name}</span><span id="hud2d-col-oya-${s}" class="px-1 py-0.2 rounded bg-amber-500 text-black font-black text-[8px] leading-none hidden">親</span></div><span id="hud2d-col-score-${s}" class="font-mono text-[11px] ${scoreCls}">25,000</span></div>`).join('');
  const cards = document.getElementById('bot-cards');
  if (cards) cards.outerHTML = [1, 2, 3].map(s => { const p = BOT_PERSONAS[s]; const c = p.color; return `<div id="bot-card-${s}" class="p-2.5 rounded-xl bg-[#041a10] border border-${c}-500/30 space-y-1.5"><div class="flex items-start justify-between gap-2"><div class="flex items-start gap-2 min-w-0"><span id="vp-wind-${s}" class="w-5 h-5 mt-0.5 shrink-0 rounded ${p.windBg} text-${c}-200 font-bold flex items-center justify-center text-[10px] border border-${c}-400/40"></span><div class="min-w-0"><div class="font-bold text-${c}-300 flex items-center gap-1.5"><span class="truncate">${p.title}</span><span id="vp-oya-${s}" class="px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] leading-none shrink-0 hidden">親</span></div><div id="bot-desc-${s}" class="text-[11px] text-zinc-300/90 leading-snug mt-0.5">${p.baseDesc}</div></div></div><div class="text-right shrink-0"><div class="flex items-center justify-end gap-1.5"><span id="bot-rank-${s}" class="text-[9px] font-extrabold px-1.5 py-0.5 rounded border bg-zinc-700/60 text-zinc-200 border-zinc-500/40">2nd</span><span id="seat-score-${s}" class="font-mono font-bold text-xs ${p.scoreCls}">25,000</span></div><span id="bot-stance-${s}" class="inline-block text-[10px] px-1.5 py-0.5 rounded border bg-${c}-500/20 text-${c}-300 border-${c}-400/30 font-semibold mt-1">${p.tag}</span></div></div><div id="bot-melds-${s}" class="hidden flex flex-wrap items-center gap-1.5 pt-0.5"></div><div id="bot-speech-${s}" class="text-[11px] text-${c}-100/90 italic bg-black/40 border border-${c}-500/20 rounded-lg py-1 px-2">${p.openingLine}</div></div>`; }).join('');
}

function bootApp() {
  if (window._booted) return;
  window._booted = true;
  renderYakuGuide();
  renderHudTemplates();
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
