function getViableRiichiDiscards(handTiles, openMelds = 0) {
  if (openMelds > 0) return [];
  const analysis = analyzeUkeire(handTiles, openMelds);
  // Valid Riichi discard must transition the hand to Tenpai (0-shanten) with at least 1 winning wait (outs > 0)
  return analysis.options.filter(o => o.afterShanten === 0 && o.outs > 0);
}

function getDoraFromInd(ind34) {
  if (ind34 <= 8) return ind34 === 8 ? 0 : ind34 + 1;
  if (ind34 <= 17) return ind34 === 17 ? 9 : ind34 + 1;
  if (ind34 <= 26) return ind34 === 26 ? 18 : ind34 + 1;
  if (ind34 <= 30) return ind34 === 30 ? 27 : ind34 + 1;
  return ind34 === 33 ? 31 : ind34 + 1;
}

function tilesToCounts(tiles) {
  const c = new Array(34).fill(0);
  for (const t of tiles) c[t.t34]++;
  return c;
}

function calcShanten(counts, openMelds = 0, out = null) {
  let best = 8 - openMelds * 2;
  let bestMelds = -1;
  const c = counts.slice();
  const curMelds = out ? [] : null;
  const curTaatsu = out ? [] : null;
  let curPair = null;

  function dfs(idx, melds, taatsu, pair) {
    while (idx < 34 && c[idx] === 0) idx++;
    if (idx >= 34) {
      const t = Math.min(Math.max(0, 4 - openMelds - melds), taatsu);
      const s = 8 - openMelds * 2 - melds * 2 - t - (pair ? 1 : 0);
      if (s < best || (out && s === best && melds > bestMelds)) {
        best = s;
        bestMelds = melds;
        if (out) {
          out.kind = 'standard';
          out.shanten = s;
          out.melds = curMelds.slice();
          out.pair = curPair ? curPair.slice() : null;
          out.taatsu = curTaatsu.slice(0, t);
        }
      }
      return;
    }
    const isSuit = idx < 27;
    const suitEnd = isSuit ? Math.floor(idx / 9) * 9 + 8 : idx;
    if (c[idx] >= 3) {
      c[idx] -= 3;
      if (out) curMelds.push([idx, idx, idx]);
      dfs(idx, melds + 1, taatsu, pair);
      if (out) curMelds.pop();
      c[idx] += 3;
    }
    if (isSuit && idx + 2 <= suitEnd && c[idx + 1] > 0 && c[idx + 2] > 0) {
      c[idx]--; c[idx + 1]--; c[idx + 2]--;
      if (out) curMelds.push([idx, idx + 1, idx + 2]);
      dfs(idx, melds + 1, taatsu, pair);
      if (out) curMelds.pop();
      c[idx]++; c[idx + 1]++; c[idx + 2]++;
    }
    if (!pair && c[idx] >= 2) {
      c[idx] -= 2;
      if (out) curPair = [idx, idx];
      dfs(idx, melds, taatsu, true);
      if (out) curPair = null;
      c[idx] += 2;
    }
    if (c[idx] >= 2 && openMelds + melds + taatsu < 4) {
      c[idx] -= 2;
      if (out) curTaatsu.push([idx, idx]);
      dfs(idx, melds, taatsu + 1, pair);
      if (out) curTaatsu.pop();
      c[idx] += 2;
    }
    if (isSuit && idx + 1 <= suitEnd && c[idx + 1] > 0 && openMelds + melds + taatsu < 4) {
      c[idx]--; c[idx + 1]--;
      if (out) curTaatsu.push([idx, idx + 1]);
      dfs(idx, melds, taatsu + 1, pair);
      if (out) curTaatsu.pop();
      c[idx]++; c[idx + 1]++;
    }
    if (isSuit && idx + 2 <= suitEnd && c[idx + 2] > 0 && openMelds + melds + taatsu < 4) {
      c[idx]--; c[idx + 2]--;
      if (out) curTaatsu.push([idx, idx + 2]);
      dfs(idx, melds, taatsu + 1, pair);
      if (out) curTaatsu.pop();
      c[idx]++; c[idx + 2]++;
    }
    const sv = c[idx]; c[idx] = 0; dfs(idx + 1, melds, taatsu, pair); c[idx] = sv;
  }
  dfs(0, 0, 0, false);

  if (openMelds === 0) {
    let pairs = 0, kinds = 0;
    for (let i = 0; i < 34; i++) {
      if (counts[i] > 0) kinds++;
      if (counts[i] >= 2) pairs++;
    }
    const chiitoiSh = 6 - pairs + (kinds < 7 ? 7 - kinds : 0);
    if (chiitoiSh < best) {
      best = chiitoiSh;
      if (out) {
        out.kind = 'chiitoi';
        out.shanten = chiitoiSh;
        out.melds = [];
        out.pair = null;
        out.taatsu = [];
        out.pairs = [];
        for (let i = 0; i < 34; i++) if (counts[i] >= 2) out.pairs.push([i, i]);
      }
    }

    const th = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
    let kKinds = 0, kPair = 0;
    for (const idx of th) {
      if (counts[idx] > 0) kKinds++;
      if (counts[idx] >= 2) kPair = 1;
    }
    const kokushiSh = 13 - kKinds - kPair;
    if (kokushiSh < best) {
      best = kokushiSh;
      if (out) {
        out.kind = 'kokushi';
        out.shanten = kokushiSh;
        out.melds = [];
        out.pair = null;
        out.taatsu = [];
        out.kokushiCount = kKinds;
        out.kokushiHasPair = kPair > 0;
      }
    }
  }
  return best;
}

function labelTaatsu([a, b]) {
  if (a === b) return '対子';
  if (b - a === 2) return '嵌張';
  const n = a % 9;
  return (n === 0 || n === 7) ? '辺張' : '両面';
}

function buildHandBlocks(handTiles, openMelds = []) {
  const out = { kind: 'standard', shanten: 8, melds: [], pair: null, taatsu: [] };
  calcShanten(tilesToCounts(handTiles), openMelds.length, out);
  const pool = handTiles.slice();
  const take = (t34) => {
    let i = pool.findIndex(t => t.t34 === t34 && !t.isAka);
    if (i < 0) i = pool.findIndex(t => t.t34 === t34);
    return i >= 0 ? pool.splice(i, 1)[0] : null;
  };
  const takeGroup = (arr) => arr.map(take).filter(Boolean);

  if (out.kind === 'chiitoi') {
    const pairs = (out.pairs || []).map(takeGroup);
    return { kind: 'chiitoi', shanten: out.shanten, pairs, floating: pool, openMelds };
  }
  if (out.kind === 'kokushi') {
    const thSet = new Set([0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33]);
    const orphans = [];
    const floating = [];
    const seen = {};
    for (const t of pool) {
      if (thSet.has(t.t34) && (seen[t.t34] || 0) < (out.kokushiHasPair ? 2 : 1)) {
        orphans.push(t);
        seen[t.t34] = (seen[t.t34] || 0) + 1;
      } else {
        floating.push(t);
      }
    }
    return { kind: 'kokushi', shanten: out.shanten, orphans, floating, openMelds };
  }
  const melds = out.melds.map(takeGroup);
  const pair = out.pair ? takeGroup(out.pair) : null;
  const taatsu = out.taatsu.map(g => ({ tiles: takeGroup(g), label: labelTaatsu(g) }));
  return { kind: 'standard', shanten: out.shanten, melds, pair, taatsu, floating: pool, openMelds };
}

function getTileGenbutsuInfo(t34) {
  const oppNames = { 1: PLAYER_NAMES[1], 2: PLAYER_NAMES[2], 3: PLAYER_NAMES[3] };
  const safeAgainst = [];
  const safeAgainstRiichi = [];
  for (let s = 1; s <= 3; s++) {
    const inRiver = state.discards[s] && state.discards[s].some(d => d.t34 === t34);
    if (inRiver) {
      if (state.riichiDeclared[s]) {
        safeAgainstRiichi.push(oppNames[s] + ' (立直)');
      } else {
        safeAgainst.push(oppNames[s]);
      }
    }
  }
  return { safeAgainst, safeAgainstRiichi, allSafe: [...safeAgainstRiichi, ...safeAgainst] };
}

function getTileDefenseInfo(t34, isAka = false, handTiles = null) {
  const riichiSeats = (typeof state !== 'undefined' && state.riichiDeclared)
    ? [1, 2, 3].filter(s => state.riichiDeclared[s])
    : [];
  if (riichiSeats.length === 0) return { activeRiichi: false, grade: 'none', label: '' };

  const doraList = (typeof getActiveDoraT34List === 'function') ? getActiveDoraT34List() : [];
  const isDora = !!isAka || doraList.includes(t34);

  if (t34 < 27) {
    const suitBase = Math.floor(t34 / 9) * 9;
    const num = (t34 % 9) + 1;

    // 1. Kabe / No-Chance check (4 visible wall tiles block outer waits)
    const handCounts = new Array(34).fill(0);
    if (Array.isArray(handTiles)) {
      for (const ht of handTiles) handCounts[ht.t34]++;
    }
    const vis = (d) => handCounts[d] + ((typeof countVisibleCopiesOnTable === 'function') ? countVisibleCopiesOnTable(d) : 0);
    const isKabe =
      ((num === 1 || num === 2) && vis(suitBase + 1) >= 4) ||
      (num === 1 && vis(suitBase + 2) >= 4) ||
      ((num === 8 || num === 9) && vis(suitBase + 7) >= 4) ||
      (num === 9 && vis(suitBase + 6) >= 4);
    if (isKabe) return { activeRiichi: true, grade: 'kabe', label: 'カベ Kabe' };

    // 2. Suji check against every active Riichi opponent's river
    const isSujiForSeat = (s) => {
      const river = new Set((state.discards[s] || []).map(d => d.t34));
      if (num === 1) return river.has(suitBase + 3);
      if (num === 2) return river.has(suitBase + 4);
      if (num === 3) return river.has(suitBase + 5);
      if (num === 7) return river.has(suitBase + 3);
      if (num === 8) return river.has(suitBase + 4);
      if (num === 9) return river.has(suitBase + 5);
      if (num === 4) return river.has(suitBase + 0) && river.has(suitBase + 6);
      if (num === 5) return river.has(suitBase + 1) && river.has(suitBase + 7);
      if (num === 6) return river.has(suitBase + 2) && river.has(suitBase + 8);
      return false;
    };
    if (riichiSeats.every(isSujiForSeat)) return { activeRiichi: true, grade: 'suji', label: 'スジ Suji' };

    // 3. Danger warnings vs Riichi
    if (isDora) return { activeRiichi: true, grade: 'danger', label: '⚠️ 危険 Dora vs 立直' };
    if (num >= 4 && num <= 6) return { activeRiichi: true, grade: 'danger', label: '⚠️ 危険 Middle vs 立直' };
  } else if (isDora) {
    return { activeRiichi: true, grade: 'danger', label: '⚠️ 危険 Dora vs 立直' };
  }

  return { activeRiichi: true, grade: 'neutral', label: '' };
}

function scoreHandWaitQuality(remTiles) {
  if (!Array.isArray(remTiles) || remTiles.length === 0 || typeof buildHandBlocks !== 'function') return 0;
  const b = buildHandBlocks(remTiles, []);
  if (!b || b.kind !== 'standard') return 0;

  const hasTerm = (tiles) => tiles.some(t => t.term);
  const allCompleteHaveTerm =
    b.melds.every(hasTerm) && (!b.pair || hasTerm(b.pair));
  const termBlockCount =
    b.melds.filter(hasTerm).length +
    (b.pair && hasTerm(b.pair) ? 1 : 0) +
    b.taatsu.filter(t => hasTerm(t.tiles)).length;
  const isChantaTarget = allCompleteHaveTerm && termBlockCount >= 3;
  const isTanyaoTarget = !isChantaTarget && remTiles.every(t => !t.term);

  // Check if a single suit + honors dominates the hand (Honitsu / Chinitsu path)
  const suitCounts = { m: 0, p: 0, s: 0, z: 0 };
  for (const t of remTiles) {
    if (suitCounts[t.suit] !== undefined) suitCounts[t.suit]++;
  }
  let honitsuSuit = null;
  for (const s of ['m', 'p', 's']) {
    if (suitCounts[s] + suitCounts.z >= 10) {
      honitsuSuit = s;
      break;
    }
  }

  let score = 0;
  for (const tt of b.taatsu) {
    if (!tt.tiles || tt.tiles.length < 2) continue;
    const nums = tt.tiles.map(t => t.num).sort((a, b) => a - b);
    const key = `${nums[0]}${nums[1]}`;
    const isRyanmen = tt.label && tt.label.includes('両面');

    if (isChantaTarget) {
      if (key === '12' || key === '13' || key === '79' || key === '89') score += 4;
      else if (key === '23' || key === '78') score += 1;
    } else if (isTanyaoTarget) {
      if (key === '34' || key === '45' || key === '56') score += 4;
      else if (key === '35' || key === '46' || key === '57') score += 3;
      else if (key === '23' || key === '78') score += 2;
    } else if (isRyanmen) {
      score += 2;
    }

    if (honitsuSuit && tt.tiles[0].suit === honitsuSuit) score += 2;
  }
  return score;
}

function analyzeUkeire(handTiles, openMelds = 0) {
  const counts = tilesToCounts(handTiles);
  const curShanten = calcShanten(counts, openMelds);
  const seen = new Set();
  const options = [];

  // True live-tile counts: subtract visible copies across rivers, melds, and Dora indicators
  const visibleTable = new Array(34).fill(0);
  if (typeof countVisibleCopiesOnTable === 'function') {
    for (let d = 0; d < 34; d++) visibleTable[d] = countVisibleCopiesOnTable(d);
  }

  const doraSet = new Set((typeof getActiveDoraT34List === 'function') ? getActiveDoraT34List() : []);
  const doraAdjSet = new Set();
  for (const dt of doraSet) {
    if (dt < 27) {
      const num = (dt % 9) + 1;
      if (num > 1) doraAdjSet.add(dt - 1);
      if (num < 9) doraAdjSet.add(dt + 1);
    }
  }

  for (const tile of handTiles) {
    const key = tile.t34 + (tile.isAka ? '_a' : '');
    if (seen.has(key)) continue;
    seen.add(key);

    counts[tile.t34]--;
    const afterShanten = calcShanten(counts, openMelds);
    const breaksShape = afterShanten > curShanten;
    let outs = 0;
    const outsList = [];

    const waitTiles = [];
    for (let d = 0; d < 34; d++) {
      if (counts[d] >= 4) continue;
      counts[d]++;
      const ns = calcShanten(counts, openMelds);
      counts[d]--;
      if (ns < afterShanten) {
        const rem = Math.max(0, 4 - counts[d] - visibleTable[d] - (d === tile.t34 ? 1 : 0));
        if (rem > 0) {
          outs += rem;
          outsList.push(TILE_META[d].code + '×' + rem);
          waitTiles.push({ t34: d, rem, meta: TILE_META[d] });
        }
      }
    }
    counts[tile.t34]++;
    const yakuWaitScore = scoreHandWaitQuality(handTiles.filter(ht => ht !== tile));
    options.push({ tile, afterShanten, breaksShape, outs, outsList, waitTiles, yakuWaitScore });
  }

  const roundWind34 = (typeof state !== 'undefined' && state.roundWind === '南') ? 28 : 27;
  const seatWind34 = (typeof state !== 'undefined') ? (27 + ((0 - (state.dealerSeat || 0) + 4) % 4)) : 27;

  const doraValue = (tile) => (tile.isAka ? 1 : 0) + (doraSet.has(tile.t34) ? 1 : 0);

  // Higher = discard first when shanten, outs, and Dora value are tied
  function discardTiePriority(tile) {
    const t = tile.t34;
    if (t >= 27 && t <= 30) {
      const isRound = t === roundWind34;
      const isSeat = t === seatWind34;
      if (isRound && isSeat) return 1; // 2-han double wind (連風牌)
      if (isRound || isSeat) return 2; // 1-han value wind
      return 4;                        // Valueless guest wind (オタ風)
    }
    if (t >= 31 && t <= 33) return 2;  // 1-han dragon (三元牌)
    if (tile.term) return 3;           // Numbered terminal (1 or 9)
    return 0;                          // Simple (2–8)
  }

  options.sort((a, b) => {
    if (a.afterShanten !== b.afterShanten) return a.afterShanten - b.afterShanten;
    if (b.outs !== a.outs) return b.outs - a.outs;
    const dDiff = doraValue(a.tile) - doraValue(b.tile);
    if (dDiff !== 0) return dDiff;
    const wDiff = b.yakuWaitScore - a.yakuWaitScore;
    if (wDiff !== 0) return wDiff;
    const pDiff = discardTiePriority(b.tile) - discardTiePriority(a.tile);
    if (pDiff !== 0) return pDiff;
    return (doraAdjSet.has(a.tile.t34) ? 1 : 0) - (doraAdjSet.has(b.tile.t34) ? 1 : 0);
  });
  return { curShanten, options };
}
