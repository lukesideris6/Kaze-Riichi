/**
 * KAZE // RIICHI CLUB — Core Tile Definitions, Wall Generator & Vector Art Renderer
 * Standard 34-tile index mapping:
 *   0..8   : 1m - 9m (Manzu / Characters)
 *   9..17  : 1p - 9p (Pinzu / Dots)
 *   18..26 : 1s - 9s (Souzu / Bamboo)
 *   27..30 : Winds (East 東, South 南, West 西, North 北)
 *   31..33 : Dragons (Haku 白, Hatsu 發, Chun 中)
 */

export const SUITS = ['m', 'p', 's', 'z'];

export const TILE_META = [
  // Manzu (0-8)
  { id: 0, code: '1m', suit: 'm', num: 1, kanji: '一', sub: '萬', label: '1 Man', isTermOrHonor: true },
  { id: 1, code: '2m', suit: 'm', num: 2, kanji: '二', sub: '萬', label: '2 Man', isTermOrHonor: false },
  { id: 2, code: '3m', suit: 'm', num: 3, kanji: '三', sub: '萬', label: '3 Man', isTermOrHonor: false },
  { id: 3, code: '4m', suit: 'm', num: 4, kanji: '四', sub: '萬', label: '4 Man', isTermOrHonor: false },
  { id: 4, code: '5m', suit: 'm', num: 5, kanji: '五', sub: '萬', label: '5 Man', isTermOrHonor: false },
  { id: 5, code: '6m', suit: 'm', num: 6, kanji: '六', sub: '萬', label: '6 Man', isTermOrHonor: false },
  { id: 6, code: '7m', suit: 'm', num: 7, kanji: '七', sub: '萬', label: '7 Man', isTermOrHonor: false },
  { id: 7, code: '8m', suit: 'm', num: 8, kanji: '八', sub: '萬', label: '8 Man', isTermOrHonor: false },
  { id: 8, code: '9m', suit: 'm', num: 9, kanji: '九', sub: '萬', label: '9 Man', isTermOrHonor: true },
  // Pinzu (9-17)
  { id: 9,  code: '1p', suit: 'p', num: 1, kanji: '①', sub: '筒', label: '1 Pin', isTermOrHonor: true },
  { id: 10, code: '2p', suit: 'p', num: 2, kanji: '②', sub: '筒', label: '2 Pin', isTermOrHonor: false },
  { id: 11, code: '3p', suit: 'p', num: 3, kanji: '③', sub: '筒', label: '3 Pin', isTermOrHonor: false },
  { id: 12, code: '4p', suit: 'p', num: 4, kanji: '④', sub: '筒', label: '4 Pin', isTermOrHonor: false },
  { id: 13, code: '5p', suit: 'p', num: 5, kanji: '⑤', sub: '筒', label: '5 Pin', isTermOrHonor: false },
  { id: 14, code: '6p', suit: 'p', num: 6, kanji: '⑥', sub: '筒', label: '6 Pin', isTermOrHonor: false },
  { id: 15, code: '7p', suit: 'p', num: 7, kanji: '⑦', sub: '筒', label: '7 Pin', isTermOrHonor: false },
  { id: 16, code: '8p', suit: 'p', num: 8, kanji: '⑧', sub: '筒', label: '8 Pin', isTermOrHonor: false },
  { id: 17, code: '9p', suit: 'p', num: 9, kanji: '⑨', sub: '筒', label: '9 Pin', isTermOrHonor: true },
  // Souzu (18-26)
  { id: 18, code: '1s', suit: 's', num: 1, kanji: '🦚', sub: '索', label: '1 Sou', isTermOrHonor: true },
  { id: 19, code: '2s', suit: 's', num: 2, kanji: '2', sub: '索', label: '2 Sou', isTermOrHonor: false },
  { id: 20, code: '3s', suit: 's', num: 3, kanji: '3', sub: '索', label: '3 Sou', isTermOrHonor: false },
  { id: 21, code: '4s', suit: 's', num: 4, kanji: '4', sub: '索', label: '4 Sou', isTermOrHonor: false },
  { id: 22, code: '5s', suit: 's', num: 5, kanji: '5', sub: '索', label: '5 Sou', isTermOrHonor: false },
  { id: 23, code: '6s', suit: 's', num: 6, kanji: '6', sub: '索', label: '6 Sou', isTermOrHonor: false },
  { id: 24, code: '7s', suit: 's', num: 7, kanji: '7', sub: '索', label: '7 Sou', isTermOrHonor: false },
  { id: 25, code: '8s', suit: 's', num: 8, kanji: '8', sub: '索', label: '8 Sou', isTermOrHonor: false },
  { id: 26, code: '9s', suit: 's', num: 9, kanji: '9', sub: '索', label: '9 Sou', isTermOrHonor: true },
  // Honors (27-33)
  { id: 27, code: '1z', suit: 'z', num: 1, kanji: '東', sub: 'E', label: 'East Wind', isTermOrHonor: true },
  { id: 28, code: '2z', suit: 'z', num: 2, kanji: '南', sub: 'S', label: 'South Wind', isTermOrHonor: true },
  { id: 29, code: '3z', suit: 'z', num: 3, kanji: '西', sub: 'W', label: 'West Wind', isTermOrHonor: true },
  { id: 30, code: '4z', suit: 'z', num: 4, kanji: '北', sub: 'N', label: 'North Wind', isTermOrHonor: true },
  { id: 31, code: '5z', suit: 'z', num: 5, kanji: '白', sub: 'Wht', label: 'Haku (White)', isTermOrHonor: true },
  { id: 32, code: '6z', suit: 'z', num: 6, kanji: '發', sub: 'Grn', label: 'Hatsu (Green)', isTermOrHonor: true },
  { id: 33, code: '7z', suit: 'z', num: 7, kanji: '中', sub: 'Red', label: 'Chun (Red)', isTermOrHonor: true }
];

/**
 * Given a Dora Indicator tile34 index, returns the actual Dora tile34 index.
 */
export function getDoraFromIndicator(ind34) {
  if (ind34 >= 0 && ind34 <= 8) return ind34 === 8 ? 0 : ind34 + 1;
  if (ind34 >= 9 && ind34 <= 17) return ind34 === 17 ? 9 : ind34 + 1;
  if (ind34 >= 18 && ind34 <= 26) return ind34 === 26 ? 18 : ind34 + 1;
  if (ind34 >= 27 && ind34 <= 30) return ind34 === 30 ? 27 : ind34 + 1;
  if (ind34 >= 31 && ind34 <= 33) return ind34 === 33 ? 31 : ind34 + 1;
  return 0;
}

/**
 * Builds and shuffles a full 136-tile Riichi wall with 3 Aka-Dora (Red 5s).
 */
export function createWall() {
  const wall = [];
  let uid = 0;
  for (let t34 = 0; t34 < 34; t34++) {
    for (let copy = 0; copy < 4; copy++) {
      const isAka = copy === 0 && (t34 === 4 || t34 === 13 || t34 === 22);
      wall.push({
        uid: uid++,
        t34,
        isAka,
        ...TILE_META[t34]
      });
    }
  }
  // Fisher-Yates shuffle
  for (let i = wall.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [wall[i], wall[j]] = [wall[j], wall[i]];
  }
  return wall;
}

/**
 * Parses shorthand notation like "123m456p789s1122z" into an array of tile objects.
 */
export function parseHandString(str) {
  const result = [];
  let buffer = [];
  let uid = 900;
  for (const ch of str) {
    if (ch >= '0' && ch <= '9') {
      buffer.push(Number(ch));
    } else if (['m', 'p', 's', 'z'].includes(ch)) {
      const base = ch === 'm' ? 0 : ch === 'p' ? 9 : ch === 's' ? 18 : 27;
      for (const n of buffer) {
        const isAka = n === 0;
        const num = isAka ? 5 : n;
        const t34 = base + (num - 1);
        result.push({
          uid: uid++,
          t34,
          isAka,
          ...TILE_META[t34]
        });
      }
      buffer = [];
    }
  }
  return result.sort((a, b) => a.t34 - b.t34);
}
