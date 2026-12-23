# KAZE // RIICHI CLUB 3D — Full Technical Specification & Architecture

This specification documents the complete architecture, gameplay flow, dice/wall-break mathematics, state repositories, and 3D WebGL2 rendering pipeline of **KAZE // RIICHI CLUB 3D** ([`index.html`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html)).

---

## 1. Dice Roll Mechanics: Dealer Selection & Physical Wall Break

There are **two distinct dice rolls** in the engine, modeling authentic Japanese Riichi parlor rules:

### 1.1 Preliminary Dealer Selection Roll (`親決め` / [`selectInitialDealer`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2948-L2964))
Executed once at the start of a new game (when `state.dealerSeat === undefined`) or when [`resetGameWithDealerRoll()`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2966-L2972) is triggered.

- **Dice Roll:** Rolls two 6-sided dice (`d1`, `d2` $\in [1,6]$, sum `dice` $\in [2,12]$).
- **Seat Mapping (Counter-Clockwise around the table):**
  - `Seat 0`: **YOU** (Bottom / South side of screen)
  - `Seat 1`: **Sora** (Right / East side of screen — *Shimocha*)
  - `Seat 2`: **Mako** (Top / North side of screen — *Toimen*)
  - `Seat 3`: **Kenji** (Left / West side of screen — *Kamicha*)
- **Formula:**
  $$\text{dealerSeat} = (\text{dice} - 1) \bmod 4$$
  - Dice sum **5, 9** $\rightarrow$ `Seat 0` (YOU)
  - Dice sum **2, 6, 10** $\rightarrow$ `Seat 1` (Sora)
  - Dice sum **3, 7, 11** $\rightarrow$ `Seat 2` (Mako)
  - Dice sum **4, 8, 12** $\rightarrow$ `Seat 3` (Kenji)
- **Subsequent Rounds ([`claimWin`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L3560-L3574)):**
  - **Renchan (`連荘`):** If `winnerSeat === state.dealerSeat`, the dealer retains `dealerSeat` and `state.honbaCount` increments by 1.
  - **Oya-nagare (`親流れ`):** If a non-dealer wins, `state.dealerSeat = (state.dealerSeat + 1) % 4`, `state.subRound` advances (`東一局` $\rightarrow$ `東二局`), and `state.honbaCount` resets to `0`.

---

### 1.2 Wall Break Point & King's Wall Calculation (`開門` / [`initializePhysicalWallSystem`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2708-L2799))
Executed at the start of **every hand** inside [`startNewHand()`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2974-L3054).

#### Step A: The 68-Stack Clockwise Loop ([`clockwiseLoop`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1865-L1871))
The 136 tiles are arranged into **68 stacks of 2 tiles** (`topTile`, `bottomTile`), with **17 stacks per side** (`sIdx` $0 \dots 67$):
- **South Wall (`wallIdx = 0`):** `sIdx` $0 \dots 16$ (runs West $\rightarrow$ East)
- **East Wall (`wallIdx = 1`):** `sIdx` $17 \dots 33$ (runs North $\rightarrow$ South)
- **North Wall (`wallIdx = 2`):** `sIdx` $34 \dots 50$ (runs West $\rightarrow$ East)
- **West Wall (`wallIdx = 3`):** `sIdx` $51 \dots 67$ (runs North $\rightarrow$ South)

Because dealing and drawing in Riichi Mahjong proceed **clockwise** around the wall while counting each wall from **right to left** from that player's perspective, [`clockwiseLoop`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1882-L1888) indexes all 68 stacks in a continuous clockwise ring:
1. **South Wall (`wallIdx = 0`):** `sIdx` $16 \rightarrow 0$ (Loop indices `0..16`, `wallLoopStarts[0] = 0`)
2. **West Wall (`wallIdx = 3`):** `sIdx` $67 \rightarrow 51$ (Loop indices `17..33`, `wallLoopStarts[3] = 17`)
3. **North Wall (`wallIdx = 2`):** `sIdx` $34 \rightarrow 50$ (Loop indices `34..50`, `wallLoopStarts[2] = 34`)
4. **East Wall (`wallIdx = 1`):** `sIdx` $17 \rightarrow 33$ (Loop indices `51..67`, `wallLoopStarts[1] = 51`)

#### Step B: Determining Which Wall Breaks (`brokenWall`)
The dealer rolls two 6-sided dice (`dice = d1 + d2`) at [lines 2727-2730](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2727-L2730). Counting **counter-clockwise** starting from `dealerSeat` (where 1 = Dealer's own wall):
$$\text{brokenWall} = (\text{dealerSeat} + \text{dice} - 1) \bmod 4$$

#### Step C: Counting Stacks from the Right (`breakIdxInLoop`)
On `brokenWall`, count `dice` stacks from that player's right edge (which is the clockwise direction along `clockwiseLoop`):
$$\text{breakIdxInLoop} = (\text{wallLoopStarts}[\text{brokenWall}] + \text{dice}) \bmod 68$$
$$\text{breakStack} = \text{clockwiseLoop}[\text{breakIdxInLoop}]$$

#### Step D: Partitioning the Live Wall vs. King's Wall (`王牌` / Dead Wall)
```mermaid
flowchart LR
    subgraph KingsWall["King's Wall / 王牌 (7 Stacks = 14 Tiles, Counter-Clockwise of Break)"]
        D4["Stack -7..-4\nHidden Kan-Dora\n& Ura-Dora"] --> D3["Stack -3\nFlipped Face-Up\nDora Indicator"]
        D3 --> R1["Stack -2..-1\nRinshan Kaihou\n(4 Replacement Tiles)"]
    end
    subgraph LiveWall["Live Wall / 壁牌 (61 Stacks = 122 Tiles, Clockwise from Break)"]
        B0["Stack 0 (breakIdxInLoop)\nFirst Deal / Draw Stack"] --> B1["Stack +1..+60\nSequential Draw Queue"]
    end
    R1 -. "2.5 Tile-Width Visual Gap\n(Break Point / 開門)" .- B0
```

- **King's Wall (7 stacks = 14 tiles):** The 7 stacks immediately **preceding** `breakIdxInLoop` in `clockwiseLoop` (`(breakIdxInLoop - k + 68) % 68` for $k = 1 \dots 7$):
  - $k = 1, 2$ (`state.rinshanStackIndices`): **Rinshan** replacement tiles drawn on Kan ([`popRinshanTile`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2816-L2842)).
  - $k = 3$ (`state.doraStackIndices[0]`): Top tile is flipped face-up (`st.isDoraIndicator = true`) as the initial **Dora Indicator** (`state.doraIndicator`).
  - $k = 4 \dots 7$ (`state.doraStackIndices[1..4]`): Face-down Kan-Dora indicators revealed sequentially whenever [`revealNewKanDora()`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2844-L2863) is called.
- **Live Wall Draw Queue (61 stacks = 122 tiles):** Starts at `breakIdxInLoop` and advances clockwise for 61 stacks, pushing `{ stackIdx, slot: 'top' }` then `{ stackIdx, slot: 'bottom' }` into [`drawQueue`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2784-L2790).
- **3D Visual Separation ([`lines 2136-2148`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2136-L2148)):** In [`updateInstancedSceneBuffers()`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1895-L2255), on `breakInfo.brokenWall`, the first `diceRoll` stacks from that player's right shift right (`-0.9 * TILE_W * wallBreakProgress`) and the remaining `17 - diceRoll` stacks shift left (`+0.9 * TILE_W * wallBreakProgress`), creating a crisp `1.8`-tile break gap at the exact dice count.

### 1.3 Real-Life 5-Stage AMOS Automatic Table Deal Ceremony ([`startAnimatedNewGame`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L3400-L3590))
Triggered by the **`🆕 New Game (配牌)`** button (`resetScores = true`) or **`Next Round (Next 局)`** (`resetScores = false`):
1. **Stage 1 — Complete Walls Rise (`wallRiseProgress: 0 → 1`):** All 4 unbroken 17-stack walls (136 tiles) smoothly elevate up from the table felt (`wallYOffset: -3.2 → 0`).
2. **Stage 2 — 2d6 Dice Roll (`サイコロ`):** Displays the live dice roll (`⚀..⚅ d1 + d2 = dice`) in `#ceremony-toast`, naming the Dealer (`親`) and target wall/stack.
3. **Stage 3 — Wall Break (`開門`) & Dora Flip:** `state.wallBreakProgress` tweens `0 → 1` to part the wall at stack `diceRoll`, and the Dora indicator on the 3rd stack of the King's Wall flips face-up (`state.doraRevealed = true`).
4. **Stage 4 — Authentic `4 - 4 - 4 - 1 - 1` Haipai Deal (`配牌`):** Starting from `dealerSeat` and rotating counter-clockwise, each player draws **3 rounds of 4 tiles (2 stacks)** from the live wall, then **1 tile each** (13th tile), followed by the **Dealer's 14th opening draw** (`第一ツモ`).
5. **Stage 5 — Riipai (`理牌`):** All 4 hands sort numerically and turn play begins.

---

## 2. Core Data Repositories & State Objects

### 2.1 Static Tile Repository ([`TILE_META`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L849-L888))
An array of 34 canonical tile definitions (`t34` $\in [0, 33]$):
| `t34` Range | Suit (`suit`) | Codes (`code`) | Kanji (`kanji`) | UV Atlas Row ([`getPhotoAtlasCoords`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L890-L911)) |
| :--- | :--- | :--- | :--- | :--- |
| `0 .. 8` | `'m'` (Manzu / Characters) | `1m .. 9m` | `一萬 .. 九萬` | Row `2`, Cols `0..8` |
| `9 .. 17` | `'p'` (Pinzu / Circles) | `1p .. 9p` | `一筒 .. 九筒` | Row `0`, Cols `0..8` |
| `18 .. 26` | `'s'` (Souzu / Bamboo) | `1s .. 9s` | `一索 .. 九索` | Row `1`, Cols `0..8` |
| `27 .. 30` | `'z'` (Winds / Kazehai) | `1z .. 4z` | `東, 南, 西, 北` | Row `3`, Cols `0..3` |
| `31 .. 33` | `'z'` (Dragons / Sangenpai) | `5z .. 7z` | `白, 發, 中` | Row `3`, Cols `4..6` |
| Red Fives (`isAka: true`) | `'m'`, `'p'`, `'s'` | `0m`, `0p`, `0s` | Red `伍萬, 五筒, 五索` | Row `4`, Cols `6, 4, 5` |

Each physical tile instance created by [`buildWall()`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2690-L2705) has the schema:
```ts
interface TileInstance {
  uid: number;       // 1..136 unique physical tile ID
  t34: number;       // 0..33 canonical tile index
  isAka: boolean;    // True for the 4 Red-Five Aka-Dora tiles (1x 5m, 2x 5p, 1x 5s)
  id: number;        // Matches t34
  code: string;      // e.g. '1m', '5p', '7z'
  suit: 'm'|'p'|'s'|'z';
  num: number;       // 1..9 (or 1..7 for honors)
  kanji: string;     // Display kanji
  term: boolean;     // True if terminal (1 or 9) or honor ('z')
  sideways?: boolean;// Set true when discarded as a Riichi declaration tile
}
```

### 2.2 Global Gameplay & Camera State ([`state`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1038-L1074))
`state` is the single source of truth for both the 3D renderer and 2D DOM HUDs:
- **Camera & Visuals:** `fovDeg` (`24` or `36`), `pitchDeg` (`43`), `yawDeg` (`0` or `-28` in Pro View), `currentPreset` (`'24' | '36' | 'pro' | 'ortho'`), `isOrtho`, `showSensei`, `feltColor`, `spineColor`.
- **Round Progression:** `dealerSeat` (`0..3`), `roundWind` (`'東' | '南'`), `subRound` (`1..4`), `honbaCount`, `riichiSticks`.
- **Wall, Ceremony & Dora State:** `wallRemainingCount`, `doraIndicator`, `kanDoraIndicators`, `kanCount` (`0..4`), `rinshanTilesDrawn` (`0..4`), `rinshanStackIndices`, `doraStackIndices`, `isRinshanDraw`, `wallRiseProgress` (`0..1`), `wallBreakProgress` (`0..1`), `doraRevealed` (`boolean`), `handRevealProgress` (`[0..1, 0..1, 0..1, 0..1]`), `handStartScores` (`number[4]`).
- **Per-Seat Arrays (Indexed `0..3` for YOU, Sora, Mako, Kenji):**
  - `scores`: `[25000, 25000, 25000, 25000]`
  - `hands`: `[TileInstance[], TileInstance[], TileInstance[], TileInstance[]]`
  - `melds`: `Meld[][]` where each `Meld` is `{ type: 'chii'|'pon'|'ankan'|'daiminkan'|'kakan', tiles: TileInstance[], fromSeat?: number }`
  - `discards`: `TileInstance[][]` (the 4 discard rivers / `河`)
  - `riichiDeclared`: `[boolean, boolean, boolean, boolean]`
  - `ippatsuEligible`: `[boolean, boolean, boolean, boolean]`
  - `doubleRiichi`: `[boolean, boolean, boolean, boolean]`
- **Turn & Interaction Control:** `currentTurn` (`0..3`), `riichiPending` (`boolean`), `pendingAction` (`{ tile, fromSeat } | null`), `hoveredHandIdx`, `hoverLiftProgress` (`Float[14]`), `discardAnim`, `roundOver`.

---

## 3. Application & Turn Lifecycle Flow

```mermaid
flowchart TD
    Boot["bootApp()"] --> InitGL["initWebGL2()\nCompile 3 Shaders & Build VAOs"]
    InitGL --> StartHand["startNewHand(preset)"]
    StartHand --> RollDealer{"state.dealerSeat\nundefined?"}
    RollDealer -- Yes --> SelectDealer["selectInitialDealer()\n2d6 Kari-oya Roll"]
    RollDealer -- No --> InitWall["initializePhysicalWallSystem()\n2d6 Break Roll, King's Wall & drawQueue"]
    SelectDealer --> InitWall
    InitWall --> Deal["Deal 13 Tiles × 4 Players\n+ 14th Tile to dealerSeat"]
    Deal --> TurnCheck{"dealerSeat === 0\n(Player)?"}
    TurnCheck -- Yes --> PlayerActions["checkPlayerTurnActions()\nCheck Tsumo / Ankan / Kakan / Riichi"]
    TurnCheck -- No --> BotTurn["runBotTurn()\nDraw -> Check Win -> AI Ukeire/Betaori Cut"]
    PlayerActions --> PlayerClick["onPlayerDiscard(idx)\nParabolic Tween -> River"]
    PlayerClick --> BotTurn
    BotTurn --> Interrupt{"checkPlayerInterruptOnDiscard()\nCan Player Ron / Pon / Kan?"}
    Interrupt -- Yes --> ShowCallBar["Show #action-call-bar\n(Ron / Pon / Kan / Pass)"]
    Interrupt -- No --> NextSeat["advanceAfterBotDiscard(seat)\ncurrentTurn = (seat + 1) % 4"]
    ShowCallBar -- Pass --> NextSeat
    ShowCallBar -- Pon / Kan --> MeldExec["executePlayerPon() / Daiminkan()\ncurrentTurn = 0"] --> PlayerActions
    ShowCallBar -- Ron --> Win["claimWin(winnerSeat, isTsumo, loserSeat)"]
    NextSeat -- "next === 0" --> PlayerDraw["popFromLiveWall()\n(Auto-Tsumogiri if Riichi)"] --> PlayerActions
    NextSeat -- "next !== 0" --> BotTurn
    Win --> ResultModal["evaluateWinningHand()\nShow #round-result-modal & Rotate/Retain Dealer"]
```

---

## 4. Algorithmic Engines

### 4.1 Shanten & Ukeire Combinatorial Solver ([`calcShanten`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1760-L1817) & [`analyzeUkeire`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1836-L1878))
- **`calcShanten(counts, openMelds)`:**
  Runs a recursive depth-first branch-and-bound search over the 34-element frequency histogram `counts` to extract all combinations of completed melds (`koutsu` triplets + `shuntsu` sequences), proto-melds (`taatsu`), and pairs:
  $$S_{\text{standard}} = 8 - 2 \times (\text{openMelds} + \text{melds}) - \min(\max(0, 4 - \text{openMelds} - \text{melds}), \text{taatsu}) - (\text{pair} ? 1 : 0)$$
  When `openMelds === 0`, it also evaluates **Chiitoitsu (7 Pairs)** shanten ($6 - \text{pairs} + \max(0, 7 - \text{kinds})$) and **Kokushi Musou (13 Orphans)** shanten ($13 - \text{terminalHonorKinds} - \text{hasTerminalHonorPair}$) and returns the minimum (`-1` = Winning Agari, `0` = Tenpai, `1` = Iishanten, etc.).
- **`analyzeUkeire(handTiles, openMelds)` & Genbutsu Defense (`getTileGenbutsuInfo`):**
  Iterates over each unique discard candidate, decrements its count, computes `afterShanten` (`breaksShape` if `afterShanten > curShanten`), and tests all 34 possible draw tiles `d` to count how many remaining copies in the deck reduce shanten further (`outs`, `outsList`, and `waitTiles`). Also powers the **Riichi Wait Preview Popup (`#riichi-wait-popup`)** on hover and live **Genbutsu (`現物`)** safe-tile badges against opponents' discard rivers.

### 4.2 Opponent Bot AI & Call Priority Engine ([`resolvePostDiscard`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L3848-L3885) & [`runBotTurn`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L3887-L4061))
- **Post-Discard Call Hierarchy (`resolvePostDiscard`):** Enforces authentic Japanese Riichi call priority after every player or bot discard:
  $$\textbf{1. Ron (ロン)} \quad > \quad \textbf{2. Pon / Daiminkan (ポン / 大明槓)} \quad > \quad \textbf{3. Chii (チー, Kamicha only)}$$
- **Player Chii (`getChiiOptions` & `executePlayerChii`):** When `Seat 3 (Kenji — Kamicha)` discards a numbered suit tile (`m`, `p`, `s`), enumerates all valid 2-tile sequences in the player's hand (`[n-2, n-1]`, `[n-1, n+1]`, `[n+1, n+2]`) and renders dedicated `📢 チー CHII` buttons in `#action-call-bar`.
- **AI Open-Yaku Gatekeeper (`botHasOpenYakuPotential`) & Furiten Check (`isSeatFuriten`):** AI bots only call `Pon`, `Chii`, or `Daiminkan` if the call reduces Shanten (or completes a `Yakuhai` triplet) while preserving a valid open Yaku (`Yakuhai`, `Tanyao`, `Honitsu`/`Chinitsu`, or `Toitoi`). Both player and AI Ron checks verify non-Furiten status and $\ge 1$ valid Yaku (`canSeatWin`).
- **AI Self-Turn `Ankan` / `Kakan` & `Chankan` (Robbing a Kan):** Bots evaluate closed `Ankan` (`4` matching tiles in hand without breaking shape) and `Kakan` (upgrading an open `Pon` with the 4th tile), triggering immediate `Chankan` (`槍槓`) Ron checks across all opponents before flipping a new Kan-Dora and drawing from the Rinshan dead wall.
- **Bot Personalities:**
  - **Seat 1 — Sora // Soho Tactician:** Speed Ukeire optimizer; calls `Pon` and `Chii` whenever they advance Shanten with a valid open Yaku.
  - **Seat 2 — Mako // Bushwick Aggressor:** Aggressive Riichi & Kan pusher; calls `Pon`, `Chii`, `Daiminkan`, `Ankan`, and `Kakan` to maximize Dora and attack speed.
  - **Seat 3 — Kenji // Chinatown Sensei:** Betaori defensive master; only calls `Pon`/`Chii` for `Yakuhai` or immediate Tenpai when no opponent has declared Riichi, and folds with **Genbutsu** (`oppDiscards.has(t.t34)`) against any active Riichi.

### 4.3 Complete Yaku & Fu Evaluator ([`evaluateWinningHand`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2380-L2798) & [`decomposeStandardSets`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2341-L2378))
1. **Recursive Hand Decomposition (`decomposeStandardSets`):** Decomposes concealed tiles + open/closed melds into all valid standard 4-meld + 1-pair interpretations (`shuntsu` sequences, `koutsu` triplets, `kantsu` quads, and `pair`) and selects the highest-scoring interpretation.
2. **Yakuman Checks (13+ Han / 32,000–48,000+ pts):**
   - `Tenhou` (天和 — Blessing of Heaven, Dealer first-turn Tsumo)
   - `Chiihou` (地和 — Blessing of Earth, Non-dealer first-draw Tsumo with no prior calls)
   - `Kokushi Musou` (国士無双 — Thirteen Orphans)
   - `Suuankou` (四暗刻 — Four Concealed Triplets; Ron on triplet tile downgraded to `Toitoi + Sanankou`)
   - `Daisangen` (大三元 — Big Three Dragons)
   - `Shousuushii` (小四喜 — Little Four Winds) & `Daisuushii` (大四喜 — Big Four Winds, Double Yakuman 26 Han)
   - `Tsuuiisou` (字一色 — All Honors)
   - `Chinroutou` (清老頭 — All Terminals)
   - `Ryuuiisou` (緑一色 — All Green)
   - `Chuuren Poutou` (九蓮宝燈 — Nine Gates)
   - `Suukantsu` (四槓子 — Four Quads)
3. **Situational & Extra Han:**
   - `Riichi` (立直, 1 Han) & `Double Riichi` (ダブル立直, 2 Han on uninterrupted Turn 1 declaration)
   - `Ippatsu` (一発, +1 Han — win within 1 un-interrupted turn cycle after Riichi; cleared on any Pon/Kan/Chii)
   - `Menzen Tsumo` (門前清自摸和, 1 Han)
   - `Rinshan Kaihou` (嶺上開花, +1 Han — Tsumo on dead-wall replacement draw after Kan)
   - `Chankan` (槍槓, +1 Han — Robbing a Kan)
   - `Haitei Raoyue` (海底摸月, +1 Han — Tsumo on final live wall tile) & `Houtei Raoyui` (河底撈魚, +1 Han — Ron on final discard)
4. **Pattern & Shape Yaku:**
   - **1 Han:** `Pinfu` (平和 — 4 sequences, valueless pair, Ryanmen two-sided wait, closed), `Tanyao` (断么九 — All Simples `2..8`), `Iipeikou` (一盃口 — Identical Sequence, closed), `Yakuhai` (役牌 — `白`, `發`, `中`, Round Wind, Seat Wind; Double Wind = 2 Han).
   - **2 Han:** `Chiitoitsu` (七対子 — Seven Unique Pairs, fixed 25 Fu), `Sanshoku Doujun` (三色同順 — Mixed Triple Sequence, 2 Han closed / 1 Han open), `Ittsuu` (一気通貫 — Pure Straight `123+456+789`, 2 Han closed / 1 Han open), `Chanta` (混全帯么九 — Half Outside Hand, 2 Han closed / 1 Han open), `Toitoi` (対々和 — All Triplets), `Sanankou` (三暗刻 — Three Concealed Triplets), `Sanshoku Doukou` (三色同刻 — Triple Triplets), `Sankantsu` (三槓子 — Three Quads), `Honroutou` (混老頭 — All Terminals & Honors), `Shousangen` (小三元 — Little Three Dragons).
   - **3 Han:** `Ryanpeikou` (二盃口 — Twice Pure Double Sequence, closed), `Junchan` (純全帯么九 — Fully Outside Hand, 3 Han closed / 2 Han open), `Honitsu` (混一色 — Half Flush, 3 Han closed / 2 Han open).
   - **6 Han:** `Chinitsu` (清一色 — Full Flush, 6 Han closed / 5 Han open).
5. **Dora Suite (Bonus Han, requires $\ge 1$ Yaku):**
   - `Dora` (ドラ) & `Kan-Dora` (カンドラ — across all flipped indicators in `state.kanDoraIndicators`)
   - `Aka-Dora` (赤ドラ — Red Fives `0m`, `0p`, `0s`)
   - `Ura-Dora` (裏ドラ — underneath every active Dora/Kan-Dora indicator stack when winning with Riichi)
6. **Fu (`符`) Breakdown & Rounding:** Calculates base `20 Fu` + `Menzen Ron (+10)` / `Tsumo (+2, except Pinfu)` + `Meld Fu (+2/+4/+8/+16/+32 for open/closed triplets & quads of simples vs. terminals/honors)` + `Value Pair (+2 for dragons, round wind, seat wind)` + `Wait Fu (+2 for Kanchan, Penchan, Tanki)` and rounds up to the nearest 10 (`Math.ceil(rawFu / 10) * 10`, with open Pinfu-shape minimum `30 Fu` and Chiitoitsu fixed `25 Fu`).

### 4.4 Round End Settlement, Ryuukyoku (`流局`), & 3D Hand Reveal (`倒牌`)
- **3D Hand Fall-Forward Reveal (`animateHandsFallForward` & `state.handRevealProgress`):**
  - On **Tsumo / Ron (`claimWin`)**: The winning player's 3D hand rotates $90^\circ$ forward onto the felt (`handRevealProgress[winnerSeat]: 0 → 1`) so its tile faces point skyward (`+Y`) for all players to inspect before `#round-result-modal` opens.
  - On **Ryuukyoku Exhaustive Draw (`triggerRyuukyoku`)**: When `drawQueue` reaches `0`, all **Tenpai (`聴牌`)** players' 3D hands fall forward face-up onto the felt while **Noten (`不聴`)** hands remain standing upright and concealed.
- **Noten Bappu (`ノーテン罰符`) & All-Player Score Deltas (`renderStandingsHTML`):**
  - Settles the official `3,000`-point Noten Bappu pool between Noten and Tenpai players (`+3,000 / -1,000`, `+1,500 / -1,500`, or `+1,000 / -3,000`), applies dealer Renchan (if Dealer is Tenpai or won) vs. Oya-Nagare (if Dealer is Noten or lost) and Honba (`+300` Ron / `+100` each Tsumo), and displays all 4 players' totals and net round deltas (`+8,000`, `-3,000`, `±0`, etc.) in `#result-scores-standings`.

---

## 5. WebGL2 3D Rendering & Instancing Pipeline

All 3D rendering is performed in [`renderWebGLScene()`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L2251-L2289) using **three GPU shader programs** and **zero external runtime dependencies**:

1. **Pass 1 — Table Felt Mat (`matProg`, [`lines 1466-1492`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1466-L1492)):**
   Procedural hash-grain emerald felt shader with radial spotlight falloff and contact ambient occlusion under the central console.
2. **Pass 2 — Central AMOS Console Pedestal (`centerProg`, [`lines 1495-1532`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1495-L1532)):**
   Renders the raised $11.4 \times 11.4$ unit 3D center console mapped with a live `1024×1024` 2D canvas texture ([`updateCenterConsoleTexture`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1082-L1209)) displaying rotated seat winds, scores, Riichi sticks, round kanji, remaining wall count, and honba.
3. **Pass 3 — Hardware-Instanced 3D PBR Tiles (`tileProg`, [`lines 1535-1633`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1535-L1633)):**
   Draws up to `MAX_INSTANCES = 360` tiles in a **single `gl.drawElementsInstanced` call**. Each tile instance supplies:
   - `aMatCol0..3` (locations `3..6`): $4 \times 4$ world transform matrix built from orthonormal basis vectors ([`composeMatrixFromBasis`](file:///Users/lukes/Documents/kaze-riichi-laptop/kaze-riichi/index.html#L1281-L1288)).
   - `aUvOffset` (location `7`): UV offset into the embedded photographic tile atlas (`window.TILE_ATLAS_DATA_URI`).
   - `aHighlight` (location `8`): Fresnel emerald highlight factor for optimal Sensei discards, viable Riichi cuts, and face-up Dora indicators.
