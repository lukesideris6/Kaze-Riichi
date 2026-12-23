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

function analyzeUkeire(handTiles, openMelds = 0) {
  const counts = tilesToCounts(handTiles);
  const curShanten = calcShanten(counts, openMelds);
  const seen = new Set();
  const options = [];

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
        const rem = Math.max(0, 4 - counts[d] - (d === tile.t34 ? 1 : 0));
        if (rem > 0) {
          outs += rem;
          outsList.push(TILE_META[d].code + '×' + rem);
          waitTiles.push({ t34: d, rem, meta: TILE_META[d] });
        }
      }
    }
    counts[tile.t34]++;
    options.push({ tile, afterShanten, breaksShape, outs, outsList, waitTiles });
  }

  options.sort((a, b) => {
    if (a.afterShanten !== b.afterShanten) return a.afterShanten - b.afterShanten;
    if (b.outs !== a.outs) return b.outs - a.outs;
    return (b.tile.term ? 1 : 0) - (a.tile.term ? 1 : 0);
  });
  return { curShanten, options };
}
