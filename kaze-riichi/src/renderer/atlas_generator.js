/**
 * KAZE // RIICHI CLUB — Photographic 9x5 Tile Atlas Mapper & Normal Map Extractor
 * Uses the authentic 9-column x 5-row photographic Japanese Mahjong tile sheet:
 *   - Row 0 (cols 0..8): 1p - 9p (Pinzu / Circles)
 *   - Row 1 (cols 0..8): 1s - 9s (Souzu / Bamboo)
 *   - Row 2 (cols 0..8): 1m - 9m (Manzu / Characters)
 *   - Row 3 (cols 0..6): 東, 南, 西, 北, 白, 發, 中 (Winds & Dragons)
 *   - Row 4 (cols 4..6): Red 5p (col 4), Red 5s (col 5), Red 5m (col 6)
 */

export const PHOTO_ATLAS_COLS = 9;
export const PHOTO_ATLAS_ROWS = 5;

/**
 * Returns { col, row, uOff, vOff, uScale, vScale } in the 9x5 photographic tile atlas.
 * Applies a subtle cell inset so only the clean interior face of each photographed tile is sampled.
 */
export function getPhotoTileCell(t34, isAka = false) {
  let col = 0;
  let row = 0;

  if (isAka) {
    row = 4;
    if (t34 === 13) col = 4;      // Red 5p
    else if (t34 === 22) col = 5; // Red 5s
    else if (t34 === 4) col = 6;  // Red 5m
  } else if (t34 >= 9 && t34 <= 17) {
    // Pinzu 1p..9p -> Row 0
    row = 0;
    col = t34 - 9;
  } else if (t34 >= 18 && t34 <= 26) {
    // Souzu 1s..9s -> Row 1
    row = 1;
    col = t34 - 18;
  } else if (t34 >= 0 && t34 <= 8) {
    // Manzu 1m..9m -> Row 2
    row = 2;
    col = t34;
  } else if (t34 >= 27 && t34 <= 33) {
    // Honors 1z..7z -> Row 3, cols 0..6
    row = 3;
    col = t34 - 27;
  }

  const insetU = 0.075;
  const insetV = 0.075;
  const cellW = 1.0 / PHOTO_ATLAS_COLS;
  const cellH = 1.0 / PHOTO_ATLAS_ROWS;

  return {
    col,
    row,
    uOff: (col + insetU) * cellW,
    vOff: (row + insetV) * cellH,
    uScale: (1.0 - insetU * 2.0) * cellW,
    vScale: (1.0 - insetV * 2.0) * cellH
  };
}
