/**
 * KAZE // RIICHI CLUB — Application Controller
 * Connects the modular Riichi Engine (src/engine/*) with the UI views.
 */

import { TILE_META, createWall, getDoraFromIndicator, parseHandString } from './engine/tiles.js';
import { analyzeDiscardUkeire, calculateShanten, evaluateWinningHand, tilesToCounts } from './engine/shanten.js';
import { BOT_PROFILES, chooseBotAction } from './engine/bots.js';
import { TABLE_THEMES, WWYD_PUZZLES, YAKU_GUIDE } from './data/puzzles.js';
import { TileAudioEngine } from './renderer/audio_synth.js';
import { getPhotoTileCell, PHOTO_ATLAS_COLS, PHOTO_ATLAS_ROWS } from './renderer/atlas_generator.js';
import { TILE_DIMS, DampedSpringTweenGroup, createChamferedTileGeometry } from './renderer/three_instanced_table.js';

export const AppState = {
  showWesternIndices: true,
  showSenseiHud: true,
  activeTheme: TABLE_THEMES[0],
  wall: [],
  doraIndicators: [],
  uraIndicators: [],
  scores: [25000, 25000, 25000, 25000],
  riichiPool: 0,
  riichiPlayers: [],
  hands: [[], [], [], []],
  openMelds: [[], [], [], []],
  discards: [[], [], [], []],
  currentTurn: 0,
  roundOver: false,
  activePuzzleIdx: 0
};

export function initMatch(preset = 'random') {
  AppState.wall = createWall();
  AppState.doraIndicators = [AppState.wall.pop()];
  AppState.uraIndicators = [AppState.wall.pop()];
  AppState.riichiPlayers = [];
  AppState.openMelds = [[], [], [], []];
  AppState.discards = [[], [], [], []];
  AppState.currentTurn = 0;
  AppState.roundOver = false;

  if (preset === 'tenpai') {
    AppState.hands[0] = parseHandString('234m456p23467s33z9m');
  } else if (preset === 'dora_monster') {
    const d34 = getDoraFromIndicator(AppState.doraIndicators[0].t34);
    const code = TILE_META[d34].code;
    AppState.hands[0] = parseHandString(`234m056p345s777z${code}${code}`);
  } else {
    AppState.hands[0] = AppState.wall.splice(0, 14).sort((a, b) => a.t34 - b.t34);
  }

  for (let seat = 1; seat <= 3; seat++) {
    AppState.hands[seat] = AppState.wall.splice(0, 13).sort((a, b) => a.t34 - b.t34);
  }

  return AppState;
}

export {
  TILE_META,
  getDoraFromIndicator,
  parseHandString,
  analyzeDiscardUkeire,
  calculateShanten,
  evaluateWinningHand,
  tilesToCounts,
  BOT_PROFILES,
  chooseBotAction,
  TABLE_THEMES,
  WWYD_PUZZLES,
  YAKU_GUIDE,
  TileAudioEngine,
  getPhotoTileCell,
  PHOTO_ATLAS_COLS,
  PHOTO_ATLAS_ROWS,
  TILE_DIMS,
  DampedSpringTweenGroup,
  createChamferedTileGeometry
};
