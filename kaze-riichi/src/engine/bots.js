/**
 * KAZE // RIICHI CLUB — AI Bot Decision Engine
 * Three distinct NYC Club AI archetypes with Ukeire offense & Betaori (Genbutsu/Honor) defense.
 */

import { analyzeDiscardUkeire, calculateShanten, tilesToCounts } from './shanten.js';
import { getDoraFromIndicator } from './tiles.js';

export const BOT_PROFILES = [
  {
    seat: 1,
    wind: 'South',
    windKanji: '南',
    name: 'Sora // Soho Tactician',
    club: 'Mercer St. Tile Society',
    style: 'Speed & Ukeire Efficiency',
    aggression: 0.65
  },
  {
    seat: 2,
    wind: 'West',
    windKanji: '西',
    name: 'Mako // Bushwick Aggressor',
    club: 'Jefferson L Night Parlor',
    style: 'Riichi & Dora Pusher',
    aggression: 0.90
  },
  {
    seat: 3,
    wind: 'North',
    windKanji: '北',
    name: 'Kenji // Chinatown Sensei',
    club: 'Doyers St. Club 1984',
    style: 'Betaori Defense & Value',
    aggression: 0.35
  }
];

/**
 * Chooses which tile a bot should discard from its 14-tile hand, and whether to declare Riichi.
 */
export function chooseBotAction({
  botSeat,
  handTiles,
  openMelds = [],
  riichiPlayers = [],
  discardsBySeat = [[], [], [], []],
  doraIndicators = [],
  visibleCounts = null
}) {
  const profile = BOT_PROFILES[botSeat - 1] || BOT_PROFILES[0];
  const doraSet = new Set(doraIndicators.map(ind => getDoraFromIndicator(ind.t34)));

  // If bot is already in Riichi, must Tsumogiri (discard the last drawn tile)
  if (riichiPlayers.includes(botSeat)) {
    return {
      discardTile: handTiles[handTiles.length - 1],
      declareRiichi: false,
      reason: 'Riichi Auto-Discard (Tsumogiri)'
    };
  }

  const analysis = analyzeDiscardUkeire(handTiles, openMelds.length, visibleCounts);
  const currentShanten = analysis.currentShanten;

  // Check if someone else is in Riichi and this bot should fold (Betaori)
  const threatSeats = riichiPlayers.filter(s => s !== botSeat);
  const shouldFold = threatSeats.length > 0 && currentShanten >= 1 && Math.random() > profile.aggression;

  if (shouldFold) {
    // Collect Genbutsu (100% safe tiles discarded by the Riichi threat(s))
    const genbutsuSet = new Set();
    for (const ts of threatSeats) {
      for (const d of discardsBySeat[ts]) {
        genbutsuSet.add(d.t34);
      }
    }

    // Score each tile in hand by safety
    let safestTile = handTiles[0];
    let bestSafetyScore = -999;

    for (const t of handTiles) {
      let safety = 0;
      if (genbutsuSet.has(t.t34)) safety += 100; // 100% safe against first threat
      if (t.suit === 'z') safety += 35;          // Honors are safer than middle tiles
      if (t.num === 1 || t.num === 9) safety += 20; // Terminals safer than 4/5/6
      if (doraSet.has(t.t34) || t.isAka) safety -= 25; // Avoid dealing in with Dora
      if (safety > bestSafetyScore) {
        bestSafetyScore = safety;
        safestTile = t;
      }
    }

    return {
      discardTile: safestTile,
      declareRiichi: false,
      reason: 'Betaori (Defensive Fold vs. Riichi)'
    };
  }

  // Offensive Ukeire Selection (with Dora retention bonus for Mako/Kenji)
  let bestOption = analysis.options[0];
  let bestScore = -9999;

  for (const opt of analysis.options) {
    let score = -opt.shantenAfter * 100 + opt.ukeireCount * 3;
    const isDora = doraSet.has(opt.tile.t34) || opt.tile.isAka;
    if (isDora) score -= 14 * profile.aggression;
    if (opt.tile.isTermOrHonor) score += 2;
    if (score > bestScore) {
      bestScore = score;
      bestOption = opt;
    }
  }

  // Declare Riichi if closed hand reaches Tenpai (shantenAfter === 0) with good wait
  const canRiichi = openMelds.length === 0 && bestOption.shantenAfter === 0 && bestOption.ukeireCount > 0;

  return {
    discardTile: bestOption.tile,
    declareRiichi: canRiichi,
    reason: canRiichi ? 'Tenpai Reached — Declaring Riichi!' : `Max Ukeire (${bestOption.ukeireCount} outs)`
  };
}
