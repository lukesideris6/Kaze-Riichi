// -------------------------------------------------------------------------
// 11. COMPLETE RIICHI YAKU & FU EVALUATOR ENGINE (EVERY SINGLE YAKU & FU)
// -------------------------------------------------------------------------
function decomposeStandardSets(concealedCounts, neededSets) {
  const results = [];
  const c = concealedCounts.slice();

  function solveSets(idx, chosenSets, pairT34) {
    if (chosenSets.length === neededSets) {
      results.push({ sets: chosenSets.slice(), pair: pairT34 });
      return;
    }
    while (idx < 34 && c[idx] === 0) idx++;
    if (idx >= 34) return;

    // Try triplet (koutsu)
    if (c[idx] >= 3) {
      c[idx] -= 3;
      chosenSets.push({ type: 'koutsu', t34: idx, open: false });
      solveSets(idx, chosenSets, pairT34);
      chosenSets.pop();
      c[idx] += 3;
    }
    // Try sequence (shuntsu)
    const isSuit = idx < 27;
    const suitEnd = isSuit ? Math.floor(idx / 9) * 9 + 8 : -1;
    if (isSuit && idx + 2 <= suitEnd && c[idx + 1] > 0 && c[idx + 2] > 0) {
      c[idx]--; c[idx + 1]--; c[idx + 2]--;
      chosenSets.push({ type: 'shuntsu', t34: idx, open: false });
      solveSets(idx, chosenSets, pairT34);
      chosenSets.pop();
      c[idx]++; c[idx + 1]++; c[idx + 2]++;
    }
  }

  for (let p = 0; p < 34; p++) {
    if (c[p] >= 2) {
      c[p] -= 2;
      solveSets(0, [], p);
      c[p] += 2;
    }
  }
  return results;
}

function isTermOrHonor34(t34) {
  if (t34 >= 27) return true;
  const n = t34 % 9;
  return n === 0 || n === 8;
}

function isPureTerm34(t34) {
  if (t34 >= 27) return false;
  const n = t34 % 9;
  return n === 0 || n === 8;
}

function isKokushiHand(counts) {
  const terminalsHonors = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  let unique = 0;
  let hasPair = false;
  for (const th of terminalsHonors) {
    if (counts[th] >= 1) unique++;
    if (counts[th] >= 2) hasPair = true;
  }
  return unique === 13 && hasPair;
}

function evaluateWinningHand(allTiles, isTsumo, isRiichi, winTile, roundWind34 = 27, seatWind34 = 27, winnerSeat = 0, extraCtx = {}) {
  const counts = tilesToCounts(allTiles);
  const seatMelds = state.melds[winnerSeat] || [];
  const isMenzen = seatMelds.every(m => m.type === 'ankan');
  const isDealer = (winnerSeat === (state.dealerSeat || 0));

  const isIppatsu = !!extraCtx.isIppatsu;
  const isDoubleRiichi = !!extraCtx.isDoubleRiichi;
  const isRinshan = !!extraCtx.isRinshan;
  const isHaitei = !!extraCtx.isHaitei;
  const isHoutei = !!extraCtx.isHoutei;
  const isChankan = !!extraCtx.isChankan;
  const isFirstTurnNoCalls = !!extraCtx.isFirstTurnNoCalls;

  const concealedTiles = state.hands[winnerSeat] || allTiles;
  const concealedCounts = tilesToCounts(concealedTiles);
  const decompList = decomposeStandardSets(concealedCounts, 4 - seatMelds.length);

  // -----------------------------------------------------------------------
  // 1. CHECK YAKUMAN (役満 — 13 HAN)
  // -----------------------------------------------------------------------
  const yakumanList = [];

  // Tenhou / Chiihou (Blessing of Heaven / Earth)
  if (isTsumo && isFirstTurnNoCalls && isMenzen) {
    if (isDealer) {
      yakumanList.push({ name: '天和 Tenhou (Blessing of Heaven)', han: 13 });
    } else {
      yakumanList.push({ name: '地和 Chiihou (Blessing of Earth)', han: 13 });
    }
  }

  // Kokushi Musou (13 Orphans)
  const terminalsHonors = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  let kokushiUnique = 0;
  let kokushiPair = false;
  for (const th of terminalsHonors) {
    if (counts[th] >= 1) kokushiUnique++;
    if (counts[th] >= 2) kokushiPair = true;
  }
  if (kokushiUnique === 13 && kokushiPair && isMenzen) {
    yakumanList.push({ name: '国士無双 Kokushi Musou (Thirteen Orphans)', han: 13 });
  }

  // Suuankou (Four Concealed Triplets)
  if (isMenzen) {
    const hasSuuankou = decompList.some(d => {
      const allTriplets = d.sets.every(s => s.type === 'koutsu');
      if (!allTriplets) return false;
      // On Ron, the winning tile must be the tanki pair wait (not completing the 4th triplet)
      if (!isTsumo && winTile && d.pair !== winTile.t34) return false;
      return true;
    });
    if (hasSuuankou) {
      yakumanList.push({ name: '四暗刻 Suuankou (Four Concealed Triplets)', han: 13 });
    }
  }

  // Daisangen (Big Three Dragons)
  if (counts[31] >= 3 && counts[32] >= 3 && counts[33] >= 3) {
    yakumanList.push({ name: '大三元 Daisangen (Big Three Dragons)', han: 13 });
  }

  // Daisuushii & Shousuushii (Four Winds)
  const windTrips = (counts[27] >= 3 ? 1 : 0) + (counts[28] >= 3 ? 1 : 0) + (counts[29] >= 3 ? 1 : 0) + (counts[30] >= 3 ? 1 : 0);
  const windPairs = (counts[27] === 2 ? 1 : 0) + (counts[28] === 2 ? 1 : 0) + (counts[29] === 2 ? 1 : 0) + (counts[30] === 2 ? 1 : 0);
  if (windTrips === 4) {
    yakumanList.push({ name: '大四喜 Daisuushii (Big Four Winds)', han: 13 });
  } else if (windTrips === 3 && windPairs === 1) {
    yakumanList.push({ name: '小四喜 Shousuushii (Little Four Winds)', han: 13 });
  }

  // Tsuuiisou (All Honors)
  if (allTiles.every(t => t.suit === 'z')) {
    yakumanList.push({ name: '字一色 Tsuuiisou (All Honors)', han: 13 });
  }

  // Chinroutou (All Terminals: 1 and 9 only)
  if (allTiles.every(t => isPureTerm34(t.t34))) {
    yakumanList.push({ name: '清老頭 Chinroutou (All Terminals)', han: 13 });
  }

  // Ryuuiisou (All Green: 2s, 3s, 4s, 6s, 8s, Hatsu)
  const greenSet = new Set([19, 20, 21, 23, 25, 32]);
  if (allTiles.every(t => greenSet.has(t.t34))) {
    yakumanList.push({ name: '緑一色 Ryuuiisou (All Green)', han: 13 });
  }

  // Chuuren Poutou (Nine Gates)
  if (isMenzen && !allTiles.some(t => t.suit === 'z')) {
    const suitSet = new Set(allTiles.map(t => t.suit));
    if (suitSet.size === 1) {
      const base = allTiles[0].suit === 'm' ? 0 : allTiles[0].suit === 'p' ? 9 : 18;
      const req = [3, 1, 1, 1, 1, 1, 1, 1, 3];
      let matchChuuren = true;
      for (let n = 0; n < 9; n++) {
        if (counts[base + n] < req[n]) { matchChuuren = false; break; }
      }
      if (matchChuuren) {
        yakumanList.push({ name: '九蓮宝燈 Chuuren Poutou (Nine Gates)', han: 13 });
      }
    }
  }

  // Suukantsu (Four Quads)
  const kanMeldCount = seatMelds.filter(m => m.type === 'ankan' || m.type === 'daiminkan' || m.type === 'kakan').length;
  if (kanMeldCount === 4) {
    yakumanList.push({ name: '四槓子 Suukantsu (Four Quads)', han: 13 });
  }

  if (yakumanList.length > 0) {
    const totalHan = yakumanList.length * 13;
    const pts = calculatePoints(13, 30, isDealer, isTsumo);
    const ymMult = yakumanList.length;
    return {
      hasWin: true,
      hasRealYaku: true,
      han: totalHan,
      fu: 30,
      tier: ymMult > 1 ? `DOUBLE YAKUMAN (${ymMult}x 役満)` : 'YAKUMAN (役満)',
      totalPoints: pts.total * ymMult,
      tsumoDealerPay: pts.tsumoDealerPay * ymMult,
      tsumoNonDealerPay: pts.tsumoNonDealerPay * ymMult,
      yakuList: yakumanList,
      fuBreakdown: yakumanList.map(y => `${y.name} (役満)`)
    };
  }

  // Helper to append Situational Yaku & Dora
  function appendSituationalYaku(yakuArr) {
    if (isDoubleRiichi) {
      yakuArr.push({ name: 'ダブル立直 Double Riichi', han: 2 });
    } else if (isRiichi) {
      yakuArr.push({ name: '立直 Riichi', han: 1 });
    }
    if (isRiichi && isIppatsu) {
      yakuArr.push({ name: '一発 Ippatsu (One-Shot Win)', han: 1 });
    }
    if (isMenzen && isTsumo) {
      yakuArr.push({ name: '門前清自摸和 Menzen Tsumo', han: 1 });
    }
    if (isRinshan && isTsumo) {
      yakuArr.push({ name: '嶺上開花 Rinshan Kaihou (After a Kan)', han: 1 });
    }
    if (isChankan && !isTsumo) {
      yakuArr.push({ name: '槍槓 Chankan (Robbing a Kan)', han: 1 });
    }
    if (isHaitei && isTsumo && !isRinshan) {
      yakuArr.push({ name: '海底摸月 Haitei Raoyue (Last Tile Tsumo)', han: 1 });
    }
    if (isHoutei && !isTsumo) {
      yakuArr.push({ name: '河底撈魚 Houtei Raoyui (Last Discard Ron)', han: 1 });
    }
  }

  function appendDoraBonuses(yakuArr) {
    // Active Dora & Kan-Dora Indicators
    const activeIndicators = (state.kanDoraIndicators && state.kanDoraIndicators.length > 0)
      ? state.kanDoraIndicators
      : (state.doraIndicator ? [state.doraIndicator] : []);
    let doraTotal = 0;
    for (const ind of activeIndicators) {
      if (!ind) continue;
      const d34 = getDoraFromInd(ind.t34);
      doraTotal += counts[d34] || 0;
    }
    if (doraTotal > 0) {
      yakuArr.push({ name: `ドラ Dora ×${doraTotal}`, han: doraTotal });
    }

    // Red Five Aka-Dora
    const aka = allTiles.filter(t => t.isAka).length;
    if (aka > 0) {
      yakuArr.push({ name: `赤ドラ Aka-Dora ×${aka}`, han: aka });
    }

    // Ura-Dora (Revealed underneath active Dora stacks when winning with Riichi)
    if (isRiichi && state.doraStackIndices && tableStacks.length > 0) {
      let uraTotal = 0;
      const numRevealed = Math.min(activeIndicators.length, state.doraStackIndices.length);
      for (let i = 0; i < numRevealed; i++) {
        const st = tableStacks[state.doraStackIndices[i]];
        if (st && st.bottomTile) {
          const u34 = getDoraFromInd(st.bottomTile.t34);
          uraTotal += counts[u34] || 0;
        }
      }
      if (uraTotal > 0) {
        yakuArr.push({ name: `裏ドラ Ura-Dora ×${uraTotal}`, han: uraTotal });
      }
    }
  }

  // -----------------------------------------------------------------------
  // 2. CHECK CHIITOITSU (七対子 — 7 UNIQUE PAIRS, ONLY IF NOT RYANPEIKOU)
  // -----------------------------------------------------------------------
  let pairCount = 0;
  for (let i = 0; i < 34; i++) {
    if (counts[i] === 2) pairCount++;
  }
  if (pairCount === 7 && isMenzen && decompList.length === 0) {
    const yaku = [];
    appendSituationalYaku(yaku);
    yaku.push({ name: '七対子 Chiitoitsu (Seven Pairs)', han: 2 });
    if (!allTiles.some(t => t.term)) {
      yaku.push({ name: '断么九 Tanyao (All Simples)', han: 1 });
    }
    if (allTiles.every(t => isTermOrHonor34(t.t34))) {
      yaku.push({ name: '混老頭 Honroutou (All Terminals & Honors)', han: 2 });
    }
    const suits = new Set(allTiles.filter(t => t.suit !== 'z').map(t => t.suit));
    const hasHonors = allTiles.some(t => t.suit === 'z');
    if (suits.size === 1) {
      if (!hasHonors) yaku.push({ name: '清一色 Chinitsu (Full Flush)', han: 6 });
      else yaku.push({ name: '混一色 Honitsu (Half Flush)', han: 3 });
    }
    appendDoraBonuses(yaku);
    const han = yaku.reduce((acc, y) => acc + y.han, 0);
    const pts = calculatePoints(han, 25, isDealer, isTsumo);
    return {
      hasWin: true,
      hasRealYaku: true,
      han,
      fu: 25,
      tier: getTierName(han, 25),
      totalPoints: pts.total,
      tsumoDealerPay: pts.tsumoDealerPay,
      tsumoNonDealerPay: pts.tsumoNonDealerPay,
      yakuList: yaku,
      fuBreakdown: ['七対子固定 25 符 (Chiitoitsu Fixed 25 Fu)']
    };
  }

  // -----------------------------------------------------------------------
  // 3. STANDARD 4 SETS + 1 PAIR DECOMPOSITION & STRUCTURAL YAKU
  // -----------------------------------------------------------------------
  const yaku = [];
  appendSituationalYaku(yaku);

  // Build unified set list from best decomposition + called melds
  const openMeldSets = seatMelds.map(m => ({
    type: (m.type === 'ankan' || m.type === 'daiminkan' || m.type === 'kakan')
      ? 'kantsu'
      : (m.type === 'chii' ? 'shuntsu' : 'koutsu'),
    t34: m.type === 'chii' ? Math.min(...m.tiles.map(t => t.t34)) : m.tiles[0].t34,
    open: m.type !== 'ankan'
  }));

  const chosenDecomp = decompList[0] || { sets: [], pair: 0 };
  const allSets = [...chosenDecomp.sets, ...openMeldSets];
  const shuntsuList = allSets.filter(s => s.type === 'shuntsu');
  const koutsuList = allSets.filter(s => s.type === 'koutsu' || s.type === 'kantsu');

  // Tanyao (All Simples 2..8)
  if (!allTiles.some(t => t.term)) {
    yaku.push({ name: '断么九 Tanyao (All Simples)', han: 1 });
  }

  // Yakuhai (Dragons, Round Wind, Seat Wind)
  const roundWindKanji = TILE_META[roundWind34] ? TILE_META[roundWind34].kanji : '東';
  const seatWindKanji = TILE_META[seatWind34] ? TILE_META[seatWind34].kanji : '東';
  if (counts[31] >= 3) yaku.push({ name: '役牌: 白 (Haku / White Dragon)', han: 1 });
  if (counts[32] >= 3) yaku.push({ name: '役牌: 發 (Hatsu / Green Dragon)', han: 1 });
  if (counts[33] >= 3) yaku.push({ name: '役牌: 中 (Chun / Red Dragon)', han: 1 });
  if (counts[roundWind34] >= 3) yaku.push({ name: `役牌: 場風 (Round Wind ${roundWindKanji})`, han: 1 });
  if (counts[seatWind34] >= 3) yaku.push({ name: `役牌: 自風 (Seat Wind ${seatWindKanji})`, han: 1 });

  // Pinfu (Closed, 4 sequences, valueless pair)
  let isPinfu = false;
  const isValuePair = [31, 32, 33, roundWind34, seatWind34].includes(chosenDecomp.pair);
  if (isMenzen && shuntsuList.length === 4 && !isValuePair) {
    yaku.push({ name: '平和 Pinfu (No-Points Hand)', han: 1 });
    isPinfu = true;
  }

  // Iipeikou & Ryanpeikou (Identical Sequences in Closed Hand)
  if (isMenzen && shuntsuList.length >= 2) {
    const seqFreq = {};
    for (const s of shuntsuList) seqFreq[s.t34] = (seqFreq[s.t34] || 0) + 1;
    let identPairs = 0;
    for (const k in seqFreq) identPairs += Math.floor(seqFreq[k] / 2);
    if (identPairs === 2) {
      yaku.push({ name: '二盃口 Ryanpeikou (Twice Pure Double Sequence)', han: 3 });
    } else if (identPairs === 1) {
      yaku.push({ name: '一盃口 Iipeikou (Pure Double Sequence)', han: 1 });
    }
  }

  // Sanshoku Doujun (Mixed Triple Sequence across m, p, s)
  const seqStarts = new Set(shuntsuList.map(s => s.t34));
  for (let n = 0; n <= 6; n++) {
    if (seqStarts.has(n) && seqStarts.has(9 + n) && seqStarts.has(18 + n)) {
      yaku.push({ name: '三色同順 Sanshoku Doujun (Mixed Triple Sequence)', han: isMenzen ? 2 : 1 });
      break;
    }
  }

  // Ittsuu / Ikki Tsuukan (Pure Straight 123 + 456 + 789 in one suit)
  for (const base of [0, 9, 18]) {
    if (seqStarts.has(base) && seqStarts.has(base + 3) && seqStarts.has(base + 6)) {
      yaku.push({ name: '一気通貫 Ittsuu (Pure Straight)', han: isMenzen ? 2 : 1 });
      break;
    }
  }

  // Sanshoku Doukou (Triple Triplets across m, p, s)
  const tripStarts = new Set(koutsuList.map(s => s.t34));
  for (let n = 0; n < 9; n++) {
    if (tripStarts.has(n) && tripStarts.has(9 + n) && tripStarts.has(18 + n)) {
      yaku.push({ name: '三色同刻 Sanshoku Doukou (Triple Triplets)', han: 2 });
      break;
    }
  }

  // Toitoi (All Triplets)
  if (koutsuList.length === 4) {
    yaku.push({ name: '対々和 Toitoi (All Triplets)', han: 2 });
  }

  // Sanankou (Three Concealed Triplets)
  const concealedTrips = koutsuList.filter(s => !s.open).length;
  if (concealedTrips === 3) {
    yaku.push({ name: '三暗刻 Sanankou (Three Concealed Triplets)', han: 2 });
  }

  // Sankantsu (Three Quads)
  if (kanMeldCount === 3) {
    yaku.push({ name: '三槓子 Sankantsu (Three Quads)', han: 2 });
  }

  // Honroutou, Junchan, Chanta
  const allTilesTermOrHonor = allTiles.every(t => isTermOrHonor34(t.t34));
  const hasHonors = allTiles.some(t => t.suit === 'z');
  if (allTilesTermOrHonor) {
    yaku.push({ name: '混老頭 Honroutou (All Terminals & Honors)', han: 2 });
  } else if (allSets.length === 4 && shuntsuList.length >= 1) {
    const everySetHasTermOrHonor = allSets.every(s => {
      if (s.type === 'shuntsu') return (s.t34 % 9 === 0) || (s.t34 % 9 === 6);
      return isTermOrHonor34(s.t34);
    }) && isTermOrHonor34(chosenDecomp.pair);

    if (everySetHasTermOrHonor) {
      if (!hasHonors) {
        yaku.push({ name: '純全帯幺九 Junchan (Terminals in All Sets)', han: isMenzen ? 3 : 2 });
      } else {
        yaku.push({ name: '混全帯幺九 Chanta (Half Outside Hand)', han: isMenzen ? 2 : 1 });
      }
    }
  }

  // Shousangen (Little Three Dragons)
  const dragonTriplets = (counts[31] >= 3 ? 1 : 0) + (counts[32] >= 3 ? 1 : 0) + (counts[33] >= 3 ? 1 : 0);
  const dragonPairs = (counts[31] === 2 ? 1 : 0) + (counts[32] === 2 ? 1 : 0) + (counts[33] === 2 ? 1 : 0);
  if (dragonTriplets === 2 && dragonPairs === 1) {
    yaku.push({ name: '小三元 Shousangen (Little Three Dragons)', han: 2 });
  }

  // Flushes (Chinitsu / Honitsu)
  const suits = new Set(allTiles.filter(t => t.suit !== 'z').map(t => t.suit));
  if (suits.size === 1) {
    if (!hasHonors) {
      yaku.push({ name: '清一色 Chinitsu (Full Flush)', han: isMenzen ? 6 : 5 });
    } else {
      yaku.push({ name: '混一色 Honitsu (Half Flush)', han: isMenzen ? 3 : 2 });
    }
  }

  // Fallback valid Agari if no structural/situational yaku matched
  const hasRealYaku = (yaku.length > 0);
  if (yaku.length === 0) {
    yaku.push({ name: '和了 Agari Completion', han: 1 });
  }

  // Append Dora, Kan-Dora, Aka-Dora, and Ura-Dora
  appendDoraBonuses(yaku);
  const han = yaku.reduce((acc, y) => acc + y.han, 0);

  // -----------------------------------------------------------------------
  // 4. FU (符) CALCULATION ENGINE
  // -----------------------------------------------------------------------
  let rawFu = 20;
  const fuList = ['底符 (Base Fu): 20 符'];

  if (isPinfu && isTsumo) {
    rawFu = 20;
    fuList.push('平和ツモ固定 (Pinfu Tsumo Fixed): 20 符');
  } else if (isPinfu && !isTsumo) {
    rawFu = 30;
    fuList.push('平和ロン固定 (Pinfu Ron Fixed): 30 符');
  } else {
    if (!isTsumo && isMenzen) {
      rawFu += 10;
      fuList.push('門前加符 (Menzen Ron Bonus): +10 符');
    }
    if (isTsumo) {
      rawFu += 2;
      fuList.push('ツモ符 (Tsumo Bonus): +2 符');
    }

    // Triplet & Kan Fu
    for (const s of koutsuList) {
      const isTerm = isTermOrHonor34(s.t34);
      let add = 0;
      if (s.type === 'kantsu') {
        add = s.open ? (isTerm ? 16 : 8) : (isTerm ? 32 : 16);
        fuList.push(`${TILE_META[s.t34].kanji} ${s.open ? '明槓' : '暗槓'} (Kan): +${add} 符`);
      } else {
        add = s.open ? (isTerm ? 4 : 2) : (isTerm ? 8 : 4);
        fuList.push(`${TILE_META[s.t34].kanji} ${s.open ? '明刻' : '暗刻'} (Triplet): +${add} 符`);
      }
      rawFu += add;
    }

    // Value Pair Fu
    const pair34 = chosenDecomp.pair;
    if (pair34 === 31) { rawFu += 2; fuList.push('白雀頭 (Dragon Pair): +2 符'); }
    if (pair34 === 32) { rawFu += 2; fuList.push('發雀頭 (Dragon Pair): +2 符'); }
    if (pair34 === 33) { rawFu += 2; fuList.push('中雀頭 (Dragon Pair): +2 符'); }
    if (pair34 === roundWind34) { rawFu += 2; fuList.push('場風雀頭 (Round Wind Pair): +2 符'); }
    if (pair34 === seatWind34) { rawFu += 2; fuList.push('自風雀頭 (Seat Wind Pair): +2 符'); }

    // Open Pinfu minimum 30 Fu rule
    if (!isMenzen && rawFu === 20) {
      rawFu = 30;
      fuList.push('喰い平和切上 (Open Hand Minimum): 30 符');
    }
  }

  const finalFu = Math.ceil(rawFu / 10) * 10;
  fuList.push(`合計切上 (Rounded Up): ${finalFu} 符`);

  const pts = calculatePoints(han, finalFu, isDealer, isTsumo);
  return {
    hasWin: true,
    hasRealYaku,
    han,
    fu: finalFu,
    tier: getTierName(han, finalFu),
    totalPoints: pts.total,
    tsumoDealerPay: pts.tsumoDealerPay,
    tsumoNonDealerPay: pts.tsumoNonDealerPay,
    yakuList: yaku,
    fuBreakdown: fuList
  };
}

function calculatePoints(han, fu, isDealer, isTsumo) {
  let base = fu * Math.pow(2, 2 + han);
  let tier = '';
  if (han >= 13) { base = 8000; tier = '役満 YAKUMAN'; }
  else if (han >= 11) { base = 6000; tier = '三倍満 SANBAIMAN'; }
  else if (han >= 8) { base = 4000; tier = '倍満 BAIMAN'; }
  else if (han >= 6) { base = 3000; tier = '跳満 HANEMAN'; }
  else if (han >= 5 || base >= 2000) { base = 2000; tier = '満貫 MANGAN'; }

  const tsumoDealerPay = Math.ceil((base * 2) / 100) * 100;
  const tsumoNonDealerPay = Math.ceil((base * 1) / 100) * 100;
  const total = isTsumo
    ? (isDealer ? tsumoDealerPay * 3 : tsumoDealerPay + tsumoNonDealerPay * 2)
    : Math.ceil((base * (isDealer ? 6 : 4)) / 100) * 100;
  return { total, base, tier, tsumoDealerPay, tsumoNonDealerPay };
}

// Official Riichi closed-Kan (暗槓) validator: allowed only if drawn tile completes the quad
// and the Kan does NOT change winning waits or break any sequence/pair decomposition.
function canRiichiAnkan(handTiles, openCount, t34) {
  if (!handTiles || handTiles.length % 3 !== 2) return false;
  if ((state.kanCount || 0) >= 4 || (state.wallRemainingCount || 0) <= 0) return false;
  const drawn = handTiles[handTiles.length - 1];
  if (!drawn || drawn.t34 !== t34) return false;
  if (handTiles.filter(t => t.t34 === t34).length !== 4) return false;

  const counts13 = tilesToCounts(handTiles.slice(0, -1));
  const waitsBefore = [];
  for (let w = 0; w < 34; w++) {
    if (counts13[w] >= 4) continue;
    counts13[w]++;
    if (calcShanten(counts13, openCount) === -1) waitsBefore.push(w);
    counts13[w]--;
  }
  if (waitsBefore.length === 0) return false;

  for (const w of waitsBefore) {
    const countsWithW = counts13.slice();
    countsWithW[w]++;
    const decomps = decomposeStandardSets(countsWithW, 4 - openCount);
    if (decomps.length === 0) return false;
    for (const d of decomps) {
      if (d.pair === t34) return false;
      for (const s of d.sets) {
        if (s.type === 'shuntsu' && s.t34 <= t34 && t34 <= s.t34 + 2) return false;
      }
    }
  }

  const countsAfter = counts13.slice();
  countsAfter[t34] = 0;
  const waitsAfter = [];
  for (let w = 0; w < 34; w++) {
    if (countsAfter[w] >= 4) continue;
    countsAfter[w]++;
    if (calcShanten(countsAfter, openCount + 1) === -1) waitsAfter.push(w);
    countsAfter[w]--;
  }
  return waitsAfter.length === waitsBefore.length && waitsAfter.every((w, i) => w === waitsBefore[i]);
}

// Official Kuikae (喰い替え / swap-calling) forbidden discard tile types right after Pon/Chii
function getKuikaeForbiddenT34s(type, calledT34, extraT34s = []) {
  const forbid = [calledT34];
  if (type === 'chii' && calledT34 < 27 && extraT34s.length === 2) {
    const [lo, hi] = [Math.min(extraT34s[0], extraT34s[1]), Math.max(extraT34s[0], extraT34s[1])];
    if (hi === lo + 1) {
      if (calledT34 === lo - 1 && (hi % 9) < 8) forbid.push(hi + 1);
      if (calledT34 === hi + 1 && (lo % 9) > 0) forbid.push(lo - 1);
    }
  }
  return forbid;
}

function getTierName(han, fu) {
  if (han >= 13) return '役満 (YAKUMAN)';
  if (han >= 11) return '三倍満 (SANBAIMAN)';
  if (han >= 8) return '倍満 (BAIMAN)';
  if (han >= 6) return '跳満 (HANEMAN)';
  if (han >= 5 || fu * Math.pow(2, 2 + han) >= 2000) return '満貫 (MANGAN)';
  return `${han} 翻 ${fu} 符`;
}

function getChiiOptions(handTiles, discardedTile) {
  if (!discardedTile || discardedTile.t34 >= 27) return [];
  const suitBase = Math.floor(discardedTile.t34 / 9) * 9;
  const num = discardedTile.t34 % 9;
  const candidates = [];
  if (num >= 2) candidates.push([suitBase + num - 2, suitBase + num - 1]);
  if (num >= 1 && num <= 7) candidates.push([suitBase + num - 1, suitBase + num + 1]);
  if (num <= 6) candidates.push([suitBase + num + 1, suitBase + num + 2]);

  const valid = [];
  for (const [tA, tB] of candidates) {
    const hasA = handTiles.some(t => t.t34 === tA);
    const hasB = handTiles.some(t => t.t34 === tB);
    if (hasA && hasB) {
      valid.push({
        tA,
        tB,
        label: `${TILE_META[tA].kanji}·${TILE_META[tB].kanji}`
      });
    }
  }
  return valid;
}

function getSeatFuritenDetails(seat, handTiles = null, openMeldCount = null) {
  const h = handTiles || state.hands[seat] || [];
  const openCount = openMeldCount !== null ? openMeldCount : (state.melds[seat] || []).length;
  const types = [];
  const discardHits = [];
  const riichiTile = (state.riichiFuriten && state.riichiFuriten[seat]) ? state.riichiFuritenTile[seat] : null;
  const tempTile = (state.tempFuriten && state.tempFuriten[seat]) ? state.tempFuritenTile[seat] : null;

  if (state.riichiFuriten && state.riichiFuriten[seat]) types.push('riichi');
  if (state.tempFuriten && state.tempFuriten[seat]) types.push('temp');

  // Discard Furiten (捨牌振聴): checks full history including called-away discards
  const historySet = new Set([
    ...((state.allDiscardedHistory && state.allDiscardedHistory[seat]) || []),
    ...(state.discards[seat] || []).map(d => d.t34)
  ]);
  if (historySet.size > 0 && h.length % 3 === 1) {
    const counts = tilesToCounts(h);
    for (let d = 0; d < 34; d++) {
      if (counts[d] >= 4) continue;
      counts[d]++;
      const isAgari = (calcShanten(counts, openCount) === -1);
      counts[d]--;
      if (isAgari && historySet.has(d)) discardHits.push(d);
    }
    if (discardHits.length > 0) types.push('discard');
  }

  const isFuriten = types.length > 0;
  let summary = '';
  if (types.includes('riichi')) {
    const tStr = riichiTile !== null ? `${TILE_META[riichiTile].kanji} (${TILE_META[riichiTile].code})` : 'a winning tile';
    summary = `立直後振聴 (Post-Riichi Furiten): missed ${tStr} after declaring 立直 — permanent ツモ only.`;
  } else if (types.includes('discard')) {
    const hitStr = discardHits.map(d => `${TILE_META[d].kanji} (${TILE_META[d].code})`).join(', ');
    summary = `捨牌振聴 (Discard Furiten): your wait includes previously discarded ${hitStr} — all ロン waits blocked (ツモ only).`;
  } else if (types.includes('temp')) {
    const tStr = tempTile !== null ? `${TILE_META[tempTile].kanji} (${TILE_META[tempTile].code})` : 'a winning tile';
    summary = `同巡内振聴 (Temporary Furiten): missed ${tStr} this go-around — clears on your next discard.`;
  }
  return { isFuriten, types, discardHits, tempTile, riichiTile, summary };
}

function isSeatFuriten(seat, handTiles, openMeldCount) {
  return getSeatFuritenDetails(seat, handTiles, openMeldCount).isFuriten;
}

function markMissedWinFuriten(seat, tile34) {
  if (state.riichiDeclared[seat]) {
    state.riichiFuriten[seat] = true;
    if (state.riichiFuritenTile[seat] === null) state.riichiFuritenTile[seat] = tile34;
  } else {
    state.tempFuriten[seat] = true;
    state.tempFuritenTile[seat] = tile34;
  }
}

function canSeatWin(seat, extraTile, isTsumo, isChankan = false) {
  const hand = state.hands[seat] || [];
  const openMelds = state.melds[seat] || [];
  const testHand = extraTile ? [...hand, extraTile] : [...hand];
  if (calcShanten(tilesToCounts(testHand), openMelds.length) !== -1) return false;
  if (!isTsumo && isSeatFuriten(seat, hand, openMelds.length)) return false;

  const allTiles = [...testHand];
  for (const m of openMelds) allTiles.push(...m.tiles);
  const roundWind34 = (state.roundWind === '南') ? 28 : 27;
  const seatWind34 = 27 + ((seat - (state.dealerSeat || 0) + 4) % 4);
  const noCallsOnTable = state.melds.every(m => m.length === 0);
  const noDiscardsYet = (state.discards[seat] || []).length === 0;
  const winTile = extraTile || testHand[testHand.length - 1];

  // Temporarily swap state.hands[seat] so evaluateWinningHand decomposes exact concealed tiles
  const origHand = state.hands[seat];
  state.hands[seat] = testHand;
  const evalRes = evaluateWinningHand(
    allTiles,
    isTsumo,
    state.riichiDeclared[seat],
    winTile,
    roundWind34,
    seatWind34,
    seat,
    {
      isIppatsu: !!(state.ippatsuEligible && state.ippatsuEligible[seat]),
      isDoubleRiichi: !!(state.doubleRiichi && state.doubleRiichi[seat]),
      isRinshan: !!(isTsumo && state.isRinshanDraw),
      isHaitei: !!(isTsumo && state.wallRemainingCount === 0 && !state.isRinshanDraw),
      isHoutei: !!(!isTsumo && state.wallRemainingCount === 0),
      isChankan: !!isChankan,
      isFirstTurnNoCalls: !!(isTsumo && noCallsOnTable && noDiscardsYet)
    }
  );
  state.hands[seat] = origHand;

  // Require at least 1 real Yaku for Ron (all seats) and for AI / open Tsumo
  if (!isTsumo || seat !== 0 || openMelds.some(m => m.type !== 'ankan')) {
    return !!evalRes.hasRealYaku;
  }
  return true;
}
