/**
 * KAZE // RIICHI CLUB — Authentic Shanten, Ukeire (Tile Efficiency) & Yaku/Han Evaluator
 * Supports Standard (4 melds + 1 pair), Chiitoitsu (7 Pairs), and Kokushi Musou (13 Orphans).
 */

import { TILE_META, getDoraFromIndicator } from './tiles.js';

export function tilesToCounts(tiles) {
  const counts = new Array(34).fill(0);
  for (const t of tiles) counts[t.t34]++;
  return counts;
}

/**
 * Calculates exact shanten (-1 = Agari/Win, 0 = Tenpai/Ready, 1 = Iishanten, etc.)
 * @param {number[]} counts - 34-element array of closed hand tile counts
 * @param {number} openMelds - number of called open melds (Pon/Chi/Kan)
 */
export function calculateShanten(counts, openMelds = 0) {
  let minShanten = calculateStandardShanten(counts, openMelds);
  if (openMelds === 0) {
    minShanten = Math.min(
      minShanten,
      calculateChiitoitsuShanten(counts),
      calculateKokushiShanten(counts)
    );
  }
  return minShanten;
}

export function calculateChiitoitsuShanten(counts) {
  let pairs = 0;
  let kinds = 0;
  for (let i = 0; i < 34; i++) {
    if (counts[i] > 0) kinds++;
    if (counts[i] >= 2) pairs++;
  }
  const penalty = kinds < 7 ? 7 - kinds : 0;
  return 6 - pairs + penalty;
}

export function calculateKokushiShanten(counts) {
  const yaochuu = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  let unique = 0;
  let hasPair = 0;
  for (const idx of yaochuu) {
    if (counts[idx] >= 1) unique++;
    if (counts[idx] >= 2) hasPair = 1;
  }
  return 13 - unique - hasPair;
}

export function calculateStandardShanten(counts, openMelds = 0) {
  let best = 8 - openMelds * 2;
  const c = counts.slice();

  function search(idx, melds, taatsu, hasPair) {
    // Advance to next non-empty tile
    while (idx < 34 && c[idx] === 0) idx++;
    if (idx >= 34) {
      const maxTaatsu = Math.min(4 - melds, taatsu);
      const current = 8 - melds * 2 - maxTaatsu - (hasPair ? 1 : 0);
      if (current < best) best = current;
      return;
    }

    // Upper bound pruning
    const remainingCap = Math.min(4 - melds, taatsu);
    if (8 - melds * 2 - remainingCap - (hasPair ? 1 : 0) >= best && c[idx] < 2) {
      // still explore but keep fast
    }

    const isSuit = idx < 27;
    const suitEnd = isSuit ? Math.floor(idx / 9) * 9 + 8 : idx;

    // 1. Try Koutsu (Triplet)
    if (c[idx] >= 3) {
      c[idx] -= 3;
      search(idx, melds + 1, taatsu, hasPair);
      c[idx] += 3;
    }

    // 2. Try Shuntsu (Sequence)
    if (isSuit && idx + 2 <= suitEnd && c[idx + 1] > 0 && c[idx + 2] > 0) {
      c[idx]--; c[idx + 1]--; c[idx + 2]--;
      search(idx, melds + 1, taatsu, hasPair);
      c[idx]++; c[idx + 1]++; c[idx + 2]++;
    }

    // 3. Try Pair (Jantou)
    if (!hasPair && c[idx] >= 2) {
      c[idx] -= 2;
      search(idx, melds, taatsu, true);
      c[idx] += 2;
    }

    // 4. Try Pair as Taatsu
    if (c[idx] >= 2 && melds + taatsu < 4) {
      c[idx] -= 2;
      search(idx, melds, taatsu + 1, hasPair);
      c[idx] += 2;
    }

    // 5. Try Ryanmen / Penchan Taatsu (adjacent)
    if (isSuit && idx + 1 <= suitEnd && c[idx + 1] > 0 && melds + taatsu < 4) {
      c[idx]--; c[idx + 1]--;
      search(idx, melds, taatsu + 1, hasPair);
      c[idx]++; c[idx + 1]++;
    }

    // 6. Try Kanchan Taatsu (gap of 1)
    if (isSuit && idx + 2 <= suitEnd && c[idx + 2] > 0 && melds + taatsu < 4) {
      c[idx]--; c[idx + 2]--;
      search(idx, melds, taatsu + 1, hasPair);
      c[idx]++; c[idx + 2]++;
    }

    // 7. Skip isolated tile
    const saved = c[idx];
    c[idx] = 0;
    search(idx + 1, melds, taatsu, hasPair);
    c[idx] = saved;
  }

  search(0, openMelds, 0, false);
  return best;
}

/**
 * Analyzes every discard option in a 14-tile (or 3n+2) hand and returns Ukeire (tile acceptance)
 * and exact improving tiles.
 */
export function analyzeDiscardUkeire(handTiles, openMelds = 0, visibleCounts = null) {
  const baseCounts = tilesToCounts(handTiles);
  const currentShanten = calculateShanten(baseCounts, openMelds);
  const seen = new Set();
  const options = [];

  for (const tile of handTiles) {
    const key = `${tile.t34}-${tile.isAka ? 1 : 0}`;
    if (seen.has(key)) continue;
    seen.add(key);

    baseCounts[tile.t34]--;
    const shantenAfterDiscard = calculateShanten(baseCounts, openMelds);

    const improvingTiles = [];
    let totalAcceptCount = 0;

    if (shantenAfterDiscard === currentShanten) {
      for (let draw34 = 0; draw34 < 34; draw34++) {
        if (baseCounts[draw34] >= 4) continue;
        baseCounts[draw34]++;
        const newShanten = calculateShanten(baseCounts, openMelds);
        baseCounts[draw34]--;

        if (newShanten < shantenAfterDiscard) {
          const used = visibleCounts ? visibleCounts[draw34] : baseCounts[draw34] + (draw34 === tile.t34 ? 1 : 0);
          const rem = Math.max(0, 4 - used);
          if (rem > 0) {
            improvingTiles.push({ t34: draw34, code: TILE_META[draw34].code, count: rem });
            totalAcceptCount += rem;
          }
        }
      }
    }

    baseCounts[tile.t34]++;

    options.push({
      tile,
      shantenAfter: shantenAfterDiscard,
       keepsMinShanten: shantenAfterDiscard === currentShanten,
      ukeireCount: totalAcceptCount,
      improvingTiles
    });
  }

  options.sort((a, b) => {
    if (a.shantenAfter !== b.shantenAfter) return a.shantenAfter - b.shantenAfter;
    if (b.ukeireCount !== a.ukeireCount) return b.ukeireCount - a.ukeireCount;
    // Prefer discarding isolated honors/terminals on tie
    return (b.tile.isTermOrHonor ? 1 : 0) - (a.tile.isTermOrHonor ? 1 : 0);
  });

  return { currentShanten, options };
}

/**
 * Evaluates Yaku, Han, Fu, and Points for a winning hand (shanten === -1).
 */
export function evaluateWinningHand({
  closedTiles,
  openMelds = [],
  isTsumo = true,
  isRiichi = false,
  isIppatsu = false,
  seatWind34 = 27,
  roundWind34 = 27,
  doraIndicators = [],
  uraIndicators = [],
  isDealer = false
}) {
  const allTiles = [...closedTiles];
  for (const m of openMelds) {
    allTiles.push(...m.tiles);
  }
  const counts = tilesToCounts(allTiles);
  const closedCounts = tilesToCounts(closedTiles);
  const isMenzen = openMelds.length === 0;

  const yaku = [];
  let han = 0;

  // 1. Riichi & Ippatsu & Menzen Tsumo
  if (isMenzen && isRiichi) {
    yaku.push({ name: 'Riichi', jp: '立直', han: 1 });
    han += 1;
    if (isIppatsu) {
      yaku.push({ name: 'Ippatsu', jp: '一発', han: 1 });
      han += 1;
    }
  }
  if (isMenzen && isTsumo) {
    yaku.push({ name: 'Menzen Tsumo', jp: '門前清自摸和', han: 1 });
    han += 1;
  }

  // 2. Check Kokushi Musou
  if (isMenzen && calculateKokushiShanten(closedCounts) === -1) {
    yaku.push({ name: 'Kokushi Musou (Yakuman)', jp: '国士無双', han: 13 });
    han = 13;
  } else if (isMenzen && calculateChiitoitsuShanten(closedCounts) === -1) {
    yaku.push({ name: 'Chiitoitsu (Seven Pairs)', jp: '七対子', han: 2 });
    han += 2;
  }

  // 3. Tanyao (All Simples: no 1, 9, or honors)
  const hasTermOrHonor = allTiles.some(t => t.isTermOrHonor);
  if (!hasTermOrHonor) {
    yaku.push({ name: 'Tanyao (All Simples)', jp: '断么九', han: 1 });
    han += 1;
  }

  // 4. Yakuhai (Dragons, Seat Wind, Round Wind triplets)
  for (let d = 31; d <= 33; d++) {
    if (counts[d] >= 3) {
      const names = { 31: 'Yakuhai: Haku (White)', 32: 'Yakuhai: Hatsu (Green)', 33: 'Yakuhai: Chun (Red)' };
      yaku.push({ name: names[d], jp: '役牌', han: 1 });
      han += 1;
    }
  }
  if (counts[roundWind34] >= 3) {
    yaku.push({ name: 'Round Wind (Bakaze)', jp: '場風牌', han: 1 });
    han += 1;
  }
  if (counts[seatWind34] >= 3) {
    yaku.push({ name: 'Seat Wind (Jikaze)', jp: '自風牌', han: 1 });
    han += 1;
  }

  // 5. Flush checks (Honitsu / Chinitsu)
  const suitsPresent = new Set(allTiles.filter(t => t.suit !== 'z').map(t => t.suit));
  const hasHonors = allTiles.some(t => t.suit === 'z');
  if (suitsPresent.size === 1) {
    if (!hasHonors) {
      const cHan = isMenzen ? 6 : 5;
      yaku.push({ name: 'Chinitsu (Full Flush)', jp: '清一色', han: cHan });
      han += cHan;
    } else {
      const hHan = isMenzen ? 3 : 2;
      yaku.push({ name: 'Honitsu (Half Flush)', jp: '混一色', han: hHan });
      han += hHan;
    }
  }

  // 6. Toitoi (All Triplets)
  let tripletLike = 0;
  let pairLike = 0;
  for (let i = 0; i < 34; i++) {
    if (counts[i] >= 3) tripletLike++;
    else if (counts[i] === 2) pairLike++;
  }
  if (tripletLike === 4 && pairLike === 1) {
    yaku.push({ name: 'Toitoi (All Triplets)', jp: '対々和', han: 2 });
    han += 2;
  }

  // 7. Pinfu / Iipeikou approximation for closed standard hands
  if (isMenzen && tripletLike === 0 && calculateChiitoitsuShanten(closedCounts) !== -1) {
    const valPair = counts[31] >= 2 || counts[32] >= 2 || counts[33] >= 2 || counts[roundWind34] >= 2 || counts[seatWind34] >= 2;
    if (!valPair) {
      yaku.push({ name: 'Pinfu (No-Points Hand)', jp: '平和', han: 1 });
      han += 1;
    }
  }

  const hasValidYaku = yaku.length > 0;

  // 8. Dora, Aka-Dora, Ura-Dora (only count if hand has at least 1 real Yaku)
  if (hasValidYaku) {
    let doraCount = 0;
    for (const ind of doraIndicators) {
      const d34 = getDoraFromIndicator(ind.t34);
      doraCount += counts[d34];
    }
    if (doraCount > 0) {
      yaku.push({ name: `Dora ×${doraCount}`, jp: 'ドラ', han: doraCount });
      han += doraCount;
    }

    const akaCount = allTiles.filter(t => t.isAka).length;
    if (akaCount > 0) {
      yaku.push({ name: `Aka-Dora (Red 5) ×${akaCount}`, jp: '赤ドラ', han: akaCount });
      han += akaCount;
    }

    if (isRiichi && uraIndicators.length > 0) {
      let uraCount = 0;
      for (const ind of uraIndicators) {
        const u34 = getDoraFromIndicator(ind.t34);
        uraCount += counts[u34];
      }
      if (uraCount > 0) {
        yaku.push({ name: `Ura-Dora ×${uraCount}`, jp: '裏ドラ', han: uraCount });
        han += uraCount;
      }
    }
  }

  // Calculate Fu & Point Totals
  const fu = yaku.some(y => y.name.includes('Chiitoitsu')) ? 25 : (isMenzen && !isTsumo ? 40 : 30);
  let tier = '';
  let basePoints = fu * Math.pow(2, 2 + han);
  if (han >= 13) { basePoints = 8000; tier = 'YAKUMAN'; }
  else if (han >= 11) { basePoints = 6000; tier = 'SANBAIMAN'; }
  else if (han >= 8) { basePoints = 4000; tier = 'BAIMAN'; }
  else if (han >= 6) { basePoints = 3000; tier = 'HANEMAN'; }
  else if (han >= 5 || basePoints >= 2000) { basePoints = 2000; tier = 'MANGAN'; }

  const mult = isDealer ? 6 : 4;
  const totalPoints = hasValidYaku ? Math.ceil((basePoints * mult) / 100) * 100 : 0;

  return {
    hasValidYaku,
    yaku,
    han,
    fu,
    tier,
    totalPoints
  };
}
