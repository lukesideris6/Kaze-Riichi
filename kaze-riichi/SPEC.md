# KAZE // RIICHI CLUB 3D — Full Technical Specification & Architecture

This specification documents the architecture, gameplay flow, dice/wall-break mathematics, implemented Riichi rules, AI/coaching engines, WebGL2 rendering pipeline, and remaining roadmap for **KAZE // RIICHI CLUB 3D** ([index.html](index.html)).

---

## 0. Project Architecture & File Layout

The app runs directly via classic `<script>` tags (compatible with both `file://` and HTTP hosting) with zero build step required:

| File | Responsibility |
| :--- | :--- |
| [index.html](index.html) | App shell, header toggles, deal presets, 3D canvas, 2D HUD overlays, modals, Jansei Coach panel, articles, and full-screen Yaku cheat sheet |
| [css/styles.css](css/styles.css) | Dark parlor green + muted sage (`#5c8d74` / `#86b89c`) styling, `rounded-[2px]` borders, 2D tile hover lift (`-2.5px`), and scrollbar/layout polish |
| [js/atlas.js](js/atlas.js) | Embedded `9×5` photographic tile atlas data URI (`window.TILE_ATLAS_DATA_URI`) |
| [js/state.js](js/state.js) | `TILE_META`, `renderPhotoTile2D()`, `tweenGroup`, `BOT_CHARACTERS`, seat-persona mapping & shuffling, global `state`, and wall loop constants |
| [js/audio.js](js/audio.js) | Procedural WebAudio tile clacks & sounds; unlocks on first `pointerdown`/`keydown` and drops queued/hidden-tab triggers (`document.hidden` / `ctx.state !== 'running'`) |
| [js/renderer.js](js/renderer.js) | WebGL2 3D engine (6 shader programs), instanced tile rendering, AMOS REX III rim & felt seams, 3D center console canvas texture, dice animation, and continuous camera preset blending |
| [js/shanten.js](js/shanten.js) | Combinatorial shanten solver, live-tile `analyzeUkeire()`, Dora & Yakuhai tie-breakers, Yaku-aware wait quality (`scoreHandWaitQuality()`), `getTileDefenseInfo()` (`カベ Kabe`, `スジ Suji`, `⚠️ 危険`), and `buildHandBlocks()` |
| [js/scoring.js](js/scoring.js) | Recursive hand decomposition, full Yaku & Yakuman evaluator (incl. `isKokushiHand()`), Fu calculator, Dora/Kan-Dora/Aka-Dora/Ura-Dora, and exact zero-sum Tsumo payout splits |
| [js/ai.js](js/ai.js) | Fair parlor AI (public table state + own hand only), stance machine & home-club live descriptions, Push/Fold & Betaori, call gatekeeper, dynamic Shimocha Shibori, and Janki-ryū snap-discard timing |
| [js/game.js](js/game.js) | `buildWall()`, physical 68-stack wall & King's Wall, 5-stage ceremony, turn loop, calls (`Pon`/`Chii`/`Daiminkan`/`Ankan`/`Kakan`), `Kuikae`, Abortive Draws, Atamahane / Multiple Ron, Pao, Nagashi Mangan, Kokushi Chankan, and Ryuukyoku |
| [js/ui.js](js/ui.js) | Camera/HUD/rule toggles, `update2DConsoleHud()`, Jansei Coach & Shapes panel, `YAKU_GUIDE` data-driven handbook, articles tabs, and bot-card templates |

*(Note: `kaze-riichi/src/` is an earlier unused ES-module scaffold except for `src/assets/Yakus-v1.6-en.jpg`, which `index.html` references directly.)*

---

## 1. Dice Roll Mechanics, Wall Break & Deal Ceremony

### 1.1 Preliminary Dealer Selection Roll (`親決め` / `selectInitialDealer`)
Executed at the start of a new game (when `state.dealerSeat === undefined`) or on `startAnimatedNewGame(true)`.

- **Seats (Counter-Clockwise around the table):**
  - `Seat 0`: **YOU** (Bottom / South of screen)
  - `Seat 1..3`: Shuffled bot characters (**Takahashi**, **Mutou**, **Jounouchi**) via `shuffleBotSeats()` → `state.seatCharacters`, mapped into `BOT_PERSONAS` and `PLAYER_NAMES` by `syncSeatPersonaMaps()`.
- **Formula (2d6, `dice = d1 + d2` ∈ [2, 12]):**
  $$\text{dealerSeat} = (\text{dice} - 1) \bmod 4$$
  - **5, 9** → `Seat 0` (YOU) | **2, 6, 10** → `Seat 1` | **3, 7, 11** → `Seat 2` | **4, 8, 12** → `Seat 3`
- **Subsequent Rounds (`claimWin` / `claimMultiRon` / `triggerRyuukyoku`):**
  - **Renchan (`連荘`):** Dealer retains `dealerSeat` and `state.honbaCount++` if the dealer wins (including winning in Multiple Ron) or is Tenpai at Ryuukyoku.
  - **Oya-nagare (`親流れ`):** `state.dealerSeat = (state.dealerSeat + 1) % 4`, `subRound` advances (`東一局` → `東二局`), and `honbaCount` resets to `0` (stays incremented after Ryuukyoku).

### 1.2 Wall Break Point & King's Wall (`開門` / `initializePhysicalWallSystem`)
The 136 tiles form **68 stacks of 2 tiles** (`topTile`, `bottomTile`), 17 stacks per side:
- **Clockwise Loop (`clockwiseLoop`):**
  1. South Wall (`wallIdx = 0`): `sIdx` `16 → 0` (`wallLoopStarts[0] = 0`)
  2. West Wall (`wallIdx = 3`): `sIdx` `67 → 51` (`wallLoopStarts[3] = 17`)
  3. North Wall (`wallIdx = 2`): `sIdx` `34 → 50` (`wallLoopStarts[2] = 34`)
  4. East Wall (`wallIdx = 1`): `sIdx` `17 → 33` (`wallLoopStarts[1] = 51`)
- **Broken Wall & Break Stack:**
  $$\text{brokenWall} = (\text{dealerSeat} + \text{dice} - 1) \bmod 4$$
  $$\text{breakIdxInLoop} = (\text{wallLoopStarts}[\text{brokenWall}] + \text{dice}) \bmod 68$$
  $$\text{breakStack} = \text{clockwiseLoop}[\text{breakIdxInLoop}]$$

```mermaid
flowchart LR
    subgraph KingsWall["King's Wall / 王牌 (7 Stacks = 14 Tiles, CCW of Break)"]
        D4["Stack -7..-4\nHidden Kan-Dora\n& Ura-Dora"] --> D3["Stack -3\nFlipped Face-Up\nDora Indicator"]
        D3 --> R1["Stack -2..-1\nRinshan Kaihou\n(4 Replacement Tiles)"]
    end
    subgraph LiveWall["Live Wall / 壁牌 (61 Stacks = 122 Tiles, CW from Break)"]
        B0["Stack 0 (breakIdxInLoop)\nFirst Deal / Draw Stack"] --> B1["Stack +1..+60\nSequential Draw Queue"]
    end
    R1 -. "Visual Gap\n(Break Point / 開門)" .- B0
```

- **King's Wall (7 stacks = 14 tiles):** Preceding `breakIdxInLoop` in `clockwiseLoop`: `k = 1, 2` for Rinshan replacement tiles, `k = 3` for initial face-up Dora indicator, `k = 4..7` for Kan-Dora / Ura-Dora indicators.
- **Live Wall Draw Queue (61 stacks = 122 tiles):** Advances clockwise from `breakIdxInLoop`, pushing `top` then `bottom` into `drawQueue`.

### 1.3 5-Stage AMOS Deal Ceremony (`startAnimatedNewGame`)
1. **Empty-table beat (500 ms)** followed by complete walls rising smoothly from below the felt.
2. **3D/2D 2d6 Dice Roll (`サイコロ`)** displaying the roll and target dealer/wall in `#ceremony-toast`.
3. **Wall Break (`開門`) & Dora Flip** parting the target wall at `diceRoll` and flipping stack `-3` face-up.
4. **Authentic `4 - 4 - 4 - 1 - 1` Haipai Deal (`配牌`)** rotating counter-clockwise from `dealerSeat` (with a 0.8s Kan → Rinshan delay during play).
5. **Riipai (`理牌`)** sorting hands and starting turn play.

---

## 2. Core Data Repositories & State

### 2.1 Tile Repository (`TILE_META` & `buildWall`)
34 canonical tile definitions (`t34` ∈ [0, 33]):
| `t34` Range | Suit | Codes | Kanji | Atlas Row |
| :--- | :--- | :--- | :--- | :--- |
| `0 .. 8` | `'m'` (Manzu) | `1m .. 9m` | `一萬 .. 九萬` | Row `2`, Cols `0..8` |
| `9 .. 17` | `'p'` (Pinzu) | `1p .. 9p` | `一筒 .. 九筒` | Row `0`, Cols `0..8` |
| `18 .. 26` | `'s'` (Souzu) | `1s .. 9s` | `一索 .. 九索` | Row `1`, Cols `0..8` |
| `27 .. 30` | `'z'` (Winds) | `1z .. 4z` | `東, 南, 西, 北` | Row `3`, Cols `0..3` |
| `31 .. 33` | `'z'` (Dragons) | `5z .. 7z` | `白, 發, 中` | Row `3`, Cols `4..6` |
| Red Fives (`isAka`) | `'m'`, `'p'`, `'s'` | `0m`, `0p`, `0s` | Red `伍萬, 五筒, 五索` | Row `4`, Cols `6, 4, 5` |

- **Default Red Fives (`akaDoraEnabled: true`):** **3 Red Fives** (`1× 5m`, `1× 5p`, `1× 5s` — `c === 0 && (t34 === 4 || t34 === 13 || t34 === 22)`).
- **Toggle (`#btn-aka-dora` → `toggleAkaDora()`):** Switches between **`Red 5s: ON`** (rose background, 3 red fives) and **`Red 5s: OFF`** (dark green background, 0 red fives). Applies on the next deal.
- **2D Tile Rendering (`renderPhotoTile2D`):** `'sm'` tiles in the Jansei display use sharp `rounded-[2px]` corners matching the UI grid.

### 2.2 Global `state` Object ([js/state.js](js/state.js))
Key fields (single source of truth for WebGL2 + DOM HUD):
- **Seats & Rules:** `seatCharacters` (`['you', 'takahashi', 'mutou', 'jounouchi']`), `multiRonMode` (`false` = Atamahane default, `true` = Double/Triple Ron), `akaDoraEnabled` (`true` default = 3 Red Fives).
- **Camera & UI:** `fovDeg`, `pitchDeg`, `yawDeg`, `dragYawDeg`, `dragPitchDeg`, `currentPreset` (`'24' | '36' | 'pro' | 'ortho'`), `isOrtho`, `showSensei`, `showHandShapes` (persisted in `localStorage` under `kaze_show_shapes`), `tableStyle` (`'classic' | 'rex3'`), `bgStyle` (`'vapor' | 'void'`), `feltColor`, `spineColor`.
- **Round & Wall:** `dealerSeat`, `roundWind`, `subRound`, `roundIdx`, `honbaCount`, `riichiSticks`, `wallRemainingCount`, `wall`, `doraIndicator`, `kanDoraIndicators`, `kanCount`, `rinshanTilesDrawn`, `rinshanStackIndices`, `doraStackIndices`, `isRinshanDraw`.
- **Per-Seat Arrays (`0..3`):** `scores` (starting `[25000, 25000, 25000, 25000]`; currently no floor at 0 / no Tobi), `hands`, `melds`, `discards`, `riichiDeclared`, `ippatsuEligible`, `doubleRiichi`, `botObservedPosture`, `postRiichiSafe`, `allDiscardedHistory`, `tempFuriten`/`tempFuritenTile`, `riichiFuriten`/`riichiFuritenTile`, `kuikaeForbidden`, `pao`, `discardWasCalled`.
- **Abortive-Draw Tracking:** `firstFourDiscards`, `pendingSuukaikan`.

---

## 3. Implemented Rules, AI & Coaching Engines

### 3.1 Official Riichi Rules Implemented ([js/game.js](js/game.js), [js/scoring.js](js/scoring.js))
- **Exact Zero-Sum Tsumo Payouts:** Non-dealer Tsumo splits Dealer `½` (`2 × base`) and non-dealers `¼` (`1 × base`) rounded up to 100s (`tsumoDealerPay` / `tsumoNonDealerPay`), keeping table sum strictly conserved at 100,000点.
- **Riichi Guards:** Requires `>= 1,000点` and `state.wallRemainingCount >= 4` live wall tiles.
- **Legal Ankan During Riichi (`canRiichiAnkan()`):** Allowed only when it does not alter waits or hand decomposition.
- **Kuikae (`喰い替え` — Swap-Calling Ban):** `getKuikaeForbiddenT34s()` prevents immediately discarding the called tile or the opposite end of a called sequence after Pon/Chii.
- **Red-5 vs. Regular-5 Selection on Calls:** `extractSpecificTileFromHand()` presents dual Pon/Chii buttons whenever the player holds both `0m/0p/0s` and `5m/5p/5s`.
- **Atamahane / Multiple Ron (`#btn-multi-ron` → `toggleMultiRon()`):** Defaults to **Atamahane** (closest winner counter-clockwise); toggling to **Multiple Ron** enables Double/Triple Ron via `claimMultiRon()` (Honba & Riichi pot go to the closest winner counter-clockwise; Renchan if dealer is among winners).
- **All 4 Abortive Draws (`途中流局`):** `九種九牌` (Kyuushu Kyuuhai), `四風連打` (Suufon Renda), `四槓散了` (Suukaikan), and `四家立直` (Suucha Riichi).
- **Rare Edge Rules:**
  - **Pao (`責任払い`):** `checkAndRecordPao(seat, fromSeat)` on 3rd dragon meld (`Daisangen`) or 4th wind meld (`Daisuushii`), applied in `claimWin()` and `claimMultiRon()`.
  - **Nagashi Mangan (`流し満貫`):** Tracks `state.discardWasCalled[fromSeat]` on Pon/Chii/Daiminkan; settles Mangan Tsumo payouts in `triggerRyuukyoku()` instead of Noten Bappu.
  - **Kokushi Chankan (`国士無双 槍槓`) off Ankan:** `isKokushiHand()` + `findKokushiChankanSeat()`, checked on both player and bot Ankan.
- **Complete Yaku, Yakuman & Fu Evaluator:** Covers Tenhou, Chiihou, Kokushi Musou, Suuankou, Daisangen, Shousuushii, Daisuushii, Tsuuiisou, Chinroutou, Ryuuiisou, Chuuren Poutou, Suukantsu, Kazoe Yakuman (13+ Han), Double/Single Riichi, Ippatsu, Menzen Tsumo, Rinshan Kaihou, Chankan, Haitei/Houtei, Pinfu, Tanyao (Kuitan enabled), Iipeikou, Yakuhai, Chiitoitsu (25 Fu), Sanshoku Doujun/Doukou, Ittsuu, Chanta, Toitoi, Sanankou, Sankantsu, Honroutou, Shousangen, Ryanpeikou, Junchan, Honitsu, Chinitsu, and Dora/Kan-Dora/Aka-Dora/Ura-Dora.
- **Ryuukyoku (`流局`) & 3D Hand Reveal (`倒牌`):** Noten Bappu 3,000-pt pool, face-up fall-forward animation for winning / Tenpai hands, and net round deltas in `#result-scores-standings`.

### 3.2 Rules Comparison vs. M-League & Saikouisen
| Rule | Kaze-Riichi (Current) | M-League | Saikouisen |
| :--- | :--- | :--- | :--- |
| Starting / Return | 25,000点 (continuous) | 25,000 / 30,000 (+Oka) | 30,000 / 30,000 (no Oka) |
| Red 5s (`赤ドラ`) | **3** default (toggleable `ON`/`OFF`) | 3 (`1×0m, 1×0p, 1×0s`) | 0 |
| Double / Triple Ron | Toggle: **Atamahane** (default) / Multiple Ron | Atamahane | Multiple Ron |
| Abortive Draws (`途中流局`) | All 4 | None | None |
| Kiriage Mangan | No (7,700 / 11,600) | Yes | No |
| Kazoe Yakuman (13+翻) | Yes | No (cap Sanbaiman) | No (cap Sanbaiman) |
| Pao (`責任払い`) | Yes | Yes | Yes |
| Nagashi Mangan / Kokushi Chankan | Yes | No | No |
| Tobi / Agari-yame | Not implemented | No / No | No / No |

### 3.3 Fair Parlor Bot AI ([js/ai.js](js/ai.js))
Uses strictly public table state + the acting bot's own hand (zero peeking). Character identities follow shuffled seats via `BOT_CHARACTERS`:
- **Takahashi // Mercer St. League (`sky`):** Calls fast Kuitan & Yakuhai to control tempo; folds via Suji & Kabe when outpaced.
- **Mutou // 雀鬼流 Janki-ryū (`rose`):** Turn-1 Dora taboo, rejects cheap open calls, builds straight closed shapes, snaps 1.2s (`JANKI_SNAP_DELAY_MS`) Soku-Riichi.
- **Jounouchi // Doyers St. Club (`emerald`):** Hoards safe honors early, applies dynamic Shimocha (`(seat + 1) % 4`) Shibori, sets Damaten traps, and commits to Betaori against threats.
- **`computeBotStance(seat)`:** Live stance badges and club-prefixed descriptions across all modes (including `OYA_PRESS`).

### 3.4 Jansei Coach & UI Controls ([js/shanten.js](js/shanten.js), [js/ui.js](js/ui.js))
- **Live `受け入れ` Analysis (`analyzeUkeire`):** Subtracts visible table copies across rivers, melds, and Dora indicators; sorts by `afterShanten` → live `outs` → `doraValue` → `scoreHandWaitQuality()` (Yaku-aware wait shape scoring for Chanta / Tanyao / Honitsu) → `discardTiePriority()` (Double Wind / Yakuhai Wind / Dragon < Simple < Terminal < Guest Wind) → Dora-adjacent tie-breaker.
- **Note on Tie-Breaker Behavior:** Because `outs` runs before `discardTiePriority()`, a guest wind with more unseen live copies can occasionally rank ahead of keeping a Yakuhai dragon with fewer live copies remaining.
- **Defense Pills (`getTileDefenseInfo`):** Flags `現物 Safe`, `カベ Kabe`, `スジ Suji`, and `⚠️ 危険 Dora/Middle vs 立直` against active Riichi opponents.
- **Independent Toggles:**
  - **`Jansei HUD: ON/OFF` (`state.showSensei`):** Shows/hides the `#sensei-ukeire-section` (`受け入れ Outs` header + discard list) and the `after cutting tile:` badge.
  - **`Shapes` (`state.showHandShapes`):** Independent of `Jansei HUD`; previews 5-block hand shapes (and hides the optimal-cut badge when `Jansei HUD` is OFF).
- **Header Controls:** Gold `配牌 - New Game`, `Table: Classic Felt / AMOS REX III`, `Bg: Vaporwave / Dark Void`, `Clacks: ON/OFF`, `Jansei HUD: ON/OFF`, `Ron: Atamahane / Multiple Ron`, `Red 5s: ON/OFF`, and `Articles`.
- **2D HUD Sync:** Every point display includes `点`; compact column and expanded compass HUDs mirror seat names, colors, dealer `親`, honba/riichi stick graphics, and `残` count across shuffled seats.

---

## 4. WebGL2 3D Rendering & Audio Pipeline

Performed in [js/renderer.js](js/renderer.js) with **6 shader programs**, **16× anisotropic filtering**, and **2×–2.5× DPR supersampling**:
1. **`bgProg`:** Classic dark void or animated retro GameCube/vaporwave twilight bokeh backdrop.
2. **`matProg`:** Procedural grain emerald felt with spotlight falloff & console AO. In **AMOS REX III (`uTableStyle == 1`)** mode:
   - Wall-elevator hatch seams strictly under each 17-stack wall (`abs(ap.y/x - 17.88) ± 1.24`).
   - Center-console outline square extending **2 tile lengths** (`2 × TILE_H = 5.20`) outward from the console pedestal (`R = 5.70` → `10.90`).
   - **45° corner diagonal lines** connecting each console corner (`5.70`) to the outline square corner (`10.90`), combined via `max(...)` so all seams share identical `0.05` width and `0.16` darkening.
3. **`centerProg`:** Raised `11.4 × 11.4` 3D console pedestal mapped with a live `1024×1024` 2D canvas (`updateCenterConsoleTexture`) displaying rotated winds, `点` scores, tenbou stick graphics (honba/riichi), round kanji, and `残`.
4. **`rexRimProg`:** Sculpted contoured ABS plastic AMOS REX III frame rim with corner bolsters.
5. **`tileProg`:** Hardware-instanced 3D tiles (`MAX_INSTANCES = 360`) in a single `gl.drawElementsInstanced` call with Fresnel highlight support.
6. **`diceProg`:** 3D rolling dice geometry with rest-basis orientation per rolled value.

- **Camera Handling:** Cancel-and-retarget transitions in `setOpticalPreset()`, continuous blend (`Math.min(1, Math.abs(state.yawDeg || 0) / 28)`) fixing Pro → 36° shake, flatter/closer Pro View (`pDist = baseDist * 0.58`, `28°` pitch), and hiding Seat 3's unrevealed hand while `yawDeg < -5` (prevents Pro → Ortho peek).
- **Audio (`js/audio.js`):** Drops WebAudio triggers while `document.hidden` or `ctx.state !== 'running'` so tab refocus never plays a burst of queued sounds.

---

## 5. Missing Features & Roadmap

### 5.1 Match End, Scoring Format & Rankings
- [ ] **Hanchan (`半荘`) / Tonpuusen (`東風戦`) match completion:** Currently rounds continue indefinitely without ending after East 4 / South 4.
- [ ] **Tobi / Hakoshita (`飛び` / bust-out):** Scores can currently go negative with no floor or bust-out end condition.
- [ ] **Agari-yame (`上がり止め`) & Tenpai-yame (`聴牌止め`):** Dealer ending the match in 1st place on All Last.
- [ ] **West-round extension (`入西`):** Sudden-death continuation if no player reaches 30,000点 by end of South 4.
- [ ] **Final Match Summary Modal:** Final placement, **Uma (`ウマ`)** & **Oka (`オカ`)** calculation, and match restart.

### 5.2 Ruleset Presets & Extra Rule Toggles
- [ ] **Kiriage Mangan (`切り上げ満貫`):** Option to round 4翻30符 / 3翻60符 up to Mangan (`8,000` / `12,000`).
- [ ] **Kazoe Yakuman cap toggle:** Cap 13+翻 hands at Sanbaiman (M-League / Saikouisen style).
- [ ] **Abortive Draw / Nagashi Mangan / Kokushi Chankan toggles** + one-click **Ruleset Presets** (`Parlor / Tenhou`, `M-League`, `Saikouisen`).
- [ ] **Optional discard-tie tweak:** Keep a live Yakuhai dragon (≥ 2 live copies left) over a valueless guest wind even when the guest wind has +1 extra live out.

### 5.3 Online-Client UX & Polish
- [ ] **Hand-bar quick toggles:** `自動和了` (Auto-Win), `鳴きなし` (No Call), `ツモ切り` (Auto-Tsumogiri), and `自動理牌` (Auto-Sort).
- [ ] **Matching-tile hover highlight:** Hovering a tile highlights identical visible copies across rivers and melds.
- [ ] **Call & win cut-ins:** Visual flash/banner callouts for `立直`, `ポン`, `チー`, `カン`, `ロン`, `ツモ`.
- [ ] **Keyboard shortcuts:** Quick discard, pass, call, and Riichi bindings.

### 5.4 Training, AI & Analytics
- [ ] **AI Chatbot + Yaku Path Radar:** Conversational coach explaining hands and projecting high-value targets from Haipai (Iipeikou, Honitsu, Sanshoku Doujun, Chiitoitsu, etc.).
- [ ] **WWYD ("What Would You Discard?") puzzle mode** with optimal-cut grading.
- [ ] **Hand replay / game log export** and persistent `localStorage` win/deal-in/Riichi statistics.
