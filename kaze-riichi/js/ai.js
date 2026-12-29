// -------------------------------------------------------------------------
// 11B. FAIR PARLOR AI ENGINE: TABLE-READ, STANCE MACHINE, PUSH/FOLD & CALLS
// Uses strictly public table state + the acting bot's own hand (no peeking).
// -------------------------------------------------------------------------
function getActiveDoraT34List() {
  const inds = (state.kanDoraIndicators && state.kanDoraIndicators.length > 0)
    ? state.kanDoraIndicators
    : (state.doraIndicator ? [state.doraIndicator] : []);
  return inds.filter(Boolean).map(ind => getDoraFromInd(ind.t34));
}

function countDoraInTiles(tiles, doraList = null) {
  const dl = doraList || getActiveDoraT34List();
  let c = 0;
  for (const t of tiles) {
    if (t.isAka) c++;
    for (const d of dl) if (t.t34 === d) c++;
  }
  return c;
}

function getSeatRankInfo(seat) {
  const scores = state.scores || [25000, 25000, 25000, 25000];
  const order = [0, 1, 2, 3].sort((a, b) => scores[b] - scores[a] || a - b);
  const rank = order.indexOf(seat) + 1;
  const myScore = scores[seat];
  const firstScore = scores[order[0]];
  const secondScore = scores[order[1]];
  const thirdScore = scores[order[2]];
  return {
    rank,
    score: myScore,
    leadOverSecond: rank === 1 ? myScore - secondScore : 0,
    deficitToFirst: firstScore - myScore,
    deficitToThird: rank === 4 ? thirdScore - myScore : 0,
    isSouth: state.roundWind === '南',
    isAllLast: state.roundWind === '南' && state.subRound === 4,
    isDealer: state.dealerSeat === seat
  };
}

function getBotVisibleCount(seat, t34, handOverride = null) {
  // countVisibleCopiesOnTable already counts all discards, all melds (incl. ankan), and Kan-Dora indicators
  let vis = countVisibleCopiesOnTable(t34);
  const h = handOverride || state.hands[seat] || [];
  for (const t of h) if (t.t34 === t34) vis++;
  return Math.min(4, vis);
}

function analyzeBotUkeire(seat, handTiles, openMelds = 0) {
  const counts = tilesToCounts(handTiles);
  const curShanten = calcShanten(counts, openMelds);
  const riverSet = new Set([...(state.allDiscardedHistory && state.allDiscardedHistory[seat] ? state.allDiscardedHistory[seat] : []), ...(state.discards[seat] || []).map(d => d.t34)]);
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
    const waitTiles = [];
    let isFuritenWait = false;

    for (let d = 0; d < 34; d++) {
      if (counts[d] >= 4) continue;
      counts[d]++;
      const ns = calcShanten(counts, openMelds);
      counts[d]--;
      if (ns < afterShanten) {
        if (afterShanten === 0 && (riverSet.has(d) || d === tile.t34)) {
          isFuritenWait = true;
        }
        const rem = Math.max(0, 4 - getBotVisibleCount(seat, d, handTiles));
        if (rem > 0) {
          outs += rem;
          waitTiles.push({ t34: d, rem, meta: TILE_META[d] });
        }
      }
    }
    counts[tile.t34]++;
    options.push({ tile, afterShanten, breaksShape, outs, waitTiles, isFuritenWait });
  }

  options.sort((a, b) => {
    if (a.afterShanten !== b.afterShanten) return a.afterShanten - b.afterShanten;
    if (b.outs !== a.outs) return b.outs - a.outs;
    return (b.tile.term ? 1 : 0) - (a.tile.term ? 1 : 0);
  });
  return { curShanten, options };
}

function evaluateTableThreats(seat) {
  const threats = [];
  const doraList = getActiveDoraT34List();
  for (let opp = 0; opp < 4; opp++) {
    if (opp === seat) continue;
    const safeSet = new Set((state.discards[opp] || []).map(d => d.t34));
    const oppMelds = state.melds[opp] || [];
    const meldTiles = oppMelds.flatMap(m => m.tiles || []);
    const visibleMeldDora = countDoraInTiles(meldTiles, doraList);

    if (state.riichiDeclared[opp]) {
      const postSafe = state.postRiichiSafe && state.postRiichiSafe[opp];
      if (postSafe) postSafe.forEach(t => safeSet.add(t));
      const intensity = 1.0 + (state.dealerSeat === opp ? 0.25 : 0) + Math.min(0.25, visibleMeldDora * 0.10);
      threats.push({ opp, isRiichi: true, intensity, safeSet, flushSuit: null });
    } else if (oppMelds.length >= 2) {
      const meldSuits = new Set(meldTiles.filter(t => t.suit !== 'z').map(t => t.suit));
      let flushSuit = null;
      if (meldSuits.size === 1) {
        const candidateSuit = [...meldSuits][0];
        const suitDiscards = (state.discards[opp] || []).filter(d => d.suit === candidateSuit).length;
        if (suitDiscards <= 2) flushSuit = candidateSuit;
      }
      const intensity = (oppMelds.length >= 3 ? 0.68 : 0.40)
        + (flushSuit ? 0.22 : 0)
        + Math.min(0.25, visibleMeldDora * 0.12)
        + (state.wallRemainingCount <= 18 ? 0.15 : 0)
        + (state.dealerSeat === opp ? 0.12 : 0);
      if (intensity >= 0.45) {
        threats.push({ opp, isRiichi: false, intensity, safeSet, flushSuit });
      }
    }
  }
  return threats;
}

function calcTileDanger(seat, tile, threats, handOverride = null) {
  const t34 = tile.t34;
  const doraList = getActiveDoraT34List();
  const roundWind34 = (state.roundWind === '南') ? 28 : 27;

  if (!threats || threats.length === 0) {
    if (tile.suit === 'z') {
      const vis = getBotVisibleCount(seat, t34, handOverride);
      return vis >= 2 ? 2 : 7;
    }
    return tile.term ? 5 : 13;
  }

  let totalDanger = 0;
  for (const th of threats) {
    if (th.safeSet.has(t34)) continue;

    let d = 0;
    if (t34 >= 27) {
      const vis = getBotVisibleCount(seat, t34, handOverride);
      const oppSeatWind34 = 27 + ((th.opp - (state.dealerSeat || 0) + 4) % 4);
      const isYakuhaiForOpp = t34 >= 31 || t34 === roundWind34 || t34 === oppSeatWind34;
      if (vis >= 4) d = 2;
      else if (vis === 3) d = 9;
      else if (vis === 2) d = 22;
      else if (vis === 1) d = isYakuhaiForOpp ? 48 : 32;
      else d = isYakuhaiForOpp ? 64 : 44;
    } else {
      const suitBase = Math.floor(t34 / 9) * 9;
      const num = t34 % 9; // 0..8 -> 1..9
      const visAt = (idx) => getBotVisibleCount(seat, suitBase + idx, handOverride);

      if (num === 0) {
        if (visAt(1) >= 4 || visAt(2) >= 4) d = 14;
        else d = th.safeSet.has(suitBase + 3) ? 22 : 44;
      } else if (num === 8) {
        if (visAt(7) >= 4 || visAt(6) >= 4) d = 14;
        else d = th.safeSet.has(suitBase + 5) ? 22 : 44;
      } else if (num === 1) {
        if (visAt(2) >= 4 || visAt(3) >= 4) d = 15;
        else d = th.safeSet.has(suitBase + 4) ? 26 : 56;
      } else if (num === 7) {
        if (visAt(6) >= 4 || visAt(5) >= 4) d = 15;
        else d = th.safeSet.has(suitBase + 4) ? 26 : 56;
      } else if (num === 2) {
        if (visAt(3) >= 4) d = 18;
        else d = th.safeSet.has(suitBase + 5) ? 32 : 68;
      } else if (num === 6) {
        if (visAt(5) >= 4) d = 18;
        else d = th.safeSet.has(suitBase + 3) ? 32 : 68;
      } else {
        const hasLow = th.safeSet.has(suitBase + num - 3);
        const hasHigh = th.safeSet.has(suitBase + num + 3);
        if (hasLow && hasHigh) d = 28;
        else if (hasLow || hasHigh) d = 55;
        else d = 82;
      }

      if (th.flushSuit) {
        d = (tile.suit === th.flushSuit) ? d + 22 : Math.min(d, 12);
      }
      if (tile.isAka || doraList.includes(t34)) {
        d += 28;
      }
    }
    totalDanger += d * th.intensity;
  }
  return totalDanger;
}

function computeBotStance(seat) {
  const p = BOT_PERSONAS[seat];
  const rankInfo = getSeatRankInfo(seat);
  const threats = evaluateTableThreats(seat);
  const rankLabels = ['1st', '2nd', '3rd', '4th'];
  const rankClsMap = {
    1: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    2: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    3: 'bg-zinc-700/60 text-zinc-200 border-zinc-500/40',
    4: 'bg-rose-500/20 text-rose-300 border-rose-400/40'
  };

  let pushBias = 0;
  let callBias = 0;
  let riichiBias = 0;
  let safetyWeight = 1.0;

  const isComeback = (rankInfo.rank === 4 && (rankInfo.isSouth || rankInfo.score < 18500)) || rankInfo.score < 16000;
  const isProtectingLead = rankInfo.rank === 1 && rankInfo.leadOverSecond >= 6000;
  const isLateWall = state.wallRemainingCount <= 14;

  if (isComeback) {
    pushBias += 0.28;
    riichiBias += 0.25;
    callBias += (p.jankiRyu ? -0.10 : 0.10);
    safetyWeight *= 0.78;
  } else if (isProtectingLead) {
    pushBias -= 0.24;
    callBias += 0.20;
    riichiBias -= 0.30;
    safetyWeight *= 1.32;
  }
  if (rankInfo.isDealer) {
    pushBias += 0.18 + Math.min(0.15, (state.honbaCount || 0) * 0.05);
    callBias += 0.18;
  }
  if (isLateWall) {
    pushBias -= 0.18;
    safetyWeight *= 1.30;
  }

  let mode = 'BASELINE';
  let badgeLabel = p.tag;
  let badgeCls = `bg-${p.color}-500/20 text-${p.color}-300 border-${p.color}-400/30`;
  let liveDesc = p.baseDesc;

  const highThreat = threats.some(t => t.isRiichi || t.intensity >= 0.70);
  const anyRiichiThreat = threats.some(t => t.isRiichi);
  const posture = (state.botObservedPosture && state.botObservedPosture[seat]) || 'neutral';

  // Strictly observable / public state descriptions — ZERO hidden hand spoilers!
  if (state.riichiDeclared[seat]) {
    mode = 'RIICHI_ATTACK';
    badgeLabel = '🔥 立直 RIICHI';
    badgeCls = 'bg-rose-500/25 text-rose-200 border-rose-400/60';
    liveDesc = p.kuitanOpen
      ? 'Locked in Riichi — pressing tempo advantage to close the hand.'
      : p.jankiRyu
      ? 'Full Menzen Riichi — hunting Ippatsu & Ura-Dora maximum value.'
      : `Committed Riichi — ${p.name} rarely reaches without a clean wait or point need.`;
  } else if (highThreat && posture === 'folding') {
    mode = 'BETAORI_FOLD';
    badgeLabel = '🧱 Betaori Fold';
    badgeCls = 'bg-slate-700/70 text-slate-200 border-slate-400/50';
    liveDesc = p.shiboriWeight > 0
      ? 'Shedding Genbutsu, dead honors & Kabe walls against active table threat.'
      : p.kuitanOpen
      ? 'Outpaced in tempo — retreating cleanly via Suji & safe discards.'
      : 'Forced onto the back foot — pitching safe tiles to dodge a direct hit.';
  } else if (anyRiichiThreat && posture === 'pushing') {
    mode = 'CONTEST_PUSH';
    badgeLabel = '⚡ Pushing Threat';
    badgeCls = 'bg-amber-500/25 text-amber-200 border-amber-400/60';
    liveDesc = 'Cutting live tiles straight into Riichi — contesting the pot head-on.';
  } else if ((state.melds[seat] || []).length > 0) {
    mode = 'OPEN_RUSH';
    if (p.kuitanOpen) {
      badgeLabel = '⚡ Open Tempo';
      liveDesc = 'Active open melds — racing fast Kuitan / Yakuhai to rotate the deal.';
    } else if (p.jankiRyu) {
      badgeLabel = '🔥 Heavy Open';
      badgeCls = 'bg-rose-500/25 text-rose-200 border-rose-400/50';
      liveDesc = `Rare open hand from ${p.name} — watch for stacked Dora, Toitoi, or a single-suit flush.`;
    } else {
      badgeLabel = '🎯 Selective Call';
      liveDesc = 'Calculated open meld — advancing cleanly while keeping defensive exits.';
    }
  } else if (isComeback) {
    mode = 'COMEBACK_HUNT';
    badgeLabel = '🔥 Comeback Hunt';
    badgeCls = 'bg-amber-500/25 text-amber-200 border-amber-400/50';
    liveDesc = p.shiboriWeight > 0
      ? `Down in ${rankInfo.isSouth ? 'South round' : 'points'} — loosening defensive shell to hunt Dora & Riichi swings.`
      : p.kuitanOpen
      ? 'Trailing in standings — passing cheap cuts to build real comeback value.'
      : 'Chasing a major swing — hunting multi-han closed hands and Dora.';
  } else if (rankInfo.isDealer) {
    mode = 'OYA_PRESS';
    badgeLabel = state.honbaCount > 0 ? `👑 Oya ${state.honbaCount}本場` : '👑 Dealer Press';
    badgeCls = 'bg-amber-500/25 text-amber-200 border-amber-400/50';
    liveDesc = p.jankiRyu
      ? 'Janki-ryū Dojo • Dealer (親) seat — pushing aggressive closed speed for 1.5× Oya payouts.'
      : p.kuitanOpen
      ? 'Mercer St. League • Dealer (親) seat — pressing call & efficiency tempo to extend Renchan.'
      : 'Doyers St. Club • Dealer (親) seat — balancing Oya scoring pressure with disciplined exits.';
  } else if (isProtectingLead) {
    mode = 'LEAD_CONTROL';
    badgeLabel = '🛡️ Guarding 1st';
    badgeCls = 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40';
    liveDesc = `Protecting +${rankInfo.leadOverSecond.toLocaleString()} lead — favoring quick hand exits, silent Damaten & risk control.`;
  } else if (isLateWall) {
    mode = 'LATE_WALL_TIGHT';
    badgeLabel = '⏳ Late Wall';
    badgeCls = 'bg-zinc-700/70 text-zinc-200 border-zinc-400/40';
    liveDesc = p.shiboriWeight > 0
      ? 'Final row of the river — guarding against late deal-ins while eyeing silent Tenpai.'
      : p.kuitanOpen
      ? 'Late wall — weighing safe exits against Keishiki Tenpai Bappu.'
      : 'Few draws remaining — bracing for late-round pushes.';
  }

  return {
    mode,
    rank: rankInfo.rank,
    rankLabel: rankLabels[rankInfo.rank - 1],
    rankCls: rankClsMap[rankInfo.rank],
    badgeLabel,
    badgeCls,
    liveDesc,
    pushBias,
    callBias,
    riichiBias,
    safetyWeight
  };
}

function getBotOpeningLine(seat) {
  const p = BOT_PERSONAS[seat];
  const st = computeBotStance(seat);
  if (st.mode === 'OYA_PRESS') {
    return p.jankiRyu ? '"East seat is mine. Let’s build a big Oya hand."'
      : p.kuitanOpen ? '"Dealer turn — keeping the pace brisk."'
      : '"On the button. Steady hands, no reckless gifts."';
  }
  if (st.mode === 'COMEBACK_HUNT') {
    return p.shiboriWeight > 0 ? '"Behind on the ledger. Time to press a bit harder."'
      : p.jankiRyu ? '"Down in points — only big hands matter now."'
      : '"Need value here, not a 1,000-point throwaway."';
  }
  if (st.mode === 'LEAD_CONTROL') {
    return '"Sitting in first. Just need clean, controlled rounds."';
  }
  return p.openingLine;
}

function botHasOpenYakuPotential(seat, handAfterCall, meldsAfterCall) {
  const roundWind34 = (state.roundWind === '南') ? 28 : 27;
  const seatWind34 = 27 + ((seat - (state.dealerSeat || 0) + 4) % 4);
  const yakuhaiSet = new Set([31, 32, 33, roundWind34, seatWind34]);

  const allTiles = [...handAfterCall];
  for (const m of meldsAfterCall) allTiles.push(...m.tiles);
  const counts = tilesToCounts(allTiles);

  for (const yh of yakuhaiSet) {
    if (counts[yh] >= 3) return true;
  }
  const meldsAllSimples = meldsAfterCall.every(m => m.tiles.every(t => !t.term));
  if (meldsAllSimples) {
    const simpleRatio = handAfterCall.filter(t => !t.term).length / Math.max(1, handAfterCall.length);
    if (simpleRatio >= 0.8) return true;
  }
  const meldSuits = new Set(meldsAfterCall.flatMap(m => m.tiles).filter(t => t.suit !== 'z').map(t => t.suit));
  if (meldSuits.size <= 1) {
    for (const targetSuit of ['m', 'p', 's']) {
      if (meldSuits.size === 1 && !meldSuits.has(targetSuit)) continue;
      const flushRatio = handAfterCall.filter(t => t.suit === targetSuit || t.suit === 'z').length / Math.max(1, handAfterCall.length);
      if (flushRatio >= 0.82) return true;
    }
  }
  const allTripletMelds = meldsAfterCall.every(m => m.type !== 'chii');
  if (allTripletMelds && meldsAfterCall.length >= 2) {
    let pairOrTripCount = 0;
    const hCounts = tilesToCounts(handAfterCall);
    for (let i = 0; i < 34; i++) if (hCounts[i] >= 2) pairOrTripCount++;
    if (pairOrTripCount >= 2) return true;
  }
  return false;
}

function extractTileFromHand(handArr, targetT34) {
  let idx = handArr.findIndex(t => t.t34 === targetT34 && t.isAka);
  if (idx === -1) idx = handArr.findIndex(t => t.t34 === targetT34);
  if (idx === -1) return null;
  return handArr.splice(idx, 1)[0];
}

function estimateHandShapeBonus(seat, remainingTiles, openMelds, curShanten, threats) {
  const p = BOT_PERSONAS[seat];
  const doraList = getActiveDoraT34List();
  const roundWind34 = (state.roundWind === '南') ? 28 : 27;
  const seatWind34 = 27 + ((seat - (state.dealerSeat || 0) + 4) % 4);
  const yakuhaiSet = new Set([31, 32, 33, roundWind34, seatWind34]);

  let score = countDoraInTiles(remainingTiles, doraList) * p.doraKeepWeight;

  const counts = tilesToCounts(remainingTiles);
  for (const yh of yakuhaiSet) {
    if (counts[yh] >= 2) score += p.yakuhaiPairWeight;
  }

  const meldsAllSimples = openMelds.every(m => m.tiles.every(t => !t.term));
  if (meldsAllSimples) {
    const simples = remainingTiles.filter(t => !t.term).length;
    score += simples * (p.tanyaoWeight * 0.25);
  }

  // Dominant suit flush synergy (Honitsu / Chinitsu seed)
  let maxSuitCount = 0;
  const honorCount = remainingTiles.filter(t => t.suit === 'z').length;
  for (const suit of ['m', 'p', 's']) {
    const sc = remainingTiles.filter(t => t.suit === suit).length;
    if (sc > maxSuitCount) maxSuitCount = sc;
  }
  if (maxSuitCount + honorCount >= 9) {
    score += (maxSuitCount + honorCount - 8) * p.flushWeight;
  }

  // Jounouchi's early Anzenpai insurance: retain 1-2 already-safe honors early instead of dumping all honors Turn 1
  if (p.safeBufferCount > 0 && curShanten >= 2 && (!threats || threats.length === 0)) {
    let keptSafe = 0;
    for (const t of remainingTiles) {
      if (t.suit === 'z' && counts[t.t34] === 1) {
        const vis = getBotVisibleCount(seat, t.t34, remainingTiles);
        const isGuestWind = t.t34 >= 27 && t.t34 <= 30 && !yakuhaiSet.has(t.t34);
        if (vis >= 2 || isGuestWind) {
          score += 11;
          keptSafe++;
          if (keptSafe >= p.safeBufferCount) break;
        }
      }
    }
  }

  return score;
}

function computePushMargin(seat, curShanten, bestOuts, doraCount, maxThreat, stance) {
  const p = BOT_PERSONAS[seat];
  let fightPower = 0;
  if (curShanten <= 0) {
    fightPower = 1.15 + doraCount * 0.25 + (bestOuts >= 5 ? 0.15 : 0);
  } else if (curShanten === 1) {
    fightPower = 0.45 + doraCount * 0.22 + (bestOuts >= 12 ? 0.15 : 0) - (state.wallRemainingCount <= 14 ? 0.25 : 0);
  } else {
    fightPower = -0.45 - (curShanten - 2) * 0.40 + doraCount * 0.15;
  }
  const wallFactor = state.wallRemainingCount <= 16 ? 1.25 : 1.0;
  return fightPower + p.pushBase + stance.pushBias - maxThreat * wallFactor;
}

function evaluateOpenCallEligibility(seat, tempHand, testMelds, curShanten, afterOpt, isYakuhaiCall, threats, stance) {
  const p = BOT_PERSONAS[seat];
  // Janki-ryū Turn-1 Taboo (第一打の掟): never make mindless Turn-1 calls before flow is set
  if (p.jankiRyu && (state.discards[seat] || []).length === 0) return false;
  const rankInfo = getSeatRankInfo(seat);
  const maxThreat = threats.reduce((m, t) => Math.max(m, t.intensity), 0);
  const afterShanten = afterOpt.afterShanten;
  const doraList = getActiveDoraT34List();
  const allTiles = [...tempHand, ...testMelds.flatMap(m => m.tiles || [])];
  const totalDora = countDoraInTiles(allTiles, doraList);

  // Flush & Toitoi detection
  const meldSuits = new Set(testMelds.flatMap(m => m.tiles).filter(t => t.suit !== 'z').map(t => t.suit));
  let hasFlushShape = false;
  if (meldSuits.size <= 1) {
    for (const s of ['m', 'p', 's']) {
      if (meldSuits.size === 1 && !meldSuits.has(s)) continue;
      if (tempHand.filter(t => t.suit === s || t.suit === 'z').length / Math.max(1, tempHand.length) >= 0.85) {
        hasFlushShape = true;
      }
    }
  }
  const hasToitoiShape = testMelds.every(m => m.type !== 'chii') && testMelds.length >= 2;

  // Reaction against active Riichi or major threat
  if (maxThreat >= 0.85) {
    if (p.shiboriWeight > 0) return false; // Defensive persona never opens against Riichi
    const bestAfterOuts = afterOpt.outs || 0;
    const margin = computePushMargin(seat, afterShanten, bestAfterOuts, totalDora, maxThreat, stance);
    if (p.kuitanOpen) {
      if (afterShanten > 0 || margin < 0) return false;
    } else if (p.jankiRyu) {
      if (afterShanten > 1 || (totalDora < 3 && !hasFlushShape)) return false;
    }
  }

  // All-Last 4th-place awareness: avoid locking into a dead-cheap 1-han open hand
  if (rankInfo.isAllLast && rankInfo.rank === 4 && rankInfo.deficitToThird >= 4000) {
    if (totalDora === 0 && !hasFlushShape && !hasToitoiShape) return false;
  }

  // Late-wall Keishiki Tenpai for Noten Bappu (only when safe & zero Riichi threats)
  if (p.keishikiTenpai && state.wallRemainingCount <= 10 && maxThreat < 0.70 && afterShanten === 0) {
    const afterDanger = calcTileDanger(seat, afterOpt.tile, threats, tempHand);
    if (afterDanger <= 30 && afterOpt.outs > 0) return true;
  }

  if (!botHasOpenYakuPotential(seat, tempHand, testMelds)) return false;

  if (p.jankiRyu) {
    // Janki-ryū refuses cheap 1-han calls; opens only for 2+ Dora, flush/toitoi, or Oya South Renchan Tenpai
    if (afterShanten >= curShanten && !isYakuhaiCall) return false;
    if (totalDora >= p.minOpenDora || hasFlushShape || hasToitoiShape) return afterShanten <= 1 || isYakuhaiCall;
    if (rankInfo.isDealer && rankInfo.isSouth && afterShanten === 0) return true;
    return false;
  }

  if (p.kuitanOpen) {
    // Tempo persona calls fast Kuitan & Yakuhai cleanly up to 2-shanten
    if (curShanten > p.maxOpenShanten && !isYakuhaiCall) return false;
    return afterShanten < curShanten || (isYakuhaiCall && afterShanten <= curShanten && curShanten <= 2);
  }

  // Defensive persona: strict — Yakuhai Pon (reaching <=1 shanten) or direct Tenpai call when calm
  if (isYakuhaiCall && afterShanten <= 1 && maxThreat < 0.65) return true;
  return afterShanten === 0 && afterShanten < curShanten && maxThreat < 0.55;
}

function tryBotPonOrKan(discardedTile, fromSeat) {
  const anyOpponentRiichi = state.riichiDeclared.some(r => r);
  const roundWind34 = (state.roundWind === '南') ? 28 : 27;

  for (let step = 1; step <= 3; step++) {
    const s = (fromSeat + step) % 4;
    if (s === 0 || state.riichiDeclared[s]) continue;

    const botHand = state.hands[s];
    const openCount = state.melds[s].length;
    const sameTiles = botHand.filter(t => t.t34 === discardedTile.t34);
    if (sameTiles.length < 2 || botHand.length < 3) continue;

    const curShanten = calcShanten(tilesToCounts(botHand), openCount);
    const tempHandPon = botHand.slice();
    const m1 = extractTileFromHand(tempHandPon, discardedTile.t34);
    const m2 = extractTileFromHand(tempHandPon, discardedTile.t34);
    const testMeldsPon = [...state.melds[s], { type: 'pon', fromSeat, tiles: [discardedTile, m1, m2] }];

    const ponAnalysis = analyzeBotUkeire(s, tempHandPon, openCount + 1);
    if (ponAnalysis.options.length === 0) continue;
    const topOpt = ponAnalysis.options[0];

    const seatWind34 = 27 + ((s - (state.dealerSeat || 0) + 4) % 4);
    const isYakuhaiTile = [31, 32, 33, roundWind34, seatWind34].includes(discardedTile.t34);
    const threats = evaluateTableThreats(s);
    const stance = computeBotStance(s);

    if (evaluateOpenCallEligibility(s, tempHandPon, testMeldsPon, curShanten, topOpt, isYakuhaiTile, threats, stance)) {
      const p = BOT_PERSONAS[s];
      // Daiminkan: Janki-ryū persona only, never when opponent has Riichi
      if (sameTiles.length === 3 && state.kanCount < 4 && botHand.length >= 4 && curShanten <= 1 && p.jankiRyu && !anyOpponentRiichi) {
        state.discards[fromSeat].pop();
        if (state.discardWasCalled) state.discardWasCalled[fromSeat] = true;
        const k1 = extractTileFromHand(botHand, discardedTile.t34);
        const k2 = extractTileFromHand(botHand, discardedTile.t34);
        const k3 = extractTileFromHand(botHand, discardedTile.t34);
        state.melds[s].push({ type: 'daiminkan', fromSeat, tiles: [discardedTile, k1, k2, k3] });
        const meldIdx = state.melds[s].length - 1;
        if (typeof checkAndRecordPao === 'function') checkAndRecordPao(s, fromSeat);
        state.ippatsuEligible = [false, false, false, false];
        setBotSpeech(s, `"カン! Calling Kan on ${discardedTile.kanji}. Let’s flip another Dora."`);
        playSmallCallFx(s, 'daiminkan', discardedTile, meldIdx, {
          onComplete: () => {
            if (state.roundOver) return;
            finishBotKan(s);
          }
        });
        return true;
      }

      const ponForbid = getKuikaeForbiddenT34s('pon', discardedTile.t34);
      if (!botHand.some(t => !ponForbid.includes(t.t34))) continue;
      state.discards[fromSeat].pop();
      if (state.discardWasCalled) state.discardWasCalled[fromSeat] = true;
      const p1 = extractTileFromHand(botHand, discardedTile.t34);
      const p2 = extractTileFromHand(botHand, discardedTile.t34);
      state.melds[s].push({ type: 'pon', fromSeat, tiles: [discardedTile, p1, p2] });
      const meldIdx = state.melds[s].length - 1;
      if (typeof checkAndRecordPao === 'function') checkAndRecordPao(s, fromSeat);
      state.kuikaeForbidden[s] = ponForbid;
      state.ippatsuEligible = [false, false, false, false];
      setBotSpeech(s,
        p.kuitanOpen ? `"ポン — picking up ${discardedTile.kanji} for tempo."`
        : p.jankiRyu ? `"ポン on ${discardedTile.kanji}. Mind the open hand."`
        : `"ポン on ${discardedTile.kanji}. Keeping things tidy."`
      );
      state.currentTurn = s;
      playSmallCallFx(s, 'pon', discardedTile, meldIdx, {
        onComplete: () => {
          if (state.roundOver) return;
          syncDomHud();
          requestTableRedraw();
          scheduleBotTimer(runBotTurn, 160);
        }
      });
      return true;
    }
  }
  return false;
}

function tryBotChii(seat, discardedTile, fromSeat) {
  if (seat === 0 || state.riichiDeclared[seat]) return false;
  if ((fromSeat + 1) % 4 !== seat) return false; // Strictly Kamicha only

  const botHand = state.hands[seat];
  if (botHand.length < 3) return false;
  const openCount = state.melds[seat].length;
  const chiiOpts = getChiiOptions(botHand, discardedTile);
  if (chiiOpts.length === 0) return false;

  const curShanten = calcShanten(tilesToCounts(botHand), openCount);
  const threats = evaluateTableThreats(seat);
  const stance = computeBotStance(seat);
  let bestChoice = null;
  let bestShanten = curShanten;
  let bestOuts = -1;

  for (const opt of chiiOpts) {
    const tempHand = botHand.slice();
    const cA = extractTileFromHand(tempHand, opt.tA);
    const cB = extractTileFromHand(tempHand, opt.tB);
    const chiiForbid = getKuikaeForbiddenT34s('chii', discardedTile.t34, [opt.tA, opt.tB]);
    if (!tempHand.some(t => !chiiForbid.includes(t.t34))) continue;
    const testMelds = [...state.melds[seat], { type: 'chii', fromSeat, tiles: [discardedTile, cA, cB] }];

    const chiiAnalysis = analyzeBotUkeire(seat, tempHand, openCount + 1);
    if (chiiAnalysis.options.length === 0) continue;
    const topOpt = chiiAnalysis.options[0];
    if (!evaluateOpenCallEligibility(seat, tempHand, testMelds, curShanten, topOpt, false, threats, stance)) continue;

    if (topOpt.afterShanten < bestShanten || (topOpt.afterShanten === bestShanten && topOpt.outs > bestOuts)) {
      bestShanten = topOpt.afterShanten;
      bestOuts = topOpt.outs;
      bestChoice = opt;
    }
  }

  if (!bestChoice || bestShanten >= curShanten) return false;

  state.discards[fromSeat].pop();
  if (state.discardWasCalled) state.discardWasCalled[fromSeat] = true;
  const tileA = extractTileFromHand(botHand, bestChoice.tA);
  const tileB = extractTileFromHand(botHand, bestChoice.tB);
  state.melds[seat].push({ type: 'chii', fromSeat, tiles: [discardedTile, tileA, tileB] });
  const meldIdx = state.melds[seat].length - 1;
  state.kuikaeForbidden[seat] = getKuikaeForbiddenT34s('chii', discardedTile.t34, [bestChoice.tA, bestChoice.tB]);
  state.ippatsuEligible = [false, false, false, false];
  const p = BOT_PERSONAS[seat];
  setBotSpeech(seat,
    p.kuitanOpen ? `"チー — taking ${discardedTile.kanji} to keep the hand moving."`
    : p.jankiRyu ? `"チー on ${discardedTile.kanji}. Pushing value forward."`
    : `"チー on ${discardedTile.kanji}."`
  );
  state.currentTurn = seat;
  playSmallCallFx(seat, 'chii', discardedTile, meldIdx, {
    onComplete: () => {
      if (state.roundOver) return;
      syncDomHud();
      requestTableRedraw();
      scheduleBotTimer(runBotTurn, 160);
    }
  });
  return true;
}

function resolvePostDiscard(discardedTile, fromSeat) {
  if (state.roundOver) return;

  // 1. Check RON candidates in counter-clockwise turn order from discarder
  const ronCandidates = [];
  for (let step = 1; step <= 3; step++) {
    const s = (fromSeat + step) % 4;
    if (canSeatWin(s, discardedTile, false, false)) {
      ronCandidates.push(s);
    }
  }
  if (ronCandidates.length > 0) {
    if (!state.multiRonMode) {
      // Atamahane (頭ハネ): strictly the single winner closest to discarder
      const winner = ronCandidates[0];
      if (winner === 0) {
        if (checkPlayerInterruptOnDiscard(discardedTile, fromSeat)) return;
      } else {
        const wasDamaten = !state.riichiDeclared[winner] && (state.melds[winner] || []).length === 0;
        const wp = BOT_PERSONAS[winner];
        setBotSpeech(winner,
          wasDamaten && wp && wp.shiboriWeight > 0 ? `"ロン! ${discardedTile.kanji}. No need to announce Tenpai when the trap is set."`
          : `"ロン! RON on ${discardedTile.kanji}!"`
        );
        state.hands[winner].push(discardedTile);
        claimWin(winner, false, fromSeat);
        return;
      }
    } else {
      // Multiple Ron mode (Double / Triple Ron enabled)
      const playerCanRon = ronCandidates.includes(0);
      const multiRonBots = ronCandidates.filter(s => s !== 0);
      if (playerCanRon) {
        if (checkPlayerInterruptOnDiscard(discardedTile, fromSeat, multiRonBots)) return;
      } else if (multiRonBots.length === 1) {
        const winner = multiRonBots[0];
        const wasDamaten = !state.riichiDeclared[winner] && (state.melds[winner] || []).length === 0;
        const wp = BOT_PERSONAS[winner];
        setBotSpeech(winner,
          wasDamaten && wp && wp.shiboriWeight > 0 ? `"ロン! ${discardedTile.kanji}. No need to announce Tenpai when the trap is set."`
          : `"ロン! RON on ${discardedTile.kanji}!"`
        );
        state.hands[winner].push(discardedTile);
        claimWin(winner, false, fromSeat);
        return;
      } else {
        for (const ws of multiRonBots) {
          setBotSpeech(ws, `"ロン! ${multiRonBots.length === 3 ? 'トリプルロン' : 'ダブルロン'} on ${discardedTile.kanji}!"`);
          state.hands[ws].push(discardedTile);
        }
        claimMultiRon(multiRonBots, fromSeat, discardedTile);
        return;
      }
    }
  }

  // Check for missed winning tiles (Furiten or Yaku-less Kata-Agari) across non-discarding seats
  for (let step = 1; step <= 3; step++) {
    const s = (fromSeat + step) % 4;
    const sHand = state.hands[s] || [];
    if (sHand.length % 3 !== 1) continue;
    const completesShape = calcShanten(tilesToCounts([...sHand, discardedTile]), (state.melds[s] || []).length) === -1;
    if (!completesShape) continue;

    const fInfo = getSeatFuritenDetails(s, sHand, (state.melds[s] || []).length);
    if (s === 0) {
      if (fInfo.isFuriten) {
        showFuritenToast(
          `ロン Blocked on ${discardedTile.kanji} (${discardedTile.code}) — 振聴 FURITEN`,
          `${PLAYER_NAMES[fromSeat]} discarded your wait, but ${fInfo.summary}`
        );
        // If Seat 0 is in Riichi and missed a winning tile, ensure permanent Post-Riichi Furiten is locked
        if (state.riichiDeclared[0]) markMissedWinFuriten(0, discardedTile.t34);
      } else {
        // Completed shape without Furiten -> blocked by 役なし (0 Yaku / Kata-Agari), which also triggers Temp/Riichi Furiten
        markMissedWinFuriten(0, discardedTile.t34);
        const furitenLabel = state.riichiDeclared[0]
          ? '立直後振聴 (Post-Riichi Permanent Furiten) is now active!'
          : '同巡内振聴 (Temporary Furiten) is now active until your next discard.';
        showFuritenToast(
          `ロン Blocked on ${discardedTile.kanji} (${discardedTile.code}) — 役なし (No 役)`,
          `${PLAYER_NAMES[fromSeat]}'s ${discardedTile.kanji} completes your hand shape, but has 0 役 (片上がり). ${furitenLabel}`
        );
      }
      syncDomHud();
    } else {
      // Bot missed winning tile (e.g. Yaku-less kata-agari) -> apply official Temp/Post-Riichi Furiten
      markMissedWinFuriten(s, discardedTile.t34);
    }
  }

  // Passed Ron check -> check Abortive Draws (四槓散了, 四家立直, 四風連打) before calls/next turn
  if (state.pendingSuukaikan) {
    triggerAbortiveDraw('四槓散了', 'Suukaikan', 'Four Kans declared by multiple players — abortive draw.');
    return;
  }
  if (state.riichiDeclared.every(Boolean)) {
    triggerAbortiveDraw('四家立直', 'Suucha Riichi', 'All four players declared 立直 — abortive draw.');
    return;
  }
  if (state.melds.every(m => m.length === 0) && state.firstFourDiscards && state.firstFourDiscards.length < 4) {
    state.firstFourDiscards.push(discardedTile.t34);
    if (state.firstFourDiscards.length === 4 &&
        discardedTile.t34 >= 27 && discardedTile.t34 <= 30 &&
        state.firstFourDiscards.every(t => t === discardedTile.t34)) {
      triggerAbortiveDraw(
        '四風連打',
        'Suufon Renda',
        `Four consecutive ${TILE_META[discardedTile.t34].kanji} wind discards on Turn 1 — abortive draw.`
      );
      return;
    }
  }

  // Passed Ron check -> discarded tile becomes real-life awase-uchi Genbutsu for every active Riichi
  if (state.postRiichiSafe) {
    for (let r = 0; r < 4; r++) {
      if (state.riichiDeclared[r] && state.postRiichiSafe[r]) {
        state.postRiichiSafe[r].add(discardedTile.t34);
      }
    }
  }

  // 2. Check AI Pon / Daiminkan
  if (tryBotPonOrKan(discardedTile, fromSeat)) return;

  // 3. Check Player Pon / Kan / Chii Interrupt
  if (fromSeat !== 0 && checkPlayerInterruptOnDiscard(discardedTile, fromSeat)) return;

  // 4. Check AI Chii (only for nextSeat = (fromSeat + 1) % 4)
  const nextSeat = (fromSeat + 1) % 4;
  if (nextSeat !== 0 && tryBotChii(nextSeat, discardedTile, fromSeat)) return;

  // 5. Advance to next turn normally
  advanceAfterBotDiscard(fromSeat);
}

function runBotTurn() {
  if (state.roundOver || state.callEffectLock) return;
  const seat = state.currentTurn;
  if (seat === 0) return;

  const botHand = state.hands[seat];
  if (botHand.length % 3 === 1) {
    if (drawQueue.length === 0 || state.wallRemainingCount <= 0) {
      triggerRyuukyoku();
      return;
    }
    const drawn = popFromLiveWall();
    if (drawn) botHand.push(drawn);
    syncDomHud();
    requestTableRedraw();
    animateTileDraw(seat, drawn, () => {
      const delayMs = (BOT_PERSONAS[seat] && BOT_PERSONAS[seat].postDrawDelayMs) || BOT_POST_DRAW_DELAY_MS;
      scheduleBotTimer(() => continueBotTurnAfterDraw(seat, drawn), delayMs);
    });
    return;
  }
  continueBotTurnAfterDraw(seat, botHand[botHand.length - 1]);
}

function evaluateDamatenYaku(seat, remaining13, waitTiles) {
  if (!waitTiles || waitTiles.length === 0) return { hasConfirmedYaku: false, avgHan: 0 };
  const openMelds = state.melds[seat] || [];
  const openTiles = openMelds.flatMap(m => m.tiles || []);
  const roundWind34 = (state.roundWind === '南') ? 28 : 27;
  const seatWind34 = 27 + ((seat - (state.dealerSeat || 0) + 4) % 4);
  const origHand = state.hands[seat];
  let yakuWins = 0;
  let hanSum = 0;

  try {
    for (const w of waitTiles) {
      const test14 = [...remaining13, { t34: w.t34, isAka: false, id: w.t34, ...w.meta }];
      state.hands[seat] = test14;
      const res = evaluateWinningHand(
        [...test14, ...openTiles],
        false,
        false,
        test14[test14.length - 1],
        roundWind34,
        seatWind34,
        seat,
        { isIppatsu: false, isDoubleRiichi: false }
      );
      if (res && res.hasRealYaku) {
        yakuWins++;
        hanSum += res.han || 1;
      }
    }
  } finally {
    state.hands[seat] = origHand;
  }
  return {
    hasConfirmedYaku: yakuWins === waitTiles.length,
    hasPartialYaku: yakuWins > 0,
    avgHan: yakuWins > 0 ? Math.round(hanSum / yakuWins) : 0
  };
}

function chooseBotDiscard(seat, botHand) {
  const p = BOT_PERSONAS[seat];
  const openCount = state.melds[seat].length;
  const analysis = analyzeBotUkeire(seat, botHand, openCount);
  const kuikaeForbid = state.kuikaeForbidden ? state.kuikaeForbidden[seat] : [];
  if (kuikaeForbid && kuikaeForbid.length > 0) {
    const legalOpts = analysis.options.filter(o => !kuikaeForbid.includes(o.tile.t34));
    if (legalOpts.length > 0) analysis.options = legalOpts;
  }
  const threats = evaluateTableThreats(seat);
  const stance = computeBotStance(seat);
  const doraList = getActiveDoraT34List();

  const allMyTiles = [...botHand, ...state.melds[seat].flatMap(m => m.tiles || [])];
  const totalDora = countDoraInTiles(allMyTiles, doraList);
  const bestOuts = analysis.options.length > 0 ? analysis.options[0].outs : 0;
  const maxThreat = threats.reduce((m, t) => Math.max(m, t.intensity), 0);
  const pushMargin = computePushMargin(seat, analysis.curShanten, bestOuts, totalDora, maxThreat, stance);

  const shimochaSeat = (seat + 1) % 4;
  const shimochaOpenMelds = (state.melds[shimochaSeat] || []).length;
  let chosenOpt = analysis.options[0] || { tile: botHand[botHand.length - 1], afterShanten: analysis.curShanten, outs: 0 };
  let chosenDanger = calcTileDanger(seat, chosenOpt.tile, threats, botHand);

  // FOLD / MAWASHI-UCHI PATH
  if (maxThreat >= 0.45 && pushMargin < 0 && analysis.options.length > 0) {
    const allowMawashi = pushMargin > -0.35;
    let bestFoldScore = -Infinity;
    for (const opt of analysis.options) {
      const danger = calcTileDanger(seat, opt.tile, threats, botHand);
      const safeCount = threats.filter(th => th.safeSet.has(opt.tile.t34)).length;
      let score = -danger * 4.0 + safeCount * 15;
      if (allowMawashi && danger <= 24 && opt.afterShanten <= analysis.curShanten) {
        score += 40 + opt.outs * 0.8;
      } else {
        score += (opt.tile.isAka || doraList.includes(opt.tile.t34) ? -12 : 0);
      }
      if (score > bestFoldScore) {
        bestFoldScore = score;
        chosenOpt = opt;
        chosenDanger = danger;
      }
    }
    const prevPosture = state.botObservedPosture[seat];
    if (chosenDanger <= 26 && maxThreat >= 0.70) {
      state.botObservedPosture[seat] = 'folding';
      if (prevPosture !== 'folding') {
        setBotSpeech(seat,
          p.shiboriWeight > 0 ? '"Matching safe tiles. Won’t catch me dealing in."'
          : p.kuitanOpen ? '"Bad EV from here — pulling back to safe tiles."'
          : '"Tch… nothing worth pushing into that river."'
        );
      }
    }
    return { chosen: chosenOpt.tile, analysis, threats, stance, isFolding: true, pushMargin };
  }

  // OFFENSE / BUILDING PATH (Ukeire + Dora + Yaku Synergy + Shibori - Tile Danger)
  if (analysis.options.length > 0) {
    let bestBuildScore = -Infinity;
    for (const opt of analysis.options) {
      const remTiles = botHand.filter(t => t.uid !== opt.tile.uid);
      const danger = calcTileDanger(seat, opt.tile, threats, botHand);
      let score = -opt.afterShanten * 120;
      score += opt.outs * 3.4;
      if (opt.afterShanten === 0 && opt.isFuritenWait) score -= 38;
      score += estimateHandShapeBonus(seat, remTiles, state.melds[seat], opt.afterShanten, threats);

      if (opt.tile.isAka || doraList.includes(opt.tile.t34)) {
        score -= p.doraKeepWeight * 1.4;
        // Janki-ryū Turn-1 Taboo (第一打ドラ切り禁止): strict prohibition on Turn-1 Dora cuts
        if (p.jankiRyu && (state.discards[seat] || []).length === 0) {
          score -= 9999;
        }
      }

      // Shibori: avoid feeding live middle/dora-adjacent tiles to actual Shimocha ((seat + 1) % 4) when open
      if (p.shiboriWeight > 0 && shimochaOpenMelds >= 1 && opt.tile.t34 < 27) {
        const num = opt.tile.t34 % 9;
        const doraAdj = doraList.some(d => Math.floor(d / 9) === Math.floor(opt.tile.t34 / 9) && Math.abs(d - opt.tile.t34) <= 2);
        if ((num >= 2 && num <= 6) || doraAdj) score -= p.shiboriWeight;
      }

      const dangerScale = (threats.length > 0 ? 0.44 : 0.14) * p.safetyBase * stance.safetyWeight;
      score -= danger * dangerScale;

      if (score > bestBuildScore) {
        bestBuildScore = score;
        chosenOpt = opt;
        chosenDanger = danger;
      }
    }
  }

  if (maxThreat >= 0.75) {
    const prevPosture = state.botObservedPosture[seat];
    if (chosenDanger >= 45) {
      state.botObservedPosture[seat] = 'pushing';
      if (prevPosture !== 'pushing') {
        setBotSpeech(seat,
          p.jankiRyu ? '"Your Riichi doesn’t scare me. Coming straight through!"'
          : p.kuitanOpen ? '"Numbers say push — cutting into the threat."'
          : '"Calculated risk. Pressing forward."'
        );
      }
    } else if (chosenDanger <= 15) {
      state.botObservedPosture[seat] = 'folding';
    }
  }

  return { chosen: chosenOpt.tile, analysis, threats, stance, isFolding: false, pushMargin };
}

function decideBotTenpaiAction(seat, botHand, decision) {
  const p = BOT_PERSONAS[seat];
  const { analysis, threats, stance, isFolding } = decision;
  if (state.riichiDeclared[seat] || state.melds[seat].length > 0 || state.scores[seat] < 1000) return null;
  if (state.wallRemainingCount < 4 || isFolding) return null;

  const tenpaiOpts = analysis.options.filter(o => o.afterShanten === 0 && o.outs > 0);
  if (tenpaiOpts.length === 0) return null;

  const doraList = getActiveDoraT34List();
  const nonFuriten = tenpaiOpts.filter(o => !o.isFuritenWait);
  const pool = nonFuriten.length > 0 ? nonFuriten : tenpaiOpts;
  if (pool[0].isFuritenWait && !p.jankiRyu) return null; // Only Janki-ryū ever considers desperate Furiten Riichi

  pool.sort((a, b) => {
    const dA = calcTileDanger(seat, a.tile, threats, botHand);
    const dB = calcTileDanger(seat, b.tile, threats, botHand);
    if (p.jankiRyu) {
      const doraA = countDoraInTiles(botHand.filter(t => t.uid !== a.tile.uid), doraList);
      const doraB = countDoraInTiles(botHand.filter(t => t.uid !== b.tile.uid), doraList);
      return (doraB * 8 + b.outs) - (doraA * 8 + a.outs);
    }
    const riskW = p.shiboriWeight > 0 ? 0.35 : 0.15;
    return (b.outs - dB * riskW) - (a.outs - dA * riskW);
  });

  const best = pool[0];
  const remaining13 = botHand.filter(t => t.uid !== best.tile.uid);
  const yakuInfo = evaluateDamatenYaku(seat, remaining13, best.waitTiles);
  const maxThreat = threats.reduce((m, t) => Math.max(m, t.intensity), 0);

  let wantsRiichi = false;
  if (!yakuInfo.hasConfirmedYaku) {
    // Riichi-only Tenpai: must Riichi to Ron unless ultra-thin & unsafe for defensive persona
    wantsRiichi = !best.isFuritenWait && state.wallRemainingCount >= 6;
    if (p.shiboriWeight > 0 && ((best.outs <= 2 && state.wallRemainingCount <= 12) || (maxThreat >= 0.85 && best.outs <= 3))) {
      wantsRiichi = false;
    }
  } else if (p.jankiRyu) {
    // Janki-ryū slams Riichi for Ura-Dora + Ippatsu unless already holding Haneman+ while leading 1st late
    const skipHugeLead = stance.mode === 'LEAD_CONTROL' && yakuInfo.avgHan >= 6 && state.wallRemainingCount <= 14;
    wantsRiichi = !skipHugeLead && state.wallRemainingCount >= 6;
  } else if (p.kuitanOpen) {
    // Tempo persona mixes Damaten when guarding 1st or facing late threats
    if (stance.mode === 'LEAD_CONTROL' && yakuInfo.avgHan >= 2) wantsRiichi = false;
    else if (state.wallRemainingCount <= 10 || (maxThreat >= 0.85 && best.outs <= 4)) wantsRiichi = false;
    else wantsRiichi = (best.outs >= 5 || yakuInfo.avgHan === 1 || stance.mode === 'COMEBACK_HUNT');
  } else {
    // Defensive persona loves Damaten traps on narrow waits, 3+ han stealth hands, late wall, or big leads
    if (best.outs <= 5 || yakuInfo.avgHan >= 3 || state.wallRemainingCount <= 14 || maxThreat >= 0.65 || stance.mode === 'LEAD_CONTROL') {
      wantsRiichi = false;
    } else {
      wantsRiichi = (best.outs >= 6 && (yakuInfo.avgHan <= 2 || stance.mode === 'COMEBACK_HUNT'));
    }
  }

  return { tile: best.tile, declareRiichi: wantsRiichi };
}

function continueBotTurnAfterDraw(seat, drawn) {
  if (state.roundOver || state.callEffectLock || state.currentTurn !== seat) return;
  const botHand = state.hands[seat];

  if (canSeatWin(seat, null, true, false)) {
    setBotSpeech(seat, `"ツモ! TSUMO on ${drawn ? drawn.kanji : ''}!"`);
    claimWin(seat, true);
    return;
  }

  // Bot Kyuushu Kyuuhai (九種九牌): abort draw on 9 unique terminals/honors (keep pushing Kokushi at 10+)
  if (typeof canDeclareKyuushuKyuuhai === 'function' && canDeclareKyuushuKyuuhai(seat)) {
    const uniqueTerms = new Set(botHand.filter(t => t.term).map(t => t.t34));
    if (uniqueTerms.size < 10) {
      triggerAbortiveDraw('九種九牌', 'Kyuushu Kyuuhai', `${PLAYER_NAMES[seat]} declared 9+ unique terminals/honors on opening draw.`);
      return;
    }
  }

  const anyOpponentRiichi = state.riichiDeclared.some((r, i) => i !== seat && r);

  // Smart Kan Restraint: NEVER call Ankan/Kakan when an opponent is already in Riichi!
  if (!state.riichiDeclared[seat] && !anyOpponentRiichi && state.kanCount < 4 && drawQueue.length > 0) {
    const p = BOT_PERSONAS[seat];
    const openCount = state.melds[seat].length;
    const curShanten = calcShanten(tilesToCounts(botHand), openCount);
    const canKanNow = p.jankiRyu ? curShanten <= 2 : p.kuitanOpen ? curShanten <= 1 : (curShanten <= 1 && state.wallRemainingCount >= 16);

    if (canKanNow) {
      const hCounts = tilesToCounts(botHand);
      for (let t = 0; t < 34; t++) {
        if (hCounts[t] === 4 && botHand.length >= 5) {
          const testCounts = hCounts.slice();
          testCounts[t] = 0;
          const afterAnkanShanten = calcShanten(testCounts, openCount + 1);
          if (afterAnkanShanten <= curShanten) {
            const ankanTiles = takeFromHand(botHand, t, 4);
            state.melds[seat].push({ type: 'ankan', tiles: ankanTiles });
            const meldIdx = state.melds[seat].length - 1;
            state.ippatsuEligible = [false, false, false, false];
            setBotSpeech(seat, `"暗槓! Closed Kan on ${TILE_META[t].kanji}. New Dora in play."`);

            playSmallCallFx(seat, 'ankan', ankanTiles[0], meldIdx, {
              onComplete: () => {
                if (state.roundOver) return;
                // Check Kokushi Chankan (国士無双 槍槓) off Ankan
                if (typeof findKokushiChankanSeat === 'function') {
                  const chankanTile = { uid: 9000 + t, t34: t, isAka: false, ...TILE_META[t] };
                  const kSeat = findKokushiChankanSeat(seat, t);
                  if (kSeat === 0) {
                    state.pendingAction = { tile: chankanTile, fromSeat: seat, isChankan: true, isKokushiAnkan: true, canRon: true };
                    const actionBar = document.getElementById('action-call-bar');
                    const btnSlot = document.getElementById('action-call-buttons');
                    const promptEl = document.getElementById('action-call-prompt');
                    promptEl.innerHTML = `⚡ <strong>国士無双 槍槓!</strong> Rob ${PLAYER_NAMES[seat]}'s Ankan on <strong>${chankanTile.kanji}</strong>!`;
                    btnSlot.innerHTML = `
                      <button onclick="executePlayerRon()" class="px-3 py-1 rounded-[2px] bg-emerald-500 text-black font-extrabold text-xs hover:bg-emerald-400">
                        ⚡ 槍槓ロン CHANKAN RON! (${chankanTile.kanji})
                      </button>
                      <button onclick="passChankanInterrupt(${seat})" class="px-2.5 py-1 rounded-[2px] bg-white/15 text-white font-semibold text-xs hover:bg-white/25">
                        Pass
                      </button>
                    `;
                    actionBar.classList.remove('hidden');
                    return;
                  } else if (kSeat >= 1) {
                    setBotSpeech(kSeat, `"国士無双 槍槓! Robbing ${chankanTile.kanji} off the Ankan!"`);
                    state.hands[kSeat].push(chankanTile);
                    state.isChankanWin = true;
                    claimWin(kSeat, false, seat);
                    return;
                  }
                }
                finishBotKan(seat);
              }
            });
            return;
          }
        }
      }

      for (let mIdx = 0; mIdx < state.melds[seat].length; mIdx++) {
        const m = state.melds[seat][mIdx];
        if (m.type === 'pon') {
          const ponT34 = m.tiles[0].t34;
          const fourthIdx = botHand.findIndex(t => t.t34 === ponT34);
          if (fourthIdx >= 0) {
            const addedTile = botHand.splice(fourthIdx, 1)[0];
            m.type = 'kakan';
            m.tiles.push(addedTile);
            state.ippatsuEligible = [false, false, false, false];
            setBotSpeech(seat, `"加槓! Added Kan on ${TILE_META[ponT34].kanji}."`);

            playSmallCallFx(seat, 'kakan', addedTile, mIdx, {
              onComplete: () => {
                if (state.roundOver) return;
                for (let step = 1; step <= 3; step++) {
                  const other = (seat + step) % 4;
                  if (canSeatWin(other, addedTile, false, true)) {
                    if (other === 0) {
                      state.pendingAction = { tile: addedTile, fromSeat: seat, isChankan: true, canRon: true };
                      const actionBar = document.getElementById('action-call-bar');
                      const btnSlot = document.getElementById('action-call-buttons');
                      const promptEl = document.getElementById('action-call-prompt');
                      promptEl.innerHTML = `⚡ <strong>槍槓 CHANKAN!</strong> Rob ${PLAYER_NAMES[seat]}'s Kan on <strong>${addedTile.kanji}</strong>!`;
                      btnSlot.innerHTML = `
                        <button onclick="executePlayerRon()" class="px-3 py-1 rounded-[2px] bg-emerald-500 text-black font-extrabold text-xs shadow hover:bg-emerald-400">
                          ⚡ 槍槓ロン CHANKAN RON! (${addedTile.kanji})
                        </button>
                        <button onclick="passChankanInterrupt(${seat})" class="px-2.5 py-1 rounded-[2px] bg-white/15 text-white font-semibold text-xs hover:bg-white/25">
                          Pass
                        </button>
                      `;
                      actionBar.classList.remove('hidden');
                      return;
                    } else {
                      setBotSpeech(other, `"槍槓 CHANKAN! Robbing ${addedTile.kanji}!"`);
                      state.hands[other].push(addedTile);
                      state.isChankanWin = true;
                      claimWin(other, false, seat);
                      return;
                    }
                  }
                }
                finishBotKan(seat);
              }
            });
            return;
          }
        }
      }
    }
  }

  state.isRinshanDraw = false;
  let chosen = null;
  let botDeclaringRiichi = false;

  if (state.riichiDeclared[seat]) {
    state.ippatsuEligible[seat] = false;
    chosen = drawn || botHand[botHand.length - 1];
  } else {
    const decision = chooseBotDiscard(seat, botHand);
    chosen = decision.chosen;
    const tenpaiPlan = decideBotTenpaiAction(seat, botHand, decision);
    if (tenpaiPlan && tenpaiPlan.declareRiichi) {
      const noCallsOnTable = state.melds.every(m => m.length === 0);
      if (state.discards[seat].length === 0 && noCallsOnTable) {
        state.doubleRiichi[seat] = true;
      }
      state.riichiDeclared[seat] = true;
      state.ippatsuEligible[seat] = true;
      state.scores[seat] -= 1000;
      state.riichiSticks += 1;
      chosen = tenpaiPlan.tile;
      botDeclaringRiichi = true;
      const p = BOT_PERSONAS[seat];
      setBotSpeech(seat,
        p.jankiRyu ? '"立直 RIICHI! Come try your luck!"'
        : p.kuitanOpen ? '"立直 RIICHI. Clean and on schedule."'
        : '"立直 RIICHI. Let’s see what slips."'
      );
    } else if (tenpaiPlan && !tenpaiPlan.declareRiichi) {
      // Staying Damaten silently — pick the Damaten tile and emit NO spoiler cues!
      chosen = tenpaiPlan.tile;
    }
  }

  const initialLen = botHand.length;
  const idx = botHand.findIndex(t => t.uid === chosen.uid);
  const realIdx = idx >= 0 ? idx : 0;
  const [discarded] = botHand.splice(realIdx, 1);
  botHand.sort((a, b) => a.t34 - b.t34);

  if (botDeclaringRiichi) {
    discarded.sideways = true;
  }

  state.discards[seat].push(discarded);
  if (state.allDiscardedHistory && state.allDiscardedHistory[seat]) {
    state.allDiscardedHistory[seat].push(discarded.t34);
  }
  if (state.tempFuriten) {
    state.tempFuriten[seat] = false;
    state.tempFuritenTile[seat] = null;
  }
  if (state.kuikaeForbidden) state.kuikaeForbidden[seat] = [];
  syncDomHud();
  requestTableRedraw();

  if (botDeclaringRiichi) {
    let bannerDone = false;
    let discardDone = false;
    const finishBotRiichi = () => {
      if (!bannerDone || !discardDone || state.roundOver) return;
      setCallEffectLock(false);
      syncDomHud();
      requestTableRedraw();
      resolvePostDiscard(discarded, seat);
    };
    setCallEffectLock(true);
    if (typeof triggerFigurineAction === 'function') triggerFigurineAction('dance', 3840);
    animateRiichiStickDrop(seat, () => {
      if (state.roundOver) return;
      scheduleCallFxTimer(() => {
        if (state.roundOver) return;
        playBigMomentBanner(
          'riichi',
          [{ seat, name: PLAYER_NAMES[seat] }],
          state.doubleRiichi[seat] ? 'ダブル立直' : 'RIICHI',
          { durationMs: 2500, keepLock: true, onComplete: () => { bannerDone = true; finishBotRiichi(); } }
        );
      }, 800);
    });
    animateTileDiscard(seat, discarded, realIdx, initialLen, true, () => {
      discardDone = true;
      finishBotRiichi();
    });
    return;
  }

  animateTileDiscard(seat, discarded, realIdx, initialLen, botDeclaringRiichi, () => {
    syncDomHud();
    requestTableRedraw();
    resolvePostDiscard(discarded, seat);
  });
}
