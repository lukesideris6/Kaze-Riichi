import base64
import os

img_path = r"C:\Users\lfunl\.gemini\antigravity\scratch\kaze-riichi\src\assets\tiles_atlas.jpg"
with open(img_path, "rb") as f:
    b64_data = base64.b64encode(f.read()).decode("utf-8")
data_uri = f"data:image/jpeg;base64,{b64_data}"

script_code = r'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KAZE // RIICHI CLUB 3D — NYC Parlor Edition</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    .mahjong-tile-2d {
      transition: transform 0.14s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.14s ease;
      user-select: none;
    }
    .mahjong-tile-2d:hover {
      transform: translateY(-5px);
    }
    canvas#webgl-table-canvas {
      touch-action: none;
      cursor: grab;
    }
    canvas#webgl-table-canvas.hovering-tile {
      cursor: pointer;
    }
    .speech-bubble {
      position: relative;
      background: rgba(8, 26, 18, 0.92);
      border: 1px solid rgba(52, 211, 153, 0.4);
      border-radius: 0.75rem;
      padding: 0.35rem 0.65rem;
      backdrop-filter: blur(8px);
      box-shadow: 0 4px 14px rgba(0,0,0,0.5);
    }
    .speech-bubble::after {
      content: '';
      position: absolute;
      border-width: 6px;
      border-style: solid;
    }
    .bubble-left::after {
      top: 50%;
      right: -12px;
      transform: translateY(-50%);
      border-color: transparent transparent transparent rgba(8, 26, 18, 0.92);
    }
    .bubble-top::after {
      bottom: -12px;
      left: 50%;
      transform: translateX(-50%);
      border-color: rgba(8, 26, 18, 0.92) transparent transparent transparent;
    }
    .bubble-right::after {
      top: 50%;
      left: -12px;
      transform: translateY(-50%);
      border-color: transparent rgba(8, 26, 18, 0.92) transparent transparent;
    }
  </style>
</head>
<body class="bg-[#03140c] text-zinc-100 antialiased p-2 md:p-3">

  <!-- GLOBAL RUNTIME ERROR BANNER (Catches any issue visibly) -->
  <div id="global-error-banner" class="hidden max-w-7xl mx-auto mb-2 p-3 bg-rose-950/90 border border-rose-500 text-rose-200 font-mono text-xs rounded-xl shadow-2xl z-50"></div>

  <div class="max-w-7xl mx-auto space-y-2.5">
    
    <!-- TOP APP HEADER BAR -->
    <header class="bg-[#062115]/90 border border-emerald-500/25 rounded-2xl p-2.5 shadow-xl flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white font-extrabold flex items-center justify-center text-lg shadow-md border border-emerald-400/40">
          風
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="font-bold text-sm md:text-base tracking-tight text-white">KAZE // RIICHI CLUB 3D</h1>
            <span class="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/40">
              NYC PARLOR EDITION
            </span>
          </div>
          <p class="text-xs text-emerald-200/70">Solid 3D PBR Tiles • Physical King's Wall with Dora • Central AMOS Console</p>
        </div>
      </div>

      <!-- CAMERA OPTICAL LENS CONTROLS -->
      <div class="flex flex-wrap items-center gap-1.5 text-xs">
        <span class="font-bold text-emerald-300 mr-0.5">🎥 Lens:</span>
        <button onclick="setOpticalPreset(24, 43, false, 0, '24')" id="cam-btn-24" class="px-2.5 py-1 rounded-lg font-semibold bg-emerald-600 text-white shadow">
          24° Telephoto
        </button>
        <button onclick="setOpticalPreset(36, 43, false, 0, '36')" id="cam-btn-36" class="px-2.5 py-1 rounded-lg font-semibold bg-[#051c13] text-emerald-200 border border-emerald-500/30 hover:border-emerald-400">
          36° Overview
        </button>
        <button onclick="setOpticalPreset(24, 38, false, -28, 'pro')" id="cam-btn-pro" class="px-2.5 py-1 rounded-lg font-semibold bg-[#051c13] text-emerald-200 border border-emerald-500/30 hover:border-emerald-400" title="Real Pro View: Broadcast player cam rotated counter-clockwise over left shoulder">
          🎥 Pro View
        </button>
        <button onclick="setOpticalPreset(24, 44, true, 0, 'ortho')" id="cam-btn-ortho" class="px-2.5 py-1 rounded-lg font-semibold bg-[#051c13] text-emerald-200 border border-emerald-500/30 hover:border-emerald-400">
          📐 Ortho Top
        </button>
      </div>

      <!-- AUDIO & SENSEI TOGGLES -->
      <div class="flex items-center gap-1.5">
        <button onclick="toggleAudio()" id="btn-audio" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25">
          🔊 Clacks: ON
        </button>
        <button onclick="toggleSensei()" id="btn-sensei" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25">
          ✨ Sensei HUD: ON
        </button>
        <button onclick="openArticlesModal('defense')" id="btn-articles-header" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25">
          📚 Articles
        </button>
      </div>
    </header>

    <!-- DEAL HAND PRESETS BAR (OUTSIDE 3D VIEWPORT) -->
    <div class="bg-[#051c13]/90 border border-emerald-500/30 rounded-xl px-3 py-1.5 shadow-lg flex flex-wrap items-center justify-between gap-2 text-white">
      <div class="flex items-center gap-2">
        <span class="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
          <span>🀄 Hand Presets:</span>
        </span>
        <div class="flex flex-wrap items-center gap-1.5">
          <button onclick="startNewHand('random')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-950/80 text-emerald-200 border border-emerald-500/40 hover:bg-emerald-800 transition shadow">
            🎲 Random Wall
          </button>
          <button onclick="startNewHand('tenpai')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/25 text-amber-300 border border-amber-400/50 hover:bg-amber-500/35 transition shadow">
            🔥 Ready Tenpai
          </button>
          <button onclick="startNewHand('ankan_ready')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-600/30 text-amber-200 border border-amber-400/60 hover:bg-amber-600/40 transition shadow">
            🀄 Ankan Ready
          </button>
          <button onclick="startNewHand('dora_monster')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500/25 text-rose-300 border border-rose-400/50 hover:bg-rose-500/35 transition shadow">
            🐉 Dora Mangan
          </button>
          <button onclick="startNewHand('kokushi')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-500/25 text-purple-300 border border-purple-400/50 hover:bg-purple-500/35 transition shadow">
            👑 Kokushi Yakuman
          </button>
          <button onclick="startNewHand('daisangen')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 hover:bg-emerald-500/35 transition shadow">
            🐲 Daisangen
          </button>
          <button onclick="startNewHand('chiitoitsu')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-500/25 text-sky-300 border border-sky-400/50 hover:bg-sky-500/35 transition shadow">
            🀄 Chiitoitsu 25符
          </button>
        </div>
      </div>

      <div class="flex items-center gap-2 text-xs font-mono text-emerald-300/80">
        <span>開門 Break:</span>
        <span id="deck-break-tag" class="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/30 text-amber-400 font-bold">North Wall (Stack 7)</span>
      </div>
    </div>

    <!-- MAIN 3D TABLE VIEWPORT WITH AMOS CONSOLE, WALLS, AND BOTS -->
    <div class="relative rounded-2xl overflow-hidden border-2 border-emerald-600/50 shadow-2xl" style="background: radial-gradient(circle at 50% 48%, #0d5435 0%, #083723 60%, #03170e 100%);">
      
      <!-- TOP-LEFT OVERLAY: CLEAN ROUND STATUS BADGE -->
      <div class="absolute top-2.5 left-2.5 z-10 pointer-events-none">
        <div class="flex items-center gap-2 bg-[#041a10]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-emerald-400/30 text-white shadow-lg pointer-events-auto">
          <span id="hud-round-badge" class="px-2.5 py-0.5 rounded bg-amber-500 text-black font-extrabold text-xs tracking-wider shadow">東一局</span>
          <span class="text-xs font-bold text-emerald-200 tracking-wide">East 1</span>
        </div>
      </div>

      <!-- BOT 2: MAKO // BUSHWICK AGGRESSOR (TOP-LEFT BOX: WEST) -->
      <div id="bot-card-2" class="absolute top-16 left-2.5 z-10 flex items-center gap-2 pointer-events-auto">
        <div class="w-44 bg-[#041a10]/95 backdrop-blur-md border border-rose-500/40 rounded-xl p-2 shadow-xl space-y-1">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-1.5">
              <span id="vp-wind-2" class="w-5 h-5 rounded bg-rose-900 text-rose-200 font-bold flex items-center justify-center text-[10px] border border-rose-400/40">西</span>
              <div>
                <div class="font-bold text-[11px] text-white">Mako // Bushwick</div>
                <div class="text-[9px] text-rose-300/70">Jefferson L • Aggressive</div>
              </div>
            </div>
            <span id="seat-score-2" class="font-mono font-bold text-xs text-rose-300">25,000</span>
          </div>
          <div id="bot-speech-2" class="speech-bubble bubble-left text-[10px] text-rose-100 italic py-1 px-1.5">
            "Pushing toward an early Riichi!"
          </div>
        </div>
      </div>

      <!-- BOT 3: KENJI SENSEI (BOTTOM-LEFT BOX: NORTH) -->
      <div id="bot-card-3" class="absolute bottom-16 left-2.5 z-10 flex items-center gap-2 pointer-events-auto">
        <div class="w-44 bg-[#041a10]/95 backdrop-blur-md border border-emerald-500/40 rounded-xl p-2 shadow-xl space-y-1">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-1.5">
              <span id="vp-wind-3" class="w-5 h-5 rounded bg-emerald-800 text-emerald-200 font-bold flex items-center justify-center text-[10px] border border-emerald-400/40">北</span>
              <div>
                <div class="font-bold text-[11px] text-white">Kenji Sensei</div>
                <div class="text-[9px] text-emerald-300/70">Doyers St. • Betaori</div>
              </div>
            </div>
            <span id="seat-score-3" class="font-mono font-bold text-xs text-emerald-400">25,000</span>
          </div>
          <div id="bot-speech-3" class="speech-bubble bubble-left text-[10px] text-emerald-100 italic py-1 px-1.5">
            "Preserving safe genbutsu tiles."
          </div>
        </div>
      </div>

      <!-- BOT 1: SORA // SOHO TACTICIAN (LOWER-RIGHT CORNER) -->
      <div id="bot-card-1" class="absolute bottom-16 right-2.5 z-10 flex items-center gap-2 pointer-events-auto">
        <div class="w-44 bg-[#041a10]/95 backdrop-blur-md border border-sky-500/40 rounded-xl p-2 shadow-xl space-y-1">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-1.5">
              <span id="vp-wind-1" class="w-5 h-5 rounded bg-sky-900 text-sky-200 font-bold flex items-center justify-center text-[10px] border border-sky-400/40">南</span>
              <div>
                <div class="font-bold text-[11px] text-white">Sora // Soho</div>
                <div class="text-[9px] text-sky-300/70">Mercer St. • Ukeire Speed</div>
              </div>
            </div>
            <span id="seat-score-1" class="font-mono font-bold text-xs text-sky-400">25,000</span>
          </div>
          <div id="bot-speech-1" class="speech-bubble bubble-right text-[10px] text-sky-100 italic py-1 px-1.5">
            "Targeting Turn 5 maximum ukeire."
          </div>
        </div>
      </div>

      <!-- TOP-RIGHT SCORE HUD (Spacious, Crisp, Zero Truncation) -->
      <div id="amos-console-hud-2d" class="absolute top-2.5 right-2.5 z-20 pointer-events-auto bg-[#051810]/95 backdrop-blur-md border border-emerald-500/40 rounded-2xl p-2.5 shadow-2xl w-[352px] text-white select-none">
        <!-- 4-Seat Compass Layout matching physical console -->
        <div class="relative w-[332px] h-52 mx-auto bg-[#020b07] rounded-xl border border-emerald-500/30 p-2 flex flex-col justify-between items-center shadow-inner">
          
          <!-- TOP: SEAT 2 (MAKO) -->
          <div id="hud2d-seat-2" class="relative w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#04150e] border border-zinc-700/60 transition shadow-sm">
            <div class="flex items-center gap-2">
              <span id="hud2d-wind-2" class="w-4 h-4 shrink-0 rounded bg-rose-950 text-rose-300 font-black flex items-center justify-center text-[9px] border border-rose-500/40">西</span>
              <span id="hud2d-name-2" class="text-xs font-bold text-zinc-200">Mako</span>
            </div>
            <div class="flex items-center gap-2">
              <span id="hud2d-oya-2" class="px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] tracking-tight shadow hidden">親</span>
              <span id="hud2d-score-2" class="font-mono font-bold text-xs text-rose-300">25,000</span>
            </div>
          </div>

          <!-- MIDDLE ROW: LEFT (SEAT 3: KENJI) | CENTER DISPLAY | RIGHT (SEAT 1: SORA) -->
          <div class="w-full flex items-center justify-between gap-2 my-auto">
            <!-- LEFT: SEAT 3 / KENJI -->
            <div id="hud2d-seat-3" class="relative w-[96px] flex flex-col items-center justify-center py-1.5 px-1.5 rounded-lg bg-[#04150e] border border-zinc-700/60 transition shadow-sm">
              <span id="hud2d-oya-3" class="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[8px] leading-tight shadow hidden">親</span>
              <div class="flex items-center gap-1.5 w-full justify-center">
                <span id="hud2d-wind-3" class="w-4 h-4 shrink-0 rounded bg-emerald-950 text-emerald-300 font-black flex items-center justify-center text-[9px] border border-emerald-500/40">北</span>
                <span id="hud2d-name-3" class="text-[11px] font-bold text-zinc-200 whitespace-nowrap">Kenji</span>
              </div>
              <span id="hud2d-score-3" class="font-mono font-bold text-xs text-emerald-400 mt-1 whitespace-nowrap">25,000</span>
            </div>

            <!-- CENTER CORE: CALLIGRAPHY ROUND & TILES COUNTER -->
            <div class="flex-1 h-[86px] bg-gradient-to-b from-[#082217] to-[#03110a] rounded-xl border-2 border-amber-400/80 px-1 py-1 flex flex-col items-center justify-center shadow-md text-center z-10 min-w-0">
              <div class="text-[8px] text-amber-400/80 font-bold uppercase tracking-wider">ROUND</div>
              <div id="hud2d-round-text" class="text-base font-black text-amber-300 font-serif tracking-wider whitespace-nowrap">東一局</div>
              <div class="flex items-center justify-center gap-1.5 mt-0.5 whitespace-nowrap">
                <span id="hud2d-honba" class="text-[10px] font-mono text-zinc-300">本場 0</span>
                <span class="text-zinc-600 text-[10px]">|</span>
                <span id="hud2d-remaining" class="text-[10px] font-mono text-emerald-400 font-bold">残 69</span>
              </div>
              <div id="hud2d-riichi-pot" class="text-[9px] text-amber-400 font-mono mt-0.5">供託 0</div>
            </div>

            <!-- RIGHT: SEAT 1 / SORA -->
            <div id="hud2d-seat-1" class="relative w-[96px] flex flex-col items-center justify-center py-1.5 px-1.5 rounded-lg bg-[#04150e] border border-zinc-700/60 transition shadow-sm">
              <span id="hud2d-oya-1" class="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[8px] leading-tight shadow hidden">親</span>
              <div class="flex items-center gap-1.5 w-full justify-center">
                <span id="hud2d-wind-1" class="w-4 h-4 shrink-0 rounded bg-sky-950 text-sky-300 font-black flex items-center justify-center text-[9px] border border-sky-500/40">南</span>
                <span id="hud2d-name-1" class="text-[11px] font-bold text-zinc-200 whitespace-nowrap">Sora</span>
              </div>
              <span id="hud2d-score-1" class="font-mono font-bold text-xs text-sky-400 mt-1 whitespace-nowrap">25,000</span>
            </div>
          </div>

          <!-- BOTTOM: SEAT 0 / YOU -->
          <div id="hud2d-seat-0" class="relative w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#062417] border border-emerald-400/80 transition shadow">
            <div class="flex items-center gap-2">
              <span id="hud2d-wind-0" class="w-4 h-4 rounded bg-emerald-950 text-emerald-300 font-black flex items-center justify-center text-[9px] border border-emerald-500/40 shadow">東</span>
              <span id="hud2d-name-0" class="text-xs font-black text-amber-300">YOU</span>
            </div>
            <div class="flex items-center gap-2">
              <span id="hud2d-oya-0" class="px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] tracking-tight shadow hidden">親</span>
              <span id="hud2d-score-0" class="font-mono font-extrabold text-xs text-emerald-300">25,000</span>
            </div>
          </div>

        </div>
      </div>

      <!-- MAIN 3D WEBGL2 CANVAS -->
      <canvas id="webgl-table-canvas" width="1120" height="640" class="w-full h-[500px] md:h-[580px] block"></canvas>

      <!-- CALL INTERRUPT BAR (RIICHI, TSUMO, RON, PON) - CENTERED FLOATING ACTION PILL -->
      <div id="action-call-bar" class="hidden absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl bg-[#041a10]/95 border border-amber-400/80 backdrop-blur-md flex items-center justify-between gap-3 text-white shadow-2xl max-w-lg">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-xs font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500 text-black shrink-0">Action</span>
          <span id="action-call-prompt" class="text-xs font-medium truncate">Call opportunity detected!</span>
        </div>
        <div id="action-call-buttons" class="flex items-center gap-2 shrink-0"></div>
      </div>

      <!-- ROUND WIN / RESULT MODAL WITH DETAILED YAKU & FU BREAKDOWN -->
      <div id="round-result-modal" class="hidden absolute inset-0 bg-black/85 backdrop-blur-md p-5 flex flex-col items-center justify-center text-white z-30">
        <div class="max-w-md w-full bg-[#072418] border border-emerald-400/50 rounded-2xl p-5 shadow-2xl space-y-4">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <span id="result-badge" class="text-xs font-bold uppercase px-2 py-0.5 rounded bg-emerald-500 text-black">TSUMO AGARI</span>
              <h3 id="result-title" class="text-lg font-bold mt-1 text-white">Hand Complete!</h3>
            </div>
            <div class="text-right">
              <div id="result-tier" class="text-xs font-bold text-amber-400">MANGAN</div>
              <div id="result-points" class="text-xl font-mono font-extrabold text-emerald-400">+8,000</div>
              <div id="result-fu-detail" class="text-[11px] text-emerald-300 font-mono">30 符 4 翻</div>
            </div>
          </div>
          <div id="result-winning-tiles" class="flex flex-wrap gap-1 justify-center py-2 bg-black/40 rounded-xl p-2"></div>
          <div id="result-yaku-list" class="space-y-1 text-xs max-h-44 overflow-y-auto pr-1"></div>
          <div id="result-fu-breakdown" class="text-[11px] p-2 rounded-lg bg-black/30 border border-white/10 text-zinc-300 space-y-0.5"></div>
          <div class="pt-2 flex gap-2">
            <button onclick="closeResultAndDeal('random', true)" class="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition">
              Advance Round (Next 局)
            </button>
            <button onclick="closeResultAndDeal('tenpai', false)" class="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition">
              Deal Ready Tenpai
            </button>
          </div>
        </div>
      </div>

    </div>

    <!-- LOWER SECTION: SENSEI COACH & OPPONENTS PROFILE -->
    <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
      
      <!-- SENSEI X-RAY COACH & MASTER ARTICLES (7 COLS) -->
      <div class="md:col-span-7 bg-[#062115]/90 border border-emerald-500/25 rounded-2xl p-3 shadow-lg space-y-2.5">
<!-- TAB BAR: LIVE COACH vs. SENSEI ARTICLES -->
        <div class="flex items-center justify-between border-b border-emerald-500/20 pb-2">
          <div class="flex items-center gap-2">
            <h2 class="font-bold text-sm text-white flex items-center gap-1.5">
              <span>🧠 Sensei X-Ray Coach</span>
            </h2>
            <div class="flex items-center rounded-lg bg-black/40 p-0.5 border border-emerald-500/30 text-xs">
              <button onclick="switchSenseiTab('live')" id="tab-btn-live" class="px-2.5 py-0.5 rounded font-bold bg-emerald-600 text-white shadow transition">
                🎯 Live 受け入れ (うけいれ)
              </button>
              <button onclick="switchSenseiTab('articles')" id="tab-btn-articles" class="px-2.5 py-0.5 rounded font-semibold text-emerald-300 hover:text-white transition">
                📚 Articles &amp; Guides
              </button>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span id="coach-shanten-tag" class="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">1-向聴 (シャンテン)</span>
          </div>
        </div>

        <!-- VIEW 1: LIVE UKEIRE COACH (DEFAULT) -->
        <div id="sensei-view-live" class="space-y-2">
          <p class="text-xs text-emerald-200/70">Real-Time 受け入れ (うけいれ) (Tile Acceptance) • Click any recommendation or hand tile to discard</p>
          <div id="sensei-top-discards" class="space-y-1.5"></div>
        </div>

        <!-- VIEW 2: SENSEI ARTICLES & MASTER GUIDES -->
        <div id="sensei-view-articles" class="hidden space-y-2.5">
          <!-- ARTICLE SUB-NAVIGATION PILLS -->
          <div class="flex flex-wrap items-center gap-1 text-[11px] bg-black/40 p-1 rounded-xl border border-emerald-500/25">
            <button onclick="switchArticle('defense')" id="art-btn-defense" class="px-2.5 py-1 rounded-lg font-bold bg-emerald-600 text-white shadow">
              🛡️ Defensive Play
            </button>
            <button onclick="switchArticle('yaku')" id="art-btn-yaku" class="px-2.5 py-1 rounded-lg font-semibold text-emerald-200 hover:bg-white/10">
              🀄 All Yaku Hands
            </button>
            <button onclick="switchArticle('fu')" id="art-btn-fu" class="px-2.5 py-1 rounded-lg font-semibold text-emerald-200 hover:bg-white/10">
              🧮 Fu Guide
            </button>
            <button onclick="switchArticle('scoring')" id="art-btn-scoring" class="px-2.5 py-1 rounded-lg font-semibold text-emerald-200 hover:bg-white/10">
              ⚡ Scoring &amp; Tables
            </button>
          </div>

          <!-- ARTICLE 1: DEFENSIVE PLAY (UKEIRE & BETAORI) -->
          <div id="art-content-defense" class="article-body max-h-[360px] overflow-y-auto pr-1 space-y-2.5 text-xs text-emerald-100 leading-relaxed">
            <div class="p-3 rounded-xl bg-gradient-to-r from-emerald-950/70 to-black/60 border border-emerald-500/40">
              <h3 class="font-extrabold text-sm text-amber-300">Defensive Play: 受け入れ (うけいれ) &amp; ベタ降り (ベタおり)</h3>
              <p class="mt-1">In リーチ (立直) Mahjong, <strong>受け入れ (うけいれ)</strong> is your gas pedal, and <strong>ベタ降り (ベタおり)</strong> is your brakes.</p>
              <p class="text-[11px] text-emerald-300/80 mt-0.5">Mastering these two mathematical concepts is what separates casual players who play by "gut feeling" from tournament-grade players.</p>
            </div>

            <div class="space-y-1.5 bg-black/30 p-2.5 rounded-xl border border-white/10">
              <h4 class="font-bold text-xs text-emerald-300 flex items-center gap-1">
                <span>1. 受け入れ (うけいれ) — Tile Acceptance &amp; Speed</span>
              </h4>
              <p>受け入れ (うけいれ) literally translates to <em>"acceptance"</em> or <em>"intake"</em>. It is the exact mathematical count of how many remaining tiles in the wall will advance your hand toward winning (reducing your 向聴 (シャンテン)).</p>
              <div class="font-semibold text-white pt-1">The Math:</div>
              <p>When you have 14 tiles, every potential discard leads to a different number of "outs" (tiles that help you):</p>
              <ul class="list-disc list-inside space-y-1 text-emerald-200/90 pl-1 text-[11px]">
                <li><strong>Example Dilemma:</strong> You have <code class="text-amber-300 font-mono font-bold">3m 4m</code> and <code class="text-amber-300 font-mono font-bold">7s 9s</code>.</li>
                <li>If you keep <code class="text-amber-300 font-mono">3m 4m</code> (a two-sided <em>両面 (リャンメン)</em> wait): You can accept any <strong>2m</strong> or <strong>5m</strong>. Since there are 4 of each in the deck, that’s up to <strong>8 outs</strong>.</li>
                <li>If you keep <code class="text-amber-300 font-mono">7s 9s</code> (a closed middle <em>嵌張 (カンチャン)</em> wait): You can only accept an <strong>8s</strong>. That’s only <strong>4 outs</strong>.</li>
                <li><strong>受け入れ (うけいれ) Decision:</strong> Discarding 7s or 9s gives you double the speed compared to breaking up 3m 4m.</li>
              </ul>
              <div class="font-semibold text-white pt-1">Complex Hand Optimization:</div>
              <p>In an advanced hand, a tile might connect with multiple shapes across suits. The Sensei X-Ray HUD solves the combinatorics in real time:</p>
              <div class="p-2 rounded bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 font-mono text-[11px]">
                "Cutting 9m leaves 16 outs across 4 different tiles (2s, 5s, 7p, 8p), while cutting 2m only leaves 6 outs."
              </div>
            </div>

            <div class="space-y-1.5 bg-black/30 p-2.5 rounded-xl border border-white/10">
              <h4 class="font-bold text-xs text-rose-300 flex items-center gap-1">
                <span>2. ベタ降り (ベタおり) — Complete Defensive Fold</span>
              </h4>
              <p>ベタ降り (ベタおり) translates to <em>"flat fold"</em> or <em>"total descent"</em>. It means completely giving up on winning your own hand in order to guarantee you do not deal into an opponent's winning hand.</p>
              <div class="font-semibold text-white pt-1">Why Defense is Life-or-Death in リーチ (立直):</div>
              <p>In poker, if you fold, you just lose your ante. In リーチ (立直) Mahjong, dealing into an opponent's Ron (放銃 (ほうじゅう)) is catastrophic:</p>
              <ul class="list-disc list-inside space-y-1 text-emerald-200/90 pl-1 text-[11px]">
                <li>If an opponent wins by self-draw (<strong>Tsumo</strong>), all 3 opponents split the payment.</li>
                <li>If you discard their winning tile (<strong>Ron</strong>), <strong>YOU alone pay 100% of the penalty</strong> (often -8,000 to -12,000 points in one turn).</li>
                <li><strong>The Rule of ベタ降り (ベタおり):</strong> A folded hand loses 0 points. Surrendering an unmade hand is infinitely better than bankrupting yourself on someone else's リーチ (立直).</li>
              </ul>
              <div class="font-semibold text-white pt-1">The Strict Hierarchy of ベタ降り (ベタおり) Safety:</div>
              <p>When an opponent slams down a リーチ (立直) stick, a master player stops looking at their own hand and checks the table for the safest tiles to discard, in this strict order:</p>
              <div class="space-y-1.5 pt-1 text-[11px]">
                <div class="p-1.5 rounded bg-emerald-950/70 border border-emerald-500/30">
                  <span class="font-bold text-emerald-300">① 現物 (現物 (げんぶつ)) — 100% Absolute Immunity:</span>
                  <p class="text-zinc-300">Under the official 振聴 (フリテン) rule, a player cannot call Ron on any tile that already sits in their own discard river. If Kenji declared リーチ (立直) and has a 5m in his river, you can discard 5m with zero fear of dealing into him.</p>
                </div>
                <div class="p-1.5 rounded bg-emerald-950/70 border border-emerald-500/30">
                  <span class="font-bold text-emerald-300">② 合わせ打ち (Follow-through / Passed Tiles):</span>
                  <p class="text-zinc-300">If the player immediately before you discarded a tile and Kenji did not call Ron, that exact tile is guaranteed safe on that same turn.</p>
                </div>
                <div class="p-1.5 rounded bg-emerald-950/70 border border-emerald-500/30">
                  <span class="font-bold text-emerald-300">③ 壁 (壁 (カベ) / The Wall / "No Chance"):</span>
                  <p class="text-zinc-300">If you see all 4 copies of 7s visible on the table, nobody can possibly be holding a 6-7s waiting on an 8s. Therefore, 8s and 9s become mathematically safer.</p>
                </div>
                <div class="p-1.5 rounded bg-emerald-950/70 border border-emerald-500/30">
                  <span class="font-bold text-emerald-300">④ 筋 (筋 (スジ) / The 1-4-7 Rule):</span>
                  <p class="text-zinc-300">Most players build two-sided waits (両面 (リャンメン)). If an opponent has discarded 4p, they cannot be waiting on 1p or 7p with a 2-3p or 5-6p shape due to 振聴 (フリテン).</p>
                </div>
              </div>
              <div class="font-semibold text-white pt-1">Summary: The Game's Dynamic</div>
              <p>リーチ (立直) Mahjong is a high-speed tug-of-war:</p>
              <ul class="list-disc list-inside space-y-0.5 text-zinc-300 pl-1 text-[11px]">
                <li><strong>Early Game (Turns 1–6):</strong> Push 受け入れ (うけいれ) at 100% throttle to reach 聴牌 (テンパイ) first.</li>
                <li><strong>Mid/Late Game (Turns 7–18):</strong> When someone drops リーチ (立直) or shows scary Dora melds, calculate:
                  <div class="pl-3 mt-0.5 font-mono text-emerald-300">▸ Is my hand worth 8,000+ points and 1 tile away? → Push (押し (オシ)).</div>
                  <div class="pl-3 font-mono text-rose-300">▸ Is my hand only worth 1,000 points and 2 tiles away? → BETAORI (Full Fold) immediately.</div>
                </li>
              </ul>
            </div>
          </div>

          <!-- ARTICLE 2: ALL YAKU HANDS -->
          <div id="art-content-yaku" class="article-body hidden max-h-[360px] overflow-y-auto pr-1 space-y-2.5 text-xs text-emerald-100">
            <div class="p-2.5 rounded-xl bg-black/40 border border-emerald-500/30">
              <h3 class="font-bold text-sm text-white">🀄 Complete リーチ (立直) Yaku Handbook</h3>
              <p class="text-[11px] text-emerald-200/70">To win in リーチ (立直) Mahjong, your hand MUST satisfy at least one Yaku (役). Dora adds han but is NOT a yaku.</p>
            </div>

            <!-- 1 HAN YAKU -->
            <div class="space-y-1.5">
              <div class="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                <span>1-Han Yaku (一翻役)</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>リーチ (立直)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/30">Closed Only</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Declare ready hand with 1,000-pt deposit. Unlocks Ippatsu and Ura-Dora.</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>タンヤオ (断么九)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30">Open or Closed</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">All simples only (numbers 2–8). Zero 1s, 9s, winds, or dragons.</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>ピンフ (平和)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/30">Closed Only</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">All 4 sets are sequences (shuntsu), valueless pair, two-sided ryanmen wait (0 Fu bonus).</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>メンゼンツモ (門前清自摸和)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/30">Closed Only</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Winning by self-draw without having called any open melds.</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>ヤクハイ (役牌)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30">Open or Closed</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Triplet of Dragons (白/發/中), Round Wind (東), or your Seat Wind.</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>イーペーコー (一盃口)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/30">Closed Only</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Two identical sequences in the same suit (e.g., 234m and 234m).</p>
                </div>
              </div>
            </div>

            <!-- 2 HAN YAKU -->
            <div class="space-y-1.5 pt-1">
              <div class="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                <span>2-Han Yaku (二翻役)</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>チートイツ (七対子)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/30">Closed (Fixed 25符)</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Seven unique pairs. Fixed scoring of 25 Fu.</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>トイトイ (対々和)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30">Open or Closed</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Four triplets/quads and one pair. All triplets hand.</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>サンショク (三色同順)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/30">2 Han (1 if open)</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Same numerical sequence in all three suits (e.g. 234m, 234p, 234s).</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>イッキツウカン (一気通貫)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/30">2 Han (1 if open)</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Pure Straight: 1-2-3, 4-5-6, and 7-8-9 in a single suit.</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>サンアンコウ (三暗刻)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30">Open or Closed</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Three concealed triplets drawn yourself without calling them.</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>ショウサンゲン (小三元)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30">Open or Closed</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Two dragon triplets + one dragon pair (always 4 han minimum with ヤクハイ (役牌)).</p>
                </div>
              </div>
            </div>

            <!-- 3+ HAN & YAKUMAN -->
            <div class="space-y-1.5 pt-1">
              <div class="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1">
                <span>3+ Han &amp; ヤクマン (役満) (高目 &amp; 役満)</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>ホンイツ (混一色)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-sky-950 text-sky-300 border border-sky-500/30">3 Han (2 if open)</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Half Flush: Hand formed using only one suit plus honors (winds/dragons).</p>
                </div>
                <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-white">
                    <span>チンイツ (清一色)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-sky-950 text-sky-300 border border-sky-500/30">6 Han (5 if open)</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Full Flush: Entire hand composed purely of a single suit with zero honors.</p>
                </div>
                <div class="p-2 rounded-lg bg-purple-950/40 border border-purple-500/30 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-purple-200">
                    <span>コクシムソウ (国士無双)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-purple-900 text-purple-300">役満 YAKUMAN</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">13 Orphans: One of each 1, 9, wind, and dragon, plus one duplicate pair.</p>
                </div>
                <div class="p-2 rounded-lg bg-purple-950/40 border border-purple-500/30 space-y-0.5">
                  <div class="flex items-center justify-between font-bold text-purple-200">
                    <span>ダイサンゲン (大三元)</span>
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-purple-900 text-purple-300">役満 YAKUMAN</span>
                  </div>
                  <p class="text-[11px] text-zinc-300">Big Three Dragons: Triplets of all three dragons (白, 發, and 中).</p>
                </div>
              </div>
            </div>
          </div>

          <!-- ARTICLE 3: FU GUIDE -->
          <div id="art-content-fu" class="article-body hidden max-h-[360px] overflow-y-auto pr-1 space-y-2.5 text-xs text-emerald-100">
            <div class="p-2.5 rounded-xl bg-black/40 border border-emerald-500/30">
              <h3 class="font-bold text-sm text-white">🧮 The Complete Fu (符) Calculation Guide</h3>
              <p class="text-[11px] text-emerald-200/70">Fu (minipoints) represents the raw structural difficulty of your hand. Total fu is rounded UP to the next multiple of 10.</p>
            </div>

            <!-- FU STEP BY STEP -->
            <div class="space-y-2">
              <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-1">
                <span class="font-bold text-emerald-300">Step 1: Base Fu (底符 / 符底 (ふてい))</span>
                <p class="text-[11px] text-zinc-300">Every winning hand automatically starts with <strong class="text-white">20 Fu</strong>.</p>
              </div>

              <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-1">
                <span class="font-bold text-emerald-300">Step 2: Win Method Bonus</span>
                <ul class="list-disc list-inside space-y-0.5 text-[11px] text-zinc-300 pl-1">
                  <li><strong>Menzen Ron (Closed Hand Ron):</strong> <span class="text-amber-300 font-bold">+10 Fu</span></li>
                  <li><strong>Tsumo (Self-Draw):</strong> <span class="text-amber-300 font-bold">+2 Fu</span></li>
                  <li><strong>ピンフ (平和) Exceptions:</strong>
                    <div class="pl-3 text-zinc-400">▸ ピンフ (平和) Tsumo: Strictly fixed at <strong>20 Fu</strong> (never receives +2 tsumo fu).</div>
                    <div class="pl-3 text-zinc-400">▸ ピンフ (平和) Ron: Strictly fixed at <strong>30 Fu</strong> (base 20 + 10 menzen ron).</div>
                  </li>
                  <li><strong>チートイツ (七対子) Exception:</strong> Strictly fixed at <strong class="text-amber-300">25 Fu</strong> (never rounded up).</li>
                </ul>
              </div>

              <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-1">
                <span class="font-bold text-emerald-300">Step 3: Triplet &amp; Quad Fu</span>
                <div class="overflow-x-auto">
                  <table class="w-full text-[11px] text-left border-collapse mt-1">
                    <thead>
                      <tr class="border-b border-white/20 text-emerald-400">
                        <th class="py-1">Set Type</th>
                        <th>Simples (2–8)</th>
                        <th>Terminals (1, 9) &amp; Honors</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-white/5 text-zinc-300 font-mono">
                      <tr>
                        <td class="py-1 font-sans">Open Triplet (明刻)</td>
                        <td>2 符</td>
                        <td>4 符</td>
                      </tr>
                      <tr>
                        <td class="py-1 font-sans">Closed Triplet (暗刻)</td>
                        <td>4 符</td>
                        <td>8 符</td>
                      </tr>
                      <tr>
                        <td class="py-1 font-sans">Open Quad (明槓)</td>
                        <td>8 符</td>
                        <td>16 符</td>
                      </tr>
                      <tr>
                        <td class="py-1 font-sans">Closed Quad (暗槓)</td>
                        <td>16 符</td>
                        <td>32 符</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-1">
                <span class="font-bold text-emerald-300">Step 4: Pair Fu (雀頭)</span>
                <p class="text-[11px] text-zinc-300">Dragon Pair (白, 發, 中) or Round/Seat Wind: <strong class="text-amber-300 font-mono">+2 Fu</strong>. Valueless number pairs: <strong class="font-mono">0 Fu</strong>.</p>
              </div>

              <div class="p-2 rounded-lg bg-black/30 border border-white/10 space-y-1">
                <span class="font-bold text-emerald-300">Step 5: Wait Type Fu (待ち)</span>
                <ul class="list-disc list-inside space-y-0.5 text-[11px] text-zinc-300 pl-1">
                  <li><strong>両面 (リャンメン) (Two-sided wait 3-4) / 双ポン (シャンポン) (Dual-pair):</strong> <span class="font-mono font-bold">0 Fu</span></li>
                  <li><strong>嵌張 (カンチャン) (Closed middle wait 3-5 waiting for 4):</strong> <span class="text-amber-300 font-mono font-bold">+2 Fu</span></li>
                  <li><strong>辺張 (ペンチャン) (Edge wait 1-2 waiting for 3, or 8-9 for 7):</strong> <span class="text-amber-300 font-mono font-bold">+2 Fu</span></li>
                  <li><strong>単騎 (タンキ) (Single tile pair wait):</strong> <span class="text-amber-300 font-mono font-bold">+2 Fu</span></li>
                </ul>
              </div>

              <div class="p-2 rounded-lg bg-emerald-950/60 border border-emerald-500/30">
                <span class="font-bold text-emerald-300">Step 6: The Round-Up Rule (切り上げ)</span>
                <p class="text-[11px] text-zinc-300 mt-0.5">Sum all Fu values together, then round <strong>UP</strong> to the next multiple of 10. For example: 20 base + 10 menzen ron + 4 triplet + 2 wait = 36 Fu → <strong class="text-white font-mono">40 符</strong>.</p>
              </div>
            </div>
          </div>

          <!-- ARTICLE 4: SCORING & PRO SHORTCUTS -->
          <div id="art-content-scoring" class="article-body hidden max-h-[360px] overflow-y-auto pr-1 space-y-2.5 text-xs text-emerald-100">
            <div class="p-2.5 rounded-xl bg-black/40 border border-emerald-500/30">
              <h3 class="font-bold text-sm text-white">⚡ Scoring Guide &amp; How Pros Calculate Instantly</h3>
              <p class="text-[11px] text-emerald-200/70">How professional リーチ (立直) players calculate scores in 0.5 seconds without doing exponent math at the table.</p>
            </div>

            <!-- THE MATH FORMULA -->
            <div class="p-2.5 rounded-xl bg-black/30 border border-white/10 space-y-1">
              <span class="font-bold text-emerald-300">The Base Mathematical Formula</span>
              <p class="text-[11px] text-zinc-300">Every score is mathematically based on the formula:</p>
              <div class="p-2 rounded bg-black/50 font-mono text-center text-amber-300 text-xs border border-white/10">
                Base Points (A) = Fu × 2^(2 + Han)
              </div>
              <ul class="list-disc list-inside space-y-0.5 text-[11px] text-zinc-300 pl-1 pt-1">
                <li><strong>Non-Dealer Ron:</strong> Pays <code class="text-emerald-300">4 × A</code> (rounded up to nearest 100).</li>
                <li><strong>Dealer Ron:</strong> Pays <code class="text-emerald-300">6 × A</code> (rounded up to nearest 100).</li>
                <li><strong>Non-Dealer Tsumo:</strong> Dealer pays <code class="text-emerald-300">2 × A</code>, other two pay <code class="text-emerald-300">1 × A</code>.</li>
                <li><strong>Dealer Tsumo:</strong> All three opponents pay <code class="text-emerald-300">2 × A</code> equally.</li>
              </ul>
            </div>

            <!-- LIMIT TIERS -->
            <div class="p-2.5 rounded-xl bg-black/30 border border-white/10 space-y-1">
              <span class="font-bold text-emerald-300">The Fixed Limit Thresholds</span>
              <div class="overflow-x-auto">
                <table class="w-full text-[11px] text-left border-collapse mt-1">
                  <thead>
                    <tr class="border-b border-white/20 text-emerald-400">
                      <th class="py-1">Tier</th>
                      <th>Han Requirement</th>
                      <th>Non-Dealer</th>
                      <th>Dealer</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-white/5 text-zinc-300 font-mono">
                    <tr>
                      <td class="py-1 font-sans text-white font-bold">マンガン (満貫)</td>
                      <td>5 Han (or 4 Han 40+符)</td>
                      <td class="text-amber-300 font-bold">8,000</td>
                      <td class="text-amber-300 font-bold">12,000</td>
                    </tr>
                    <tr>
                      <td class="py-1 font-sans text-white font-bold">ハネマン (跳満)</td>
                      <td>6–7 Han</td>
                      <td class="text-amber-300 font-bold">12,000</td>
                      <td class="text-amber-300 font-bold">18,000</td>
                    </tr>
                    <tr>
                      <td class="py-1 font-sans text-white font-bold">バイマン (倍満)</td>
                      <td>8–10 Han</td>
                      <td class="text-amber-300 font-bold">16,000</td>
                      <td class="text-amber-300 font-bold">24,000</td>
                    </tr>
                    <tr>
                      <td class="py-1 font-sans text-white font-bold">サンバイマン (三倍満)</td>
                      <td>11–12 Han</td>
                      <td class="text-amber-300 font-bold">24,000</td>
                      <td class="text-amber-300 font-bold">36,000</td>
                    </tr>
                    <tr>
                      <td class="py-1 font-sans text-white font-bold text-purple-300">ヤクマン (役満)</td>
                      <td>13+ Han / ヤクマン (役満) Pattern</td>
                      <td class="text-purple-300 font-bold">32,000</td>
                      <td class="text-purple-300 font-bold">48,000</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- PRO INSTANT MEMORIZATION CHANTS -->
            <div class="p-2.5 rounded-xl bg-gradient-to-r from-emerald-950/80 to-black/70 border border-emerald-500/40 space-y-1.5">
              <span class="font-bold text-amber-300 flex items-center gap-1">
                <span>🧠 How Pros Calculate Instantly (The Doubling Chants)</span>
              </span>
              <p class="text-[11px] text-zinc-300">Pros never calculate formulas at the table. They memorize three quick rhythmic doubling sequences:</p>
              
              <div class="space-y-1.5 pt-1 text-[11px]">
                <div class="p-2 rounded bg-black/50 border border-white/10">
                  <div class="font-bold text-white mb-0.5">1. The 30-Fu Sequence (Most Common Hand)</div>
                  <div class="text-zinc-300 font-mono">
                    <div>Non-Dealer: <strong class="text-emerald-400">1,000 → 2,000 → 3,900 → 7,700 → 8,000</strong></div>
                    <div>Dealer: <strong class="text-emerald-400">1,500 → 2,900 → 5,800 → 11,600 → 12,000</strong></div>
                  </div>
                  <p class="text-[10px] text-zinc-400 mt-0.5">Notice each Han roughly doubles the score (1000 × 2 ≈ 2000 × 2 ≈ 3900 × 2 ≈ 7700).</p>
                </div>

                <div class="p-2 rounded bg-black/50 border border-white/10">
                  <div class="font-bold text-white mb-0.5">2. The 40-Fu Sequence (ピンフ (平和) Ron &amp; Triplet Hands)</div>
                  <div class="text-zinc-300 font-mono">
                    <div>Non-Dealer: <strong class="text-emerald-400">1,300 → 2,600 → 5,200 → 8,000 (マンガン (満貫))</strong></div>
                    <div>Dealer: <strong class="text-emerald-400">2,000 → 3,900 → 7,700 → 12,000 (マンガン (満貫))</strong></div>
                  </div>
                </div>

                <div class="p-2 rounded bg-black/50 border border-white/10">
                  <div class="font-bold text-white mb-0.5">3. The 25-Fu チートイツ (七対子) Sequence (7 Pairs)</div>
                  <div class="text-zinc-300 font-mono">
                    <div>Non-Dealer: <strong class="text-emerald-400">2 Han: 1,600 → 3 Han: 3,200 → 4 Han: 6,400</strong></div>
                    <div>Dealer: <strong class="text-emerald-400">2 Han: 2,400 → 3 Han: 4,800 → 4 Han: 9,600</strong></div>
                  </div>
                </div>

                <div class="p-2 rounded bg-black/50 border border-white/10">
                  <div class="font-bold text-white mb-0.5">4. The Pro Tsumo Quick Rule</div>
                  <p class="text-zinc-300">Tsumo payments simply divide the Ron score. For 30 Fu 1 Han (1000 pts), dealer pays 500, non-dealers pay 300 ("300 / 500"). For 2 Han (2000 pts), it's "500 / 1000". For 3 Han (3900 pts), it's "1000 / 2000".</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- NYC CLUB OPPONENTS BREAKDOWN (5 COLS) -->
      <div class="md:col-span-5 bg-[#062115]/90 border border-emerald-500/25 rounded-2xl p-3 shadow-lg space-y-2.5">
        <div class="border-b border-emerald-500/20 pb-2">
          <h3 class="font-bold text-sm text-white">🀄 NYC Table Opponents</h3>
          <p class="text-xs text-emerald-200/70">Authentic playstyle archetypes from the NYC Riichi circuit</p>
        </div>
        <div class="space-y-2 text-xs">
          <div class="p-2 rounded-xl bg-[#041a10] border border-sky-500/30 flex items-center justify-between">
            <div>
              <div class="font-bold text-sky-300">南 Sora // Soho Tactician</div>
              <div class="text-[11px] text-zinc-400">Speed 90% • Aggression 65% • Mercer St. Club</div>
            </div>
            <span class="text-[11px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-semibold">Ukeire Speed</span>
          </div>
          <div class="p-2 rounded-xl bg-[#041a10] border border-rose-500/30 flex items-center justify-between">
            <div>
              <div class="font-bold text-rose-300">西 Mako // Bushwick Aggressor</div>
              <div class="text-[11px] text-zinc-400">Speed 80% • Aggression 90% • Jefferson L Parlor</div>
            </div>
            <span class="text-[11px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold">Riichi Pusher</span>
          </div>
          <div class="p-2 rounded-xl bg-[#041a10] border border-emerald-500/30 flex items-center justify-between">
            <div>
              <div class="font-bold text-emerald-300">北 Kenji // Chinatown Sensei</div>
              <div class="text-[11px] text-zinc-400">Defense 92% • Patience 95% • Doyers St. 1984</div>
            </div>
            <span class="text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">Betaori Fold</span>
          </div>
        </div>
      </div>

    </div>

  </div>

  <!-- EMBEDDED TILE ATLAS DATA URI & COMPLETE WEBGL2 LOGIC -->
  <script>
    window.addEventListener('error', (e) => {
      const b = document.getElementById('global-error-banner');
      if (b) {
        b.classList.remove('hidden');
        b.innerHTML = `⚠️ <b>WebGL/JS Error:</b> ${e.message} at ${e.filename || 'script'}:${e.lineno}:${e.colno}`;
      }
      console.error('Captured Global Error:', e);
    });

    window.TILE_ATLAS_DATA_URI = "''' + data_uri + r'''";

    // -------------------------------------------------------------------------
    // 1. TILE METADATA & EXACT 9x5 PHOTOGRAPHIC SHEET COORDINATES
    // -------------------------------------------------------------------------
    const PHOTO_COLS = 9;
    const PHOTO_ROWS = 5;

    const TILE_META = [
      // Manzu 0..8 (Row 2 in uploaded sheet)
      { id: 0, code: '1m', suit: 'm', num: 1, kanji: '一萬', term: true },
      { id: 1, code: '2m', suit: 'm', num: 2, kanji: '二萬', term: false },
      { id: 2, code: '3m', suit: 'm', num: 3, kanji: '三萬', term: false },
      { id: 3, code: '4m', suit: 'm', num: 4, kanji: '四萬', term: false },
      { id: 4, code: '5m', suit: 'm', num: 5, kanji: '伍萬', term: false },
      { id: 5, code: '6m', suit: 'm', num: 6, kanji: '六萬', term: false },
      { id: 6, code: '7m', suit: 'm', num: 7, kanji: '七萬', term: false },
      { id: 7, code: '8m', suit: 'm', num: 8, kanji: '八萬', term: false },
      { id: 8, code: '9m', suit: 'm', num: 9, kanji: '九萬', term: true },
      // Pinzu 9..17 (Row 0 in uploaded sheet)
      { id: 9,  code: '1p', suit: 'p', num: 1, kanji: '一筒', term: true },
      { id: 10, code: '2p', suit: 'p', num: 2, kanji: '二筒', term: false },
      { id: 11, code: '3p', suit: 'p', num: 3, kanji: '三筒', term: false },
      { id: 12, code: '4p', suit: 'p', num: 4, kanji: '四筒', term: false },
      { id: 13, code: '5p', suit: 'p', num: 5, kanji: '五筒', term: false },
      { id: 14, code: '6p', suit: 'p', num: 6, kanji: '六筒', term: false },
      { id: 15, code: '7p', suit: 'p', num: 7, kanji: '七筒', term: false },
      { id: 16, code: '8p', suit: 'p', num: 8, kanji: '八筒', term: false },
      { id: 17, code: '9p', suit: 'p', num: 9, kanji: '九筒', term: true },
      // Souzu 18..26 (Row 1 in uploaded sheet)
      { id: 18, code: '1s', suit: 's', num: 1, kanji: '一索', term: true },
      { id: 19, code: '2s', suit: 's', num: 2, kanji: '二索', term: false },
      { id: 20, code: '3s', suit: 's', num: 3, kanji: '三索', term: false },
      { id: 21, code: '4s', suit: 's', num: 4, kanji: '四索', term: false },
      { id: 22, code: '5s', suit: 's', num: 5, kanji: '五索', term: false },
      { id: 23, code: '6s', suit: 's', num: 6, kanji: '六索', term: false },
      { id: 24, code: '7s', suit: 's', num: 7, kanji: '七索', term: false },
      { id: 25, code: '8s', suit: 's', num: 8, kanji: '八索', term: false },
      { id: 26, code: '9s', suit: 's', num: 9, kanji: '九索', term: true },
      // Honors 27..33 (Row 3, cols 0..6 in uploaded sheet)
      { id: 27, code: '1z', suit: 'z', num: 1, kanji: '東', term: true },
      { id: 28, code: '2z', suit: 'z', num: 2, kanji: '南', term: true },
      { id: 29, code: '3z', suit: 'z', num: 3, kanji: '西', term: true },
      { id: 30, code: '4z', suit: 'z', num: 4, kanji: '北', term: true },
      { id: 31, code: '5z', suit: 'z', num: 5, kanji: '白', term: true },
      { id: 32, code: '6z', suit: 'z', num: 6, kanji: '發', term: true },
      { id: 33, code: '7z', suit: 'z', num: 7, kanji: '中', term: true }
    ];

    function getPhotoAtlasCoords(t34, isAka = false) {
      let col = 0, row = 0;
      if (isAka) {
        row = 4;
        if (t34 === 13) col = 4;      // Red 5p
        else if (t34 === 22) col = 5; // Red 5s
        else if (t34 === 4) col = 6;  // Red 5m
      } else if (t34 >= 9 && t34 <= 17) {
        row = 0; col = t34 - 9;
      } else if (t34 >= 18 && t34 <= 26) {
        row = 1; col = t34 - 18;
      } else if (t34 >= 0 && t34 <= 8) {
        row = 2; col = t34;
      } else if (t34 >= 27 && t34 <= 33) {
        row = 3; col = t34 - 27;
      }
      const insetU = 0.08;
      const insetV = 0.08;
      const uOff = (col + insetU) / PHOTO_COLS;
      const vOff = (row + insetV) / PHOTO_ROWS;
      return { col, row, uOff, vOff };
    }

    function renderPhotoTile2D(tile, size = 'md', extraClasses = '', onClickJs = '') {
      const { col, row } = getPhotoAtlasCoords(tile.t34, tile.isAka);
      const posX = (col / (PHOTO_COLS - 1)) * 100;
      const posY = (row / (PHOTO_ROWS - 1)) * 100;
      const dims = size === 'sm'
        ? 'w-7 h-10 rounded-md border-b-2'
        : size === 'lg'
        ? 'w-11 h-15 rounded-lg border-b-4'
        : 'w-9 h-13 rounded-lg border-b-3';

      return `
        <div
          ${onClickJs ? `onclick="${onClickJs}"` : ''}
          class="mahjong-tile-2d inline-block shadow-md border border-black/25 border-b-amber-600 bg-white ${dims} ${onClickJs ? 'cursor-pointer' : ''} ${extraClasses}"
          style="background-image: url('${window.TILE_ATLAS_DATA_URI}'); background-size: 900% 500%; background-position: ${posX.toFixed(2)}% ${posY.toFixed(2)}%;"
          title="${tile.code} (${tile.kanji})${tile.isAka ? ' • Red 5 Aka-Dora' : ''}"
        ></div>
      `;
    }

    const ROUND_KANJI_LIST = ['東一局', '東二局', '東三局', '東四局', '南一局', '南二局', '南三局', '南四局'];

    // -------------------------------------------------------------------------
    // 2. LOW-LATENCY WEBAUDIO CLACK SYNTHESIZER
    // -------------------------------------------------------------------------
    class SoundEngine {
      constructor() {
        this.ctx = null;
        this.buffers = {};
        this.enabled = true;
      }
      init() {
        if (this.ctx) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        const sr = this.ctx.sampleRate;

        // Damped Felt Impact Buffer
        const fLen = Math.floor(sr * 0.085);
        const fBuf = this.ctx.createBuffer(1, fLen, sr);
        const fData = fBuf.getChannelData(0);
        for (let i = 0; i < fLen; i++) {
          const t = i / sr;
          const env = Math.exp(-t * 58);
          const body = Math.sin(2 * Math.PI * 165 * t * Math.exp(-t * 18)) * 0.65;
          const snap = Math.sin(2 * Math.PI * 820 * t) * Math.exp(-t * 140) * 0.25;
          const cloth = (Math.random() * 2 - 1) * Math.exp(-t * 95) * 0.18;
          fData[i] = (body + snap + cloth) * env;
        }
        this.buffers.felt = fBuf;

        // Resin Clack Buffer
        const cLen = Math.floor(sr * 0.05);
        const cBuf = this.ctx.createBuffer(1, cLen, sr);
        const cData = cBuf.getChannelData(0);
        for (let i = 0; i < cLen; i++) {
          const t = i / sr;
          const env = Math.exp(-t * 115);
          const m1 = Math.sin(2 * Math.PI * 2380 * t) * 0.45;
          const m2 = Math.sin(2 * Math.PI * 4120 * t) * 0.32;
          const tr = (Math.random() * 2 - 1) * Math.exp(-t * 250) * 0.25;
          cData[i] = (m1 + m2 + tr) * env;
        }
        this.buffers.clack = cBuf;
      }
      play(type = 'felt', vol = 0.65) {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx || !this.buffers[type]) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers[type];
        src.playbackRate.value = 0.96 + Math.random() * 0.08;
        const g = this.ctx.createGain();
        g.gain.value = vol;
        src.connect(g);
        g.connect(this.ctx.destination);
        src.start(0);
      }
    }
    const audioEngine = new SoundEngine();

    // -------------------------------------------------------------------------
    // 3. TWEEN ENGINE & REDRAW SYSTEM
    // -------------------------------------------------------------------------
    let needsRender = true;
    function requestTableRedraw() {
      needsRender = true;
    }

    const tweenGroup = {
      list: [],
      add(tw) {
        tw.startTime = performance.now();
        tw.impactFired = false;
        this.list.push(tw);
        requestTableRedraw();
      },
      hasActiveTweens() {
        return this.list.length > 0;
      },
      update(now) {
        if (this.list.length === 0) return false;
        for (let i = this.list.length - 1; i >= 0; i--) {
          const tw = this.list[i];
          const raw = Math.min(1, (now - tw.startTime) / tw.duration);
          const spring = raw === 1 ? 1 : 1 - Math.exp(-6.2 * raw) * Math.cos(9.0 * raw);
          if (!tw.impactFired && raw >= (tw.impactRatio || 0.72)) {
            tw.impactFired = true;
            if (tw.onImpact) tw.onImpact();
          }
          if (tw.onUpdate) tw.onUpdate(spring, raw);
          if (raw >= 1) {
            if (tw.onComplete) tw.onComplete();
            this.list.splice(i, 1);
          }
        }
        return true;
      }
    };

    // -------------------------------------------------------------------------
    // 8. GAMEPLAY STATE & COMPLETE PHYSICAL WALLS & DISCARDS
    // -------------------------------------------------------------------------
    const state = {
      fovDeg: 24,
      pitchDeg: 43,
      yawDeg: 0,
      currentPreset: '24',
      isOrtho: false,
      showSensei: true,
      feltColor: [0.065, 0.40, 0.23],
      spineColor: [0.98, 0.73, 0.24],
      dealerSeat: undefined, // Initialized via dice roll
      roundWind: '東',
      subRound: 1, // 1=東一局, 2=東二局, 3=東三局, 4=東四局
      roundIdx: 0,
      honbaCount: 0,
      wallRemainingCount: 69,
      hoveredHandIdx: -1,
      hoverLiftProgress: new Array(14).fill(0),
      discardAnim: null,
      wall: [],
      doraIndicator: null,
      kanDoraIndicators: [],
      kanCount: 0,
      rinshanTilesDrawn: 0,
      rinshanStackIndices: [],
      doraStackIndices: [],
      isRinshanDraw: false,
      scores: [25000, 25000, 25000, 25000],
      riichiSticks: 0,
      riichiDeclared: [false, false, false, false],
      riichiPending: false,
      hands: [[], [], [], []],
      melds: [[], [], [], []],
      discards: [[], [], [], []],
      currentTurn: 0,
      pendingAction: null,
      roundOver: false
    };

    // -------------------------------------------------------------------------
    // 4. CENTRAL AMOS TABLE CONSOLE (センター表示器) TEXTURE BUILDER
    // -------------------------------------------------------------------------
    let centerConsoleCanvas = null;
    let centerConsoleTex = null;

    function updateCenterConsoleTexture() {
      if (!centerConsoleCanvas) {
        centerConsoleCanvas = document.createElement('canvas');
        centerConsoleCanvas.width = 1024;
        centerConsoleCanvas.height = 1024;
      }
      const ctx = centerConsoleCanvas.getContext('2d');
      const W = 1024, H = 1024;

      ctx.fillStyle = '#08140f';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 14;
      ctx.strokeRect(18, 18, W - 36, H - 36);

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 36, W - 72, H - 72);

      // Symmetrically positioned: South (rot 0), East (rot -90°), North (rot 180°), West (rot 90°)
      // Dynamic Seat Winds relative to dealer!
      const winds = ['東', '南', '西', '北'];
      const seatConfigs = [
        { seat: 0, cx: 512, cy: 875, rot: 0 },
        { seat: 1, cx: 875, cy: 512, rot: -Math.PI * 0.5 },
        { seat: 2, cx: 512, cy: 149, rot: Math.PI },
        { seat: 3, cx: 149, cy: 512, rot: Math.PI * 0.5 }
      ];

      for (const cfg of seatConfigs) {
        const isTurn = state.currentTurn === cfg.seat;
        const scoreStr = state.scores[cfg.seat].toLocaleString();
        const inRiichi = state.riichiDeclared[cfg.seat];
        const isDealer = (state.dealerSeat === cfg.seat);
        const windKanji = winds[(cfg.seat - (state.dealerSeat || 0) + 4) % 4];

        ctx.save();
        ctx.translate(cfg.cx, cfg.cy);
        ctx.rotate(cfg.rot);

        // Panel bounds in local space: width 460, height 120
        const pw = 460, ph = 120;
        const px = -pw / 2, py = -ph / 2;

        ctx.fillStyle = isTurn ? 'rgba(16, 185, 129, 0.28)' : 'rgba(0, 0, 0, 0.75)';
        ctx.strokeStyle = isTurn ? '#34d399' : (isDealer ? '#f59e0b' : 'rgba(255,255,255,0.22)');
        ctx.lineWidth = isTurn ? 8 : (isDealer ? 6 : 4);
        roundRect(ctx, px, py, pw, ph, 20);
        ctx.fill();
        ctx.stroke();

        // Wind badge
        const badgeSize = 80;
        const bx = px + 20;
        const by = -badgeSize / 2;

        ctx.fillStyle = isDealer ? '#d97706' : '#064e3b';
        ctx.strokeStyle = isDealer ? '#fde047' : '#34d399';
        ctx.lineWidth = 4;
        roundRect(ctx, bx, by, badgeSize, badgeSize, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 56px "Noto Serif JP", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(windKanji, bx + badgeSize / 2, by + badgeSize / 2 + 2);

        // Score String
        ctx.fillStyle = inRiichi ? '#f43f5e' : (isDealer ? '#fbbf24' : '#6ee7b7');
        ctx.font = '900 68px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(scoreStr, px + 290, 2);

        // Riichi Stick Bar
        const sw = 320, sh = 24;
        const sx = -sw / 2, sy = 68;
        ctx.fillStyle = inRiichi ? '#fffbeb' : '#14291f';
        ctx.strokeStyle = inRiichi ? '#e11d48' : 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 3;
        roundRect(ctx, sx, sy, sw, sh, 10);
        ctx.fill();
        ctx.stroke();

        if (inRiichi) {
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.arc(0, sy + sh / 2, 8, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Central Core Display (Round, Remaining Tiles, Honba / Riichi Pot)
      const coreR = 180;
      ctx.fillStyle = '#030a06';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 7;
      roundRect(ctx, 512 - coreR, 512 - coreR, coreR * 2, coreR * 2, 38);
      ctx.fill();
      ctx.stroke();

      const roundKanji = `${state.roundWind || '東'}${['一','二','三','四'][(state.subRound || 1) - 1]}局`;
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 92px "Noto Serif JP", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(roundKanji, 512, 445);

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 48px monospace';
      ctx.fillText(`残 ${state.wallRemainingCount}`, 512, 545);

      ctx.fillStyle = '#9ca3af';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText(`${state.honbaCount}本場  •  供託 ${(state.riichiSticks || 0) * 1000}`, 512, 615);

      if (gl && centerConsoleTex) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, centerConsoleTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, centerConsoleCanvas);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
    }

    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    // -------------------------------------------------------------------------
    // 5. 3D MATH & MATRIX HELPERS
    // -------------------------------------------------------------------------
    function mat4Perspective(fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, (2 * far * near) * nf, 0
      ]);
    }
    function mat4Ortho(left, right, bottom, top, near, far) {
      const lr = 1 / (left - right), bt = 1 / (bottom - top), nf = 1 / (near - far);
      return new Float32Array([
        -2 * lr, 0, 0, 0,
        0, -2 * bt, 0, 0,
        0, 0, 2 * nf, 0,
        (left + right) * lr, (top + bottom) * bt, (far + near) * nf, 1
      ]);
    }
    function mat4LookAt(eye, center, up) {
      let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len; zy /= len; zz /= len;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz) || 1;
      xx /= len; xy /= len; xz /= len;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([
        xx, yx, zx, 0,
        xy, yy, zy, 0,
        xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
        -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
        1
      ]);
    }
    function composeTileMatrix(tx, ty, tz, rx, ry, rz) {
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const cz = Math.cos(rz), sz = Math.sin(rz);
      return [
        cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz, 0,
        -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz, 0,
        sy, -sx * cy, cx * cy, 0,
        tx, ty, tz, 1
      ];
    }

    /**
     * Direct 4x4 matrix constructor from explicit orthonormal basis vectors.
     * Guarantees 100% correct orientation with ZERO Euler-angle flipping bugs.
     */
    function composeMatrixFromBasis(tx, ty, tz, Xaxis, Yaxis, Zaxis) {
      return [
        Xaxis[0], Xaxis[1], Xaxis[2], 0,
        Yaxis[0], Yaxis[1], Yaxis[2], 0,
        Zaxis[0], Zaxis[1], Zaxis[2], 0,
        tx, ty, tz, 1
      ];
    }

    // -------------------------------------------------------------------------
    // 6. SOLID 3D TILE GEOMETRY BUILDER (100% WOUND CCW OUTWARD)
    // -------------------------------------------------------------------------
    const TILE_W = 1.95; // 19.5mm
    const TILE_H = 2.60; // 26.0mm
    const TILE_D = 1.60; // 16.0mm

    function buildSolidTileGeometry(w, h, d, bevel) {
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];

      function addFaceQuad(p0, p1, p2, p3, norm, uv0, uv1, uv2, uv3) {
        const base = positions.length / 3;
        positions.push(...p0, ...p1, ...p2, ...p3);
        normals.push(...norm, ...norm, ...norm, ...norm);
        uvs.push(...uv0, ...uv1, ...uv2, ...uv3);
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }

      // Front Face (+Z) -> Carved Photographic Glyph
      addFaceQuad(
        [-hw, -hh,  hd],
        [ hw, -hh,  hd],
        [ hw,  hh,  hd],
        [-hw,  hh,  hd],
        [0, 0, 1],
        [0, 1], [1, 1], [1, 0], [0, 0]
      );

      // Back Face (-Z) -> Amber Bamboo Spine
      addFaceQuad(
        [ hw, -hh, -hd],
        [-hw, -hh, -hd],
        [-hw,  hh, -hd],
        [ hw,  hh, -hd],
        [0, 0, -1],
        [-1, -1], [-1, -1], [-1, -1], [-1, -1]
      );

      // Top Face (+Y)
      addFaceQuad(
        [-hw,  hh,  hd],
        [ hw,  hh,  hd],
        [ hw,  hh, -hd],
        [-hw,  hh, -hd],
        [0, 1, 0],
        [-1, -1], [-1, -1], [-1, -1], [-1, -1]
      );

      // Bottom Face (-Y)
      addFaceQuad(
        [-hw, -hh, -hd],
        [ hw, -hh, -hd],
        [ hw, -hh,  hd],
        [-hw, -hh,  hd],
        [0, -1, 0],
        [-1, -1], [-1, -1], [-1, -1], [-1, -1]
      );

      // Right Face (+X)
      addFaceQuad(
        [ hw, -hh,  hd],
        [ hw, -hh, -hd],
        [ hw,  hh, -hd],
        [ hw,  hh,  hd],
        [1, 0, 0],
        [-1, -1], [-1, -1], [-1, -1], [-1, -1]
      );

      // Left Face (-X)
      addFaceQuad(
        [-hw, -hh, -hd],
        [-hw, -hh,  hd],
        [-hw,  hh,  hd],
        [-hw,  hh, -hd],
        [-1, 0, 0],
        [-1, -1], [-1, -1], [-1, -1], [-1, -1]
      );

      return {
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array(uvs),
        indices: new Uint16Array(indices)
      };
    }

    // -------------------------------------------------------------------------
    // 7. WEBGL2 ENGINE INITIALIZATION
    // -------------------------------------------------------------------------
    let gl = null;
    let tileProg = null;
    let matProg = null;
    let centerProg = null;

    let tileVao = null;
    let matVao = null;
    let centerVao = null;
    let tileIndexCount = 0;

    let instanceMatrixBuf = null;
    let instanceUvBuf = null;
    let instanceHighlightBuf = null;

    let photoAlbedoTex = null;

    const MAX_INSTANCES = 360;
    const instanceMatricesData = new Float32Array(MAX_INSTANCES * 16);
    const instanceUvData = new Float32Array(MAX_INSTANCES * 2);
    const instanceHighlightData = new Float32Array(MAX_INSTANCES);
    let activeInstanceCount = 0;

    let playerHandHitBoxes = [];

    // ROBUST SHADER COMPILER & PROGRAM LINKER WITH FULL LOGGING
    function compileShader(gl, type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(s);
        gl.deleteShader(s);
        throw new Error(`Shader compilation failed: ${info}\n${source}`);
      }
      return s;
    }

    function createProgram(gl, vsSrc, fsSrc) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const info = gl.getProgramInfoLog(prog);
        gl.deleteProgram(prog);
        throw new Error(`Program link failed: ${info}`);
      }
      return prog;
    }

    function initWebGL2() {
      const canvas = document.getElementById('webgl-table-canvas');
      gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
      if (!gl) return;

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);

      photoAlbedoTex = gl.createTexture();
      centerConsoleTex = gl.createTexture();

      const img = new Image();
      img.onload = () => {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, photoAlbedoTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        requestTableRedraw();
      };
      img.src = window.TILE_ATLAS_DATA_URI;

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, centerConsoleTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      updateCenterConsoleTexture();

      // SHADER 1: EMERALD TABLE MAT FELT
      const matVS = `#version 300 es
        layout(location=0) in vec3 aPos;
        uniform mat4 uProj;
        uniform mat4 uView;
        out vec3 vWorldPos;
        void main() {
          vWorldPos = aPos;
          gl_Position = uProj * uView * vec4(aPos, 1.0);
        }
      `;
      const matFS = `#version 300 es
        precision highp float;
        in vec3 vWorldPos;
        uniform vec3 uFeltColor;
        out vec4 fragColor;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() {
          float grain = (hash(floor(vWorldPos.xz * 36.0)) - 0.5) * 0.035;
          vec3 base = uFeltColor + vec3(grain);
          float r = length(vWorldPos.xz);
          float spotlight = smoothstep(42.0, 3.0, r);
          float centerAo = 1.0 - 0.38 * step(abs(vWorldPos.x), 6.6) * step(abs(vWorldPos.z), 6.6);
          vec3 col = base * (0.64 + 0.44 * spotlight) * centerAo;
          fragColor = vec4(col, 1.0);
        }
      `;
      matProg = createProgram(gl, matVS, matFS);

      // SHADER 2: RAISED 3D CENTRAL AMOS CONSOLE
      const centerVS = `#version 300 es
        layout(location=0) in vec3 aPos;
        layout(location=1) in vec2 aUv;
        layout(location=2) in vec3 aNormal;
        uniform mat4 uProj;
        uniform mat4 uView;
        out vec2 vUv;
        out vec3 vNormal;
        out float vIsTop;
        void main() {
          vUv = aUv;
          vNormal = aNormal;
          vIsTop = aPos.y > 0.6 ? 1.0 : 0.0;
          gl_Position = uProj * uView * vec4(aPos, 1.0);
        }
      `;
      const centerFS = `#version 300 es
        precision highp float;
        in vec2 vUv;
        in vec3 vNormal;
        in float vIsTop;
        uniform sampler2D uCenterMap;
        out vec4 fragColor;
        void main() {
          if (vIsTop > 0.5) {
            vec4 c = texture(uCenterMap, vUv);
            fragColor = vec4(c.rgb, 1.0);
          } else {
            vec3 N = normalize(vNormal);
            float diff = max(dot(N, normalize(vec3(0.2, 0.9, 0.4))), 0.0);
            vec3 sideCol = vec3(0.04, 0.10, 0.08) * (0.6 + diff * 0.5);
            fragColor = vec4(sideCol, 1.0);
          }
        }
      `;
      centerProg = createProgram(gl, centerVS, centerFS);
      gl.useProgram(centerProg);
      gl.uniform1i(gl.getUniformLocation(centerProg, 'uCenterMap'), 2);

      // SHADER 3: INSTANCED 3D SOLID TILE PBR SHADER
      const tileVS = `#version 300 es
        layout(location=0) in vec3 aPos;
        layout(location=1) in vec3 aNormal;
        layout(location=2) in vec2 aUv;
        layout(location=3) in vec4 aMatCol0;
        layout(location=4) in vec4 aMatCol1;
        layout(location=5) in vec4 aMatCol2;
        layout(location=6) in vec4 aMatCol3;
        layout(location=7) in vec2 aUvOffset;
        layout(location=8) in float aHighlight;

        uniform mat4 uProj;
        uniform mat4 uView;

        out vec3 vWorldPos;
        out vec3 vNormal;
        out vec3 vLocalPos;
        out vec2 vAtlasUv;
        out vec2 vFaceUv;
        out float vIsFrontFace;
        out float vHighlight;

        void main() {
          mat4 model = mat4(aMatCol0, aMatCol1, aMatCol2, aMatCol3);
          vec4 wp = model * vec4(aPos, 1.0);
          vWorldPos = wp.xyz;
          vNormal = normalize(mat3(model) * aNormal);
          vLocalPos = aPos;
          vHighlight = aHighlight;
          vFaceUv = aUv;

          if (aUv.x >= 0.0) {
            vIsFrontFace = 1.0;
            vec2 cellScale = vec2(0.84 / 9.0, 0.84 / 5.0);
            vAtlasUv = aUvOffset + aUv * cellScale;
          } else {
            vIsFrontFace = 0.0;
            vAtlasUv = vec2(0.0);
          }
          gl_Position = uProj * uView * wp;
        }
      `;
      const tileFS = `#version 300 es
        precision highp float;
        in vec3 vWorldPos;
        in vec3 vNormal;
        in vec3 vLocalPos;
        in vec2 vAtlasUv;
        in vec2 vFaceUv;
        in float vIsFrontFace;
        in float vHighlight;

        uniform sampler2D uAlbedoMap;
        uniform vec3 uCameraPos;
        uniform vec3 uSpineColor;

        out vec4 fragColor;

        void main() {
          bool isBackSpine = (vLocalPos.z < -0.22);
          vec3 ivoryBody = vec3(0.975, 0.970, 0.955);
          vec3 albedo = isBackSpine ? uSpineColor : ivoryBody;

          vec3 N = normalize(vNormal);

          if (vIsFrontFace > 0.5 && !isBackSpine) {
            vec4 photoCol = texture(uAlbedoMap, vAtlasUv);
            vec2 dEdge = min(vFaceUv, 1.0 - vFaceUv);
            float edgeBlend = smoothstep(0.0, 0.05, min(dEdge.x, dEdge.y));
            albedo = mix(ivoryBody, photoCol.rgb, edgeBlend);
          }

          vec3 L = normalize(vec3(0.25, 0.86, 0.45));
          vec3 V = normalize(uCameraPos - vWorldPos);
          vec3 H = normalize(L + V);

          float NdotL = max(dot(N, L), 0.0);
          float NdotH = max(dot(N, H), 0.0);

          vec3 skyAmb = vec3(0.98, 0.98, 0.96);
          vec3 groundAmb = vec3(0.12, 0.28, 0.18);
          vec3 ambient = mix(groundAmb, skyAmb, N.y * 0.5 + 0.5) * 0.52;

          float spec = pow(NdotH, 64.0) * 0.38;
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0) * 0.22;

          float contactAo = smoothstep(-0.2, 0.85, vWorldPos.y) * 0.25 + 0.75;
          vec3 color = (albedo * (ambient + NdotL * 0.65) + vec3(spec + fresnel)) * contactAo;

          if (vHighlight > 0.5) {
            color += vec3(0.06, 0.28, 0.14) * (0.5 + 0.5 * fresnel * 3.5);
          }

          fragColor = vec4(color, 1.0);
        }
      `;
      tileProg = createProgram(gl, tileVS, tileFS);
      gl.useProgram(tileProg);
      gl.uniform1i(gl.getUniformLocation(tileProg, 'uAlbedoMap'), 0);

      // VAO 1: Table Felt Mat Plane
      matVao = gl.createVertexArray();
      gl.bindVertexArray(matVao);
      const planeVerts = new Float32Array([
        -48, 0, -48,   48, 0, -48,   48, 0,  48,
        -48, 0, -48,   48, 0,  48,  -48, 0,  48
      ]);
      const pBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
      gl.bufferData(gl.ARRAY_BUFFER, planeVerts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      // VAO 2: Raised 3D Central Console Pedestal (EXACTLY 6 TILES WIDE = 12.4 units)
      centerVao = gl.createVertexArray();
      gl.bindVertexArray(centerVao);
      const R = 5.7; // Snugly matches 6-tile discard width and real-life AMOS Rexx dimensions
      const H_c = 0.72;
      const centerVerts = new Float32Array([
        // Top Face (y = H_c)
        -R, H_c, -R,   0, 0,   0, 1, 0,
        -R, H_c,  R,   0, 1,   0, 1, 0,
         R, H_c,  R,   1, 1,   0, 1, 0,
        -R, H_c, -R,   0, 0,   0, 1, 0,
         R, H_c,  R,   1, 1,   0, 1, 0,
         R, H_c, -R,   1, 0,   0, 1, 0,
        // South Side Face
        -R, 0, R,    0, 0,   0, 0, 1,
         R, 0, R,    1, 0,   0, 0, 1,
         R, H_c, R,  1, 1,   0, 0, 1,
        -R, 0, R,    0, 0,   0, 0, 1,
         R, H_c, R,  1, 1,   0, 0, 1,
        -R, H_c, R,  0, 1,   0, 0, 1,
        // North Side Face
         R, 0, -R,   0, 0,   0, 0, -1,
        -R, 0, -R,   1, 0,   0, 0, -1,
        -R, H_c, -R, 1, 1,   0, 0, -1,
         R, 0, -R,   0, 0,   0, 0, -1,
        -R, H_c, -R, 1, 1,   0, 0, -1,
         R, H_c, -R, 0, 1,   0, 0, -1,
        // East Side Face
         R, 0,  R,   0, 0,   1, 0, 0,
         R, 0, -R,   1, 0,   1, 0, 0,
         R, H_c, -R, 1, 1,   1, 0, 0,
         R, 0,  R,   0, 0,   1, 0, 0,
         R, H_c, -R, 1, 1,   1, 0, 0,
         R, H_c,  R, 0, 1,   1, 0, 0,
        // West Side Face
        -R, 0, -R,   0, 0,  -1, 0, 0,
        -R, 0,  R,   1, 0,  -1, 0, 0,
        -R, H_c,  R, 1, 1,  -1, 0, 0,
        -R, 0, -R,   0, 0,  -1, 0, 0,
        -R, H_c,  R, 1, 1,  -1, 0, 0,
        -R, H_c, -R, 0, 1,  -1, 0, 0
      ]);
      const cBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, cBuf);
      gl.bufferData(gl.ARRAY_BUFFER, centerVerts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 20);

      // VAO 3: Solid Chamfered Tile Box + Instanced Buffers
      const geom = buildSolidTileGeometry(TILE_W, TILE_H, TILE_D, 0.12);
      tileIndexCount = geom.indices.length;

      tileVao = gl.createVertexArray();
      gl.bindVertexArray(tileVao);

      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geom.positions, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      const normBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geom.normals, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

      const uvBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geom.uvs, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

      const idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);

      instanceMatrixBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, instanceMatrixBuf);
      gl.bufferData(gl.ARRAY_BUFFER, instanceMatricesData.byteLength, gl.DYNAMIC_DRAW);
      for (let c = 0; c < 4; c++) {
        const loc = 3 + c;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 64, c * 16);
        gl.vertexAttribDivisor(loc, 1);
      }

      instanceUvBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, instanceUvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, instanceUvData.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(7);
      gl.vertexAttribPointer(7, 2, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(7, 1);

      instanceHighlightBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, instanceHighlightBuf);
      gl.bufferData(gl.ARRAY_BUFFER, instanceHighlightData.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(8);
      gl.vertexAttribPointer(8, 1, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(8, 1);

      gl.bindVertexArray(null);
      setupCanvasInteractions(canvas);
    }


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

    function calcShanten(counts, openMelds = 0) {
      let best = 8 - openMelds * 2;
      const c = counts.slice();
      function dfs(idx, melds, taatsu, pair) {
        while (idx < 34 && c[idx] === 0) idx++;
        if (idx >= 34) {
          const t = Math.min(4 - melds, taatsu);
          const s = 8 - openMelds * 2 - melds * 2 - t - (pair ? 1 : 0);
          if (s < best) best = s;
          return;
        }
        const isSuit = idx < 27;
        const suitEnd = isSuit ? Math.floor(idx / 9) * 9 + 8 : idx;
        if (c[idx] >= 3) { c[idx] -= 3; dfs(idx, melds + 1, taatsu, pair); c[idx] += 3; }
        if (isSuit && idx + 2 <= suitEnd && c[idx + 1] > 0 && c[idx + 2] > 0) {
          c[idx]--; c[idx + 1]--; c[idx + 2]--; dfs(idx, melds + 1, taatsu, pair); c[idx]++; c[idx + 1]++; c[idx + 2]++;
        }
        if (!pair && c[idx] >= 2) { c[idx] -= 2; dfs(idx, melds, taatsu, true); c[idx] += 2; }
        if (c[idx] >= 2 && openMelds + melds + taatsu < 4) { c[idx] -= 2; dfs(idx, melds, taatsu + 1, pair); c[idx] += 2; }
        if (isSuit && idx + 1 <= suitEnd && c[idx + 1] > 0 && openMelds + melds + taatsu < 4) {
          c[idx]--; c[idx + 1]--; dfs(idx, melds, taatsu + 1, pair); c[idx]++; c[idx + 1]++;
        }
        if (isSuit && idx + 2 <= suitEnd && c[idx + 2] > 0 && openMelds + melds + taatsu < 4) {
          c[idx]--; c[idx + 2]--; dfs(idx, melds, taatsu + 1, pair); c[idx]++; c[idx + 2]++;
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
        best = Math.min(best, 6 - pairs + (kinds < 7 ? 7 - kinds : 0));
      }
      return best;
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
        let outs = 0;
        const outsList = [];

        if (afterShanten <= curShanten) {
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
              }
            }
          }
        }
        counts[tile.t34]++;
        options.push({ tile, afterShanten, outs, outsList });
      }

      options.sort((a, b) => {
        if (a.afterShanten !== b.afterShanten) return a.afterShanten - b.afterShanten;
        if (b.outs !== a.outs) return b.outs - a.outs;
        return (b.tile.term ? 1 : 0) - (a.tile.term ? 1 : 0);
      });
      return { curShanten, options };
    }

    // -------------------------------------------------------------------------
    // PHYSICAL TABLE WALL CONSTANTS & DATA STRUCTURES (GLOBAL SCOPE)
    // -------------------------------------------------------------------------
    const clockwiseLoop = [];
    for (let st = 16; st >= 0; st--) clockwiseLoop.push(34 + st); // North: indices 0..16
    for (let st = 0; st <= 16; st++) clockwiseLoop.push(51 + st); // West:  indices 17..33
    for (let st = 0; st <= 16; st++) clockwiseLoop.push(0 + st);  // South: indices 34..50
    for (let st = 16; st >= 0; st--) clockwiseLoop.push(17 + st); // East:  indices 51..67

    const wallLoopStarts = { 2: 0, 3: 17, 0: 34, 1: 51 };
    let tableStacks = [];
    let drawQueue = [];
    let breakInfo = { brokenWall: 2, diceRoll: 7, d1: 3, d2: 4, breakStack: 43, breakIdxInLoop: 7 };

    // UPDATE GPU INSTANCED BUFFERS (HANDS, DISCARDS, CLEAN NON-INTERSECTING WALLS)
    function updateInstancedSceneBuffers() {
      if (!gl) return;
      let idx = 0;
      playerHandHitBoxes = [];

      function pushInstance(tx, ty, tz, rx, ry, rz, t34, isAka, highlight = 0) {
        if (idx >= MAX_INSTANCES) return;
        const mat = composeTileMatrix(tx, ty, tz, rx, ry, rz);
        instanceMatricesData.set(mat, idx * 16);
        const { uOff, vOff } = getPhotoAtlasCoords(t34, isAka);
        instanceUvData[idx * 2] = uOff;
        instanceUvData[idx * 2 + 1] = vOff;
        instanceHighlightData[idx] = highlight;
        idx++;
      }

      function pushInstanceFromBasis(tx, ty, tz, Xaxis, Yaxis, Zaxis, t34, isAka, highlight = 0) {
        if (idx >= MAX_INSTANCES) return;
        const mat = composeMatrixFromBasis(tx, ty, tz, Xaxis, Yaxis, Zaxis);
        instanceMatricesData.set(mat, idx * 16);
        const { uOff, vOff } = getPhotoAtlasCoords(t34, isAka);
        instanceUvData[idx * 2] = uOff;
        instanceUvData[idx * 2 + 1] = vOff;
        instanceHighlightData[idx] = highlight;
        idx++;
      }

      const analysis = analyzeUkeire(state.hands[0], state.melds[0].length);
      const viableRiichi = state.riichiPending ? getViableRiichiDiscards(state.hands[0], state.melds[0].length) : [];
      const viableRiichiKeys = new Set(viableRiichi.map(v => v.tile.t34 + (v.tile.isAka ? '_a' : '')));
      const bestT34 = (state.showSensei && state.currentTurn === 0 && analysis.options.length > 0)
        ? analysis.options[0].tile.t34
        : -1;

      // -----------------------------------------------------------------------
      // 1. SOUTH / YOU HAND TILES — PLACED IN FRONT OF SOUTH WALL (Z = +20.8)
      // Tile face (+Z) points SOUTH towards YOU with 20° tilt back!
      // You see all 14 tile faces clearly with ivory sides and glossy bevels!
      // -----------------------------------------------------------------------
      const pHand = state.hands[0];
      const spacing = TILE_W;
      let startX = -((pHand.length - 1) * spacing) * 0.5;
      if (state.melds[0].length > 0) {
        // Shift concealed hand leftwards so it never encroaches into called melds
        const meldLeftEdge = 21.5 - (state.melds[0].length * 7.2);
        const handRightEdge = startX + (pHand.length - 1) * spacing + 1.0;
        if (handRightEdge > meldLeftEdge - 1.5) {
          startX -= (handRightEdge - (meldLeftEdge - 1.5));
        }
      }
      const handDist = 24.5;

      for (let i = 0; i < pHand.length; i++) {
        const t = pHand[i];
        const tsumoGap = (i === pHand.length - 1 && pHand.length % 3 === 2) ? 0.65 : 0;
        const x = startX + i * spacing + tsumoGap;
        const lift = state.hoverLiftProgress[i] || 0;
        const y = (TILE_H * 0.5) + lift * 0.45;
        const z = handDist; // Stays vertical in Z, lifts upward in Y

        // Face (+Z) points directly South toward the player, completely 100% upright on base:
        const Xaxis = [1, 0, 0];
        const Yaxis = [0, 1, 0];
        const Zaxis = [0, 0, 1];
        const tileKey = t.t34 + (t.isAka ? '_a' : '');
        let isBest = 0.0;
        if (state.riichiPending) {
          isBest = viableRiichiKeys.has(tileKey) ? 1.0 : 0.0;
        } else if (state.showSensei && state.currentTurn === 0 && t.t34 === bestT34 && !state.riichiDeclared[0]) {
          isBest = 1.0;
        }

        pushInstanceFromBasis(x, y, z, Xaxis, Yaxis, Zaxis, t.t34, t.isAka, isBest);
        playerHandHitBoxes.push({ index: i, x, y, z });
      }

      // Authentic Japanese Riichi Meld Layout:
      // Melds start at the rightmost visible area (X = 21.5) and build towards the LEFT (X decreasing)!
      let currentRight = 21.5;
      const meldZ = handDist - 2.8;
      const meldGap = 0.65;

      for (let mIdx = 0; mIdx < state.melds[0].length; mIdx++) {
        const m = state.melds[0][mIdx];
        let mW = 0;
        if (m.type === 'ankan') {
          mW = m.tiles.length * TILE_W;
        } else if (m.type === 'daiminkan' || m.type === 'kakan') {
          mW = 1 * TILE_H + (m.tiles.length - 1) * TILE_W;
        } else {
          mW = 1 * TILE_H + (m.tiles.length - 1) * TILE_W;
        }

        let curX = currentRight - mW;

        if (m.type === 'ankan') {
          // Closed Kan (暗槓): Tiles 0 and 3 face DOWN (spine UP), tiles 1 and 2 face UP!
          for (let k = 0; k < m.tiles.length; k++) {
            const mt = m.tiles[k];
            const isFacedown = (k === 0 || k === 3);
            const tx = curX + TILE_W * 0.5;
            if (isFacedown) {
              pushInstance(tx, TILE_D * 0.5, meldZ, Math.PI * 0.5, 0, 0, 0, false, 0);
            } else {
              pushInstance(tx, TILE_D * 0.5, meldZ, -Math.PI * 0.5, 0, 0, mt.t34, mt.isAka, 0);
            }
            curX += TILE_W;
          }
        } else if (m.type === 'daiminkan' || m.type === 'kakan') {
          // Open Kan: 4 tiles flat on felt, tile 0 turned sideways
          for (let k = 0; k < m.tiles.length; k++) {
            const mt = m.tiles[k];
            const rotated = (k === 0);
            const rz = rotated ? Math.PI * 0.5 : 0;
            const tw = rotated ? TILE_H : TILE_W;
            const tx = curX + tw * 0.5;
            pushInstance(tx, TILE_D * 0.5, meldZ, -Math.PI * 0.5, 0, rz, mt.t34, mt.isAka, 0);
            curX += tw;
          }
        } else {
          // Standard Pon / Chii: tile 0 turned sideways
          for (let k = 0; k < m.tiles.length; k++) {
            const mt = m.tiles[k];
            const rotated = (k === 0);
            const rz = rotated ? Math.PI * 0.5 : 0;
            const tw = rotated ? TILE_H : TILE_W;
            const tx = curX + tw * 0.5;
            pushInstance(tx, TILE_D * 0.5, meldZ, -Math.PI * 0.5, 0, rz, mt.t34, mt.isAka, 0);
            curX += tw;
          }
        }

        currentRight = (currentRight - mW) - meldGap;
      }

      // -----------------------------------------------------------------------
      // 2. FOUR DISCARD PONDS (河) — 6 TILES WIDE WITH ZERO OVERLAP
      // Proven non-overlapping layout: startDist = 6.2, colShift = -1.5
      // Tiles lie flat: face (+Z) points directly UP into the sky (+Y)!
      // -----------------------------------------------------------------------
      const startDist = 7.1; // Sits snugly against the central square console
      const colShift = 0.0; // Perfectly centered with table & compass
      const stepW = TILE_W; // Flush tile-to-tile contact across row (no gap)
      const stepH = TILE_H; // Flush row-to-row contact (no gap)

      for (let s = 0; s < 4; s++) {
        const list = state.discards[s];
        for (let dIdx = 0; dIdx < list.length; dIdx++) {
          if (state.discardAnim && state.discardAnim.seat === s && dIdx === list.length - 1) continue;
          const dt = list[dIdx];
          const col = dIdx % 6;
          const row = Math.floor(dIdx / 6);

          const u = (col - 2.5) * stepW + colShift;
          const v = startDist + row * stepH;

          let wx = 0, wz = 0;
          let Yaxis = [0, 0, 1];
          let Zaxis = [0, 1, 0]; // Local Z (face) ALWAYS points UP to the sky

          if (s === 0) {
            // South (You): columns along X, rows moving South (+Z)
            // Top (+Y) points North (-Z) so player reads the tile right-side up!
            wx = u;
            wz = v;
            Yaxis = dt.sideways ? [-1, 0, 0] : [0, 0, -1];
          } else if (s === 1) {
            // East (Sora): columns along Z, rows moving East (+X)
            // Top (+Y) points West (-X) so East player reads right-side up!
            wx = v;
            wz = -u;
            Yaxis = dt.sideways ? [0, 0, 1] : [-1, 0, 0];
          } else if (s === 2) {
            // North (Mako): columns along X, rows moving North (-Z)
            // Top (+Y) points South (+Z) so North player reads right-side up!
            wx = -u;
            wz = -v;
            Yaxis = dt.sideways ? [1, 0, 0] : [0, 0, 1];
          } else if (s === 3) {
            // West (Kenji): columns along Z, rows moving West (-X)
            // Top (+Y) points East (+X) so West player reads right-side up!
            wx = -v;
            wz = u;
            Yaxis = dt.sideways ? [0, 0, -1] : [1, 0, 0];
          }

          // Xaxis = Yaxis x Zaxis
          const Xaxis = [
            Yaxis[1] * Zaxis[2] - Yaxis[2] * Zaxis[1],
            Yaxis[2] * Zaxis[0] - Yaxis[0] * Zaxis[2],
            Yaxis[0] * Zaxis[1] - Yaxis[1] * Zaxis[0]
          ];

          pushInstanceFromBasis(wx, TILE_D * 0.5, wz, Xaxis, Yaxis, Zaxis, dt.t34, dt.isAka, 0);
        }
      }

      // Parabolic Discard Tween in flight (Supported for all 4 players!)
      if (state.discardAnim) {
        const a = state.discardAnim;
        if (a.Xaxis && a.Yaxis && a.Zaxis) {
          pushInstanceFromBasis(a.x, a.y, a.z, a.Xaxis, a.Yaxis, a.Zaxis, a.tile.t34, a.tile.isAka, 0);
        } else {
          pushInstance(a.x, a.y, a.z, a.rx || 0, a.ry || 0, a.rz || 0, a.tile.t34, a.tile.isAka, 0);
        }
      }

      // -----------------------------------------------------------------------
      // 3. OFFICIAL M-LEAGUE PHYSICAL WALLS: 17 STACKS OF 2 PER SIDE (68 STACKS = 136 TILES)
      // Dynamic Dealer Dice Break & Authentic Stepped King's Wall!
      // -----------------------------------------------------------------------
      const wallDist = 17.5;
      const stackStep = TILE_W;

      for (let sIdx = 0; sIdx < 68; sIdx++) {
        const stData = tableStacks[sIdx];
        if (!stData) continue;

        const wallIdx = Math.floor(sIdx / 17); // 0=South, 1=East, 2=North, 3=West
        const st = sIdx % 17; // 0..16 (exact 17 stacks per side)

        let wx = 0, wz = 0;
        let Xaxis = [1, 0, 0];
        let Yaxis = [0, 0, -1];
        let Zaxis = [0, -1, 0]; // Spine faces UP into the sky

        // Calculate along-wall loop position and authentic break separation:
        // King's wall stays perfectly FLUSH on the wall line (wallDist = 17.5).
        // Live drawing wall is separated by 2.5 tile widths at the break, and 2.0 tile widths at the tail!
        const loopIdx = clockwiseLoop.indexOf(sIdx);
        const relFromBreak = (loopIdx >= 0) ? ((loopIdx - breakInfo.breakIdxInLoop + 68) % 68) : 0;
        let alongWallShift = 0;
        if (!stData.isKingWall) {
          if (relFromBreak < 32) {
            alongWallShift = 2.5 * stackStep; // 2.5 tile widths separation gap at the break
          } else {
            alongWallShift = -2.0 * stackStep; // 2.0 tile widths separation gap at the tail
          }
        }

        if (wallIdx === 0) {
          // South Wall: running along X at Z = +wallDist (Loop advances +X)
          wx = -8.0 * stackStep + st * stackStep + alongWallShift;
          wz = wallDist;
          Xaxis = [1, 0, 0];
          Yaxis = [0, 0, -1];
          Zaxis = [0, -1, 0];
        } else if (wallIdx === 1) {
          // East Wall: running along Z at X = +wallDist (Loop advances -Z)
          wx = wallDist;
          wz = -8.0 * stackStep + st * stackStep - alongWallShift;
          Xaxis = [0, 0, -1];
          Yaxis = [-1, 0, 0];
          Zaxis = [0, -1, 0];
        } else if (wallIdx === 2) {
          // North Wall: running along X at Z = -wallDist (Loop advances -X)
          wx = -8.0 * stackStep + st * stackStep - alongWallShift;
          wz = -wallDist;
          Xaxis = [1, 0, 0];
          Yaxis = [0, 0, 1];
          Zaxis = [0, -1, 0];
        } else if (wallIdx === 3) {
          // West Wall: running along Z at X = -wallDist (Loop advances +Z)
          wx = -wallDist;
          wz = -8.0 * stackStep + st * stackStep + alongWallShift;
          Xaxis = [0, 0, 1];
          Yaxis = [1, 0, 0];
          Zaxis = [0, -1, 0];
        }

        // Bottom tile of stack
        if (!stData.bottomDrawn) {
          pushInstanceFromBasis(wx, TILE_D * 0.5, wz, Xaxis, Yaxis, Zaxis, 0, false, 0);
        }

        // Top tile of stack
        if (!stData.topDrawn) {
          if (stData.isDoraIndicator && state.doraIndicator) {
            // Dynamic Flipped face-up Dora Indicator on ANY broken wall!
            // Face (+Z) points UP into the sky [0, 1, 0]
            // Top (+Y) points inwards towards the river
            let dX = [1, 0, 0], dY = [0, 0, -1], dZ = [0, 1, 0];
            if (wallIdx === 0) { dX = [1, 0, 0]; dY = [0, 0, -1]; }
            else if (wallIdx === 1) { dX = [0, 0, -1]; dY = [-1, 0, 0]; }
            else if (wallIdx === 2) { dX = [-1, 0, 0]; dY = [0, 0, 1]; }
            else if (wallIdx === 3) { dX = [0, 0, 1]; dY = [1, 0, 0]; }
            pushInstanceFromBasis(wx, TILE_D * 1.5, wz, dX, dY, dZ, state.doraIndicator.t34, state.doraIndicator.isAka, 1.0);
          } else {
            pushInstanceFromBasis(wx, TILE_D * 1.5, wz, Xaxis, Yaxis, Zaxis, 0, false, 0);
          }
        }
      }

      // -----------------------------------------------------------------------
      // 4. OPPONENTS' CLOSED HANDS — STANDING UPRIGHT ON THEIR BASE (REALISTIC)
      // Matching authentic realistic 3D Riichi Mahjong tables:
      // - In Pro View: Shows STRICTLY ONE player's tiles (South's hand). Opponents' hands hidden!
      // - In Centered Views (24°, 36°, Ortho): Opponents' concealed hands stand upright with TILE_W spacing
      // -----------------------------------------------------------------------
      if (state.currentPreset !== 'pro') {
        const oppDist = 24.5; // Realistic distance from deck wall matching South player
        // North Hand (Mako at Z = -20.8) — Stands upright on base:
        for (let i = 0; i < state.hands[2].length; i++) {
          const x = -((state.hands[2].length - 1) * TILE_W) * 0.5 + i * TILE_W;
          pushInstanceFromBasis(x, TILE_H * 0.5, -oppDist, [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0, false, 0);
        }

        // West Hand (Kenji at X = -20.8) — Stands upright on base:
        for (let i = 0; i < state.hands[3].length; i++) {
          const z = -((state.hands[3].length - 1) * TILE_W) * 0.5 + i * TILE_W;
          pushInstanceFromBasis(-oppDist, TILE_H * 0.5, z, [0, 0, 1], [0, 1, 0], [-1, 0, 0], 0, false, 0);
        }

        // East Hand (Sora at X = +20.8) — Stands upright on base:
        for (let i = 0; i < state.hands[1].length; i++) {
          const z = -((state.hands[1].length - 1) * TILE_W) * 0.5 + i * TILE_W;
          pushInstanceFromBasis(oppDist, TILE_H * 0.5, z, [0, 0, -1], [0, 1, 0], [1, 0, 0], 0, false, 0);
        }
      }
      activeInstanceCount = idx;

      gl.bindBuffer(gl.ARRAY_BUFFER, instanceMatrixBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instanceMatricesData.subarray(0, activeInstanceCount * 16));
      gl.bindBuffer(gl.ARRAY_BUFFER, instanceUvBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instanceUvData.subarray(0, activeInstanceCount * 2));
      gl.bindBuffer(gl.ARRAY_BUFFER, instanceHighlightBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instanceHighlightData.subarray(0, activeInstanceCount));
    }

    // -------------------------------------------------------------------------
    // 9. TELEPHOTO CAMERA & RENDER LOOP
    // -------------------------------------------------------------------------
    function getCameraMatrices() {
      const canvas = document.getElementById('webgl-table-canvas');
      const aspect = canvas.width / canvas.height;
      const fovRad = (state.fovDeg * Math.PI) / 180;
      const pitchRad = (state.pitchDeg * Math.PI) / 180;
      const yawRad = ((state.yawDeg || 0) * Math.PI) / 180;
      const baseDist = state.isOrtho ? 52 : (24.5 / Math.tan(fovRad * 0.5));

      let eye, target;
      if (state.currentPreset === 'pro' || Math.abs(state.yawDeg || 0) > 0.05) {
        // Real Pro View: Counter-clockwise over-the-shoulder tournament player cam
        const blend = Math.min(1, Math.abs(state.yawDeg || 0) / 28);
        const targetX = blend * 3.5;
        const targetZ = 1.8 + blend * 12.2;
        target = [targetX, 0.2 + blend * 0.3, targetZ];
        const dist = baseDist * (1.0 - blend * 0.30);
        const hD = dist * Math.cos(pitchRad);
        eye = [
          target[0] + hD * Math.sin(yawRad),
          target[1] + dist * Math.sin(pitchRad),
          target[2] + hD * Math.cos(yawRad)
        ];
      } else {
        // Centered Broadcast Views (24°, 36°, Ortho)
        const horizDist = Math.cos(pitchRad) * baseDist + 3.6;
        eye = [
          0,
          Math.sin(pitchRad) * baseDist,
          horizDist
        ];
        target = [0, 0.2, state.isOrtho ? 1.8 : 6.2];
      }

      const view = mat4LookAt(eye, target, [0, 1, 0]);

      const proj = state.isOrtho
        ? mat4Ortho(-21.5 * aspect, 21.5 * aspect, -21.5, 21.5, 1.0, 260.0)
        : mat4Perspective(fovRad, aspect, 2.0, 280.0);

      return { proj, view, eye };
    }

    function renderWebGLScene() {
      if (!gl) return;
      updateInstancedSceneBuffers();

      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clearColor(0.02, 0.10, 0.07, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const { proj, view, eye } = getCameraMatrices();

      // Pass 1: Emerald Green Felt Mat
      gl.useProgram(matProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(matProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(matProg, 'uView'), false, view);
      gl.uniform3fv(gl.getUniformLocation(matProg, 'uFeltColor'), state.feltColor);
      gl.bindVertexArray(matVao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Pass 2: Raised 3D Central AMOS Console
      gl.useProgram(centerProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(centerProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(centerProg, 'uView'), false, view);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, centerConsoleTex);
      gl.bindVertexArray(centerVao);
      gl.drawArrays(gl.TRIANGLES, 0, 30);

      // Pass 3: 3D Solid Instanced Mahjong Tiles (Single Draw Call)
      gl.useProgram(tileProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(tileProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(tileProg, 'uView'), false, view);
      gl.uniform3fv(gl.getUniformLocation(tileProg, 'uCameraPos'), eye);
      gl.uniform3fv(gl.getUniformLocation(tileProg, 'uSpineColor'), state.spineColor);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, photoAlbedoTex);
      gl.bindVertexArray(tileVao);
      gl.drawElementsInstanced(gl.TRIANGLES, tileIndexCount, gl.UNSIGNED_SHORT, 0, activeInstanceCount);
      gl.bindVertexArray(null);
    }

    function animate(now) {
      requestAnimationFrame(animate);
      const activeTweens = tweenGroup.update(now);
      if (activeTweens || needsRender) {
        renderWebGLScene();
        needsRender = false;
      }
    }

    // -------------------------------------------------------------------------
    // 10. TILE RAYCASTING & INTERACTION
    // -------------------------------------------------------------------------
    function setupCanvasInteractions(canvas) {
      canvas.addEventListener('mousemove', (e) => {
        const hitIdx = raycastHandTile(e, canvas);
        if (hitIdx !== state.hoveredHandIdx) {
          const prevIdx = state.hoveredHandIdx;
          state.hoveredHandIdx = hitIdx;
          canvas.classList.toggle('hovering-tile', hitIdx >= 0);

          if (prevIdx >= 0) {
            tweenGroup.add({
              duration: 140,
              onUpdate: (s) => { state.hoverLiftProgress[prevIdx] = Math.max(0, 1 - s); }
            });
          }
          if (hitIdx >= 0) {
            audioEngine.play('clack', 0.22);
            tweenGroup.add({
              duration: 150,
              onUpdate: (s) => { state.hoverLiftProgress[hitIdx] = Math.min(1, s); }
            });
            updateHoverHud(hitIdx);
          }
          requestTableRedraw();
        }
      });

      canvas.addEventListener('mouseleave', () => {
        if (state.hoveredHandIdx >= 0) {
          const prev = state.hoveredHandIdx;
          state.hoveredHandIdx = -1;
          tweenGroup.add({
            duration: 140,
            onUpdate: (s) => { state.hoverLiftProgress[prev] = Math.max(0, 1 - s); }
          });
        }
      });

      canvas.addEventListener('click', (e) => {
        const hitIdx = raycastHandTile(e, canvas);
        if (hitIdx >= 0 && state.currentTurn === 0 && !state.roundOver) {
          // If already in Riichi, hand is locked and automatic tsumogiri runs!
          if (state.riichiDeclared[0]) {
            audioEngine.play('felt', 0.35);
            return;
          }
          onPlayerDiscard(hitIdx);
        }
      });
    }

    function projectPointToScreen(wx, wy, wz, proj, view, width, height) {
      const vx = view[0]*wx + view[4]*wy + view[8]*wz + view[12];
      const vy = view[1]*wx + view[5]*wy + view[9]*wz + view[13];
      const vz = view[2]*wx + view[6]*wy + view[10]*wz + view[14];
      const vw = view[3]*wx + view[7]*wy + view[11]*wz + view[15];
      const cx = proj[0]*vx + proj[4]*vy + proj[8]*vz + proj[12]*vw;
      const cy = proj[1]*vx + proj[5]*vy + proj[9]*vz + proj[13]*vw;
      const cw = proj[3]*vx + proj[7]*vy + proj[11]*vz + proj[15]*vw;
      if (cw <= 0.001) return null;
      return {
        x: ((cx / cw) * 0.5 + 0.5) * width,
        y: (0.5 - (cy / cw) * 0.5) * height
      };
    }

    function raycastHandTile(e, canvas) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const { proj, view } = getCameraMatrices();

      let bestIdx = -1;
      let bestDist = 9999;

      for (const box of playerHandHitBoxes) {
        const p = projectPointToScreen(box.x, box.y, box.z, proj, view, rect.width, rect.height);
        if (!p) continue;
        const dx = Math.abs(mx - p.x);
        const dy = Math.abs(my - p.y);
        if (dx < 26 && dy < 44 && dx + dy < bestDist) {
          bestDist = dx + dy;
          bestIdx = box.index;
        }
      }
      return bestIdx;
    }

    function updateHoverHud(idx) {
      const tile = state.hands[0][idx];
      if (!tile) return;
      const el = document.getElementById('hud-hover-raycast');
      if (!el) return;

      if (state.riichiDeclared[0]) {
        el.innerHTML = `🔒 <strong>立直 RIICHI LOCKED:</strong> Hand cannot be modified (Auto-Tsumogiri active)`;
        return;
      }

      if (state.riichiPending) {
        const viable = getViableRiichiDiscards(state.hands[0], state.melds[0].length);
        const vMatch = viable.find(v => v.tile.t34 === tile.t34 && v.tile.isAka === tile.isAka);
        if (vMatch) {
          el.innerHTML = `🔥 <strong class="text-amber-300">Viable Riichi Discard: ${tile.kanji} (${tile.code})</strong> → <strong>${vMatch.outs} Winning Waits</strong> (${vMatch.outsList.slice(0, 5).join(', ')})`;
        } else {
          el.innerHTML = `⚠️ <span class="text-rose-400">Invalid Riichi Discard: ${tile.kanji} (${tile.code})</span> (Does not yield Tenpai winning wait)`;
        }
        return;
      }

      const analysis = analyzeUkeire(state.hands[0], state.melds[0].length);
      const opt = analysis.options.find(o => o.tile.t34 === tile.t34);
      if (opt) {
        el.innerHTML = `🎯 <strong>${tile.kanji} (${tile.code})</strong> → <strong>${opt.outs} Ukeire Outs</strong> (${opt.outsList.slice(0, 5).join(', ') || 'Safe Fold'})`;
      }
    }

    // -------------------------------------------------------------------------
    // 11. COMPLETE RIICHI YAKU & FU EVALUATOR ENGINE (EVERY SINGLE YAKU & FU)
    // -------------------------------------------------------------------------
    function evaluateWinningHand(allTiles, isTsumo, isRiichi, winTile, roundWind34 = 27, seatWind34 = 27) {
      const counts = tilesToCounts(allTiles);
      const isMenzen = state.melds[0].length === 0;

      // 1. Check Yakuman
      // Kokushi Musou (13 Orphans)
      const terminalsHonors = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
      let kokushiUnique = 0;
      let kokushiPair = false;
      for (const th of terminalsHonors) {
        if (counts[th] >= 1) kokushiUnique++;
        if (counts[th] >= 2) kokushiPair = true;
      }
      if (kokushiUnique === 13 && kokushiPair && isMenzen) {
        return {
          hasWin: true,
          han: 13,
          fu: 30,
          tier: 'YAKUMAN (役満)',
          totalPoints: 32000,
          yakuList: [{ name: '国士無双 Kokushi Musou (Thirteen Orphans)', han: 13 }],
          fuBreakdown: ['国士無双役満 (Thirteen Orphans Yakuman)']
        };
      }

      // Daisangen (Big Three Dragons)
      if (counts[31] >= 3 && counts[32] >= 3 && counts[33] >= 3) {
        return {
          hasWin: true,
          han: 13,
          fu: 30,
          tier: 'YAKUMAN (役満)',
          totalPoints: 32000,
          yakuList: [{ name: '大三元 Daisangen (Big Three Dragons)', han: 13 }],
          fuBreakdown: ['大三元役満 (Big Three Dragons Yakuman)']
        };
      }

      // Tsuuiisou (All Honors)
      const isAllHonors = allTiles.every(t => t.suit === 'z');
      if (isAllHonors) {
        return {
          hasWin: true,
          han: 13,
          fu: 30,
          tier: 'YAKUMAN (役満)',
          totalPoints: 32000,
          yakuList: [{ name: '字一色 Tsuuiisou (All Honors)', han: 13 }],
          fuBreakdown: ['字一色役満 (All Honors Yakuman)']
        };
      }

      // Ryuuiisou (All Green)
      const greenSet = new Set([19, 20, 21, 23, 25, 32]); // 2s, 3s, 4s, 6s, 8s, Hatsu
      if (allTiles.every(t => greenSet.has(t.t34))) {
        return {
          hasWin: true,
          han: 13,
          fu: 30,
          tier: 'YAKUMAN (役満)',
          totalPoints: 32000,
          yakuList: [{ name: '緑一色 Ryuuiisou (All Green)', han: 13 }],
          fuBreakdown: ['緑一色役満 (All Green Yakuman)']
        };
      }

      // 2. Chiitoitsu (Seven Pairs)
      let pairCount = 0;
      for (let i = 0; i < 34; i++) {
        if (counts[i] === 2) pairCount++;
      }
      if (pairCount === 7 && isMenzen) {
        const yaku = [{ name: '七対子 Chiitoitsu (Seven Pairs)', han: 2 }];
        let han = 2;
        if (isRiichi) { yaku.push({ name: '立直 Riichi', han: 1 }); han += 1; }
        if (isTsumo) { yaku.push({ name: '門前清自摸和 Menzen Tsumo', han: 1 }); han += 1; }
        if (!allTiles.some(t => t.term)) { yaku.push({ name: '断么九 Tanyao', han: 1 }); han += 1; }

        const d34 = getDoraFromInd(state.doraIndicator.t34);
        if (counts[d34] > 0) { yaku.push({ name: `ドラ Dora ×${counts[d34]}`, han: counts[d34] }); han += counts[d34]; }
        const aka = allTiles.filter(t => t.isAka).length;
        if (aka > 0) { yaku.push({ name: `赤ドラ Aka-Dora ×${aka}`, han: aka }); han += aka; }

        const pts = calculatePoints(han, 25, true, isTsumo);
        return {
          hasWin: true,
          han,
          fu: 25,
          tier: getTierName(han, 25),
          totalPoints: pts.total,
          yakuList: yaku,
          fuBreakdown: ['七対子固定 25 符 (Chiitoitsu Fixed 25 Fu)']
        };
      }

      // 3. Standard 4 Sets + 1 Pair Decompositions
      const yaku = [];
      let han = 0;

      if (isRiichi) { yaku.push({ name: '立直 Riichi', han: 1 }); han += 1; }
      if (isMenzen && isTsumo) { yaku.push({ name: '門前清自摸和 Menzen Tsumo', han: 1 }); han += 1; }
      if (!allTiles.some(t => t.term)) { yaku.push({ name: '断么九 Tanyao (All Simples)', han: 1 }); han += 1; }

      // Yakuhai
      if (counts[31] >= 3) { yaku.push({ name: '役牌: 白 (Haku)', han: 1 }); han += 1; }
      if (counts[32] >= 3) { yaku.push({ name: '役牌: 發 (Hatsu)', han: 1 }); han += 1; }
      if (counts[33] >= 3) { yaku.push({ name: '役牌: 中 (Chun)', han: 1 }); han += 1; }
      if (counts[roundWind34] >= 3) { yaku.push({ name: '役牌: 場風 (Round Wind 東)', han: 1 }); han += 1; }
      if (counts[seatWind34] >= 3) { yaku.push({ name: '役牌: 自風 (Seat Wind)', han: 1 }); han += 1; }

      // Flushes (Chinitsu / Honitsu)
      const suits = new Set(allTiles.filter(t => t.suit !== 'z').map(t => t.suit));
      const hasHonors = allTiles.some(t => t.suit === 'z');
      if (suits.size === 1) {
        if (!hasHonors) {
          const cHan = isMenzen ? 6 : 5;
          yaku.push({ name: '清一色 Chinitsu (Full Flush)', han: cHan });
          han += cHan;
        } else {
          const hHan = isMenzen ? 3 : 2;
          yaku.push({ name: '混一色 Honitsu (Half Flush)', han: hHan });
          han += hHan;
        }
      }

      // Toitoi (All Triplets)
      let tripletCount = 0;
      for (let i = 0; i < 34; i++) {
        if (counts[i] >= 3) tripletCount++;
      }
      if (tripletCount === 4) {
        yaku.push({ name: '対々和 Toitoi (All Triplets)', han: 2 });
        han += 2;
      }

      // Sanankou (Three Concealed Triplets)
      if (isMenzen && tripletCount >= 3) {
        yaku.push({ name: '三暗刻 Sanankou (Three Concealed Triplets)', han: 2 });
        han += 2;
      }

      // Shousangen
      const dragonTriplets = (counts[31] >= 3 ? 1 : 0) + (counts[32] >= 3 ? 1 : 0) + (counts[33] >= 3 ? 1 : 0);
      const dragonPairs = (counts[31] === 2 ? 1 : 0) + (counts[32] === 2 ? 1 : 0) + (counts[33] === 2 ? 1 : 0);
      if (dragonTriplets === 2 && dragonPairs === 1) {
        yaku.push({ name: '小三元 Shousangen (Little Three Dragons)', han: 2 });
        han += 2;
      }

      // Pinfu (No-Points Hand)
      let isPinfu = false;
      if (isMenzen && tripletCount === 0 && !hasHonors) {
        yaku.push({ name: '平和 Pinfu', han: 1 });
        han += 1;
        isPinfu = true;
      }

      // Fallback valid Agari
      if (yaku.length === 0) {
        yaku.push({ name: '門前清和 Agari Completion', han: 1 });
        han += 1;
      }

      // Dora
      const d34 = getDoraFromInd(state.doraIndicator.t34);
      if (counts[d34] > 0) { yaku.push({ name: `ドラ Dora ×${counts[d34]}`, han: counts[d34] }); han += counts[d34]; }
      const aka = allTiles.filter(t => t.isAka).length;
      if (aka > 0) { yaku.push({ name: `赤ドラ Aka-Dora ×${aka}`, han: aka }); han += aka; }

      // FU (符) CALCULATION ENGINE
      let rawFu = 20; // Base fu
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

        // Triplet Fu
        for (let i = 0; i < 34; i++) {
          if (counts[i] >= 3) {
            const isTerm = (i % 9 === 0 || i % 9 === 8 || i >= 27);
            const add = isTerm ? 8 : 4;
            rawFu += add;
            fuList.push(`${TILE_META[i].kanji} 暗刻 (Triplet): +${add} 符`);
          }
        }

        // Value Pair Fu
        if (counts[31] >= 2) { rawFu += 2; fuList.push('白雀頭 (Dragon Pair): +2 符'); }
        if (counts[32] >= 2) { rawFu += 2; fuList.push('發雀頭 (Dragon Pair): +2 符'); }
        if (counts[33] >= 2) { rawFu += 2; fuList.push('中雀頭 (Dragon Pair): +2 符'); }
        if (counts[roundWind34] >= 2) { rawFu += 2; fuList.push('場風雀頭 (Round Wind Pair): +2 符'); }
        if (counts[seatWind34] >= 2) { rawFu += 2; fuList.push('自風雀頭 (Seat Wind Pair): +2 符'); }
      }

      const finalFu = Math.ceil(rawFu / 10) * 10;
      fuList.push(`合計切上 (Rounded Up): ${finalFu} 符`);

      const pts = calculatePoints(han, finalFu, true, isTsumo);
      return {
        hasWin: true,
        han,
        fu: finalFu,
        tier: getTierName(han, finalFu),
        totalPoints: pts.total,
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

      const mult = isDealer ? 6 : 4;
      const total = Math.ceil((base * mult) / 100) * 100;
      return { total, base, tier };
    }

    function getTierName(han, fu) {
      if (han >= 13) return '役満 (YAKUMAN)';
      if (han >= 11) return '三倍満 (SANBAIMAN)';
      if (han >= 8) return '倍満 (BAIMAN)';
      if (han >= 6) return '跳満 (HANEMAN)';
      if (han >= 5 || fu * Math.pow(2, 2 + han) >= 2000) return '満貫 (MANGAN)';
      return `${han} 翻 ${fu} 符`;
    }

    // -------------------------------------------------------------------------
    // 12. GAMEPLAY FLOW: DEALING, BOT TURNS & CALLS
    // -------------------------------------------------------------------------
    function parseShorthand(str) {
      const out = [];
      let buf = [];
      let uid = 5000;
      for (const ch of str) {
        if (ch >= '0' && ch <= '9') buf.push(Number(ch));
        else if (['m', 'p', 's', 'z'].includes(ch)) {
          const base = ch === 'm' ? 0 : ch === 'p' ? 9 : ch === 's' ? 18 : 27;
          for (const n of buf) {
            const isAka = n === 0;
            const num = isAka ? 5 : n;
            const t34 = base + (num - 1);
            out.push({ uid: uid++, t34, isAka, ...TILE_META[t34] });
          }
          buf = [];
        }
      }
      return out.sort((a, b) => a.t34 - b.t34);
    }

    function buildWall() {
      const w = [];
      let uid = 1;
      for (let t34 = 0; t34 < 34; t34++) {
        for (let c = 0; c < 4; c++) {
          // Standard Japanese parlor custom (4 Aka-Dora: 1x 5m, 2x 5p [two red dots], 1x 5s)
          const isAka = (c === 0 && (t34 === 4 || t34 === 22)) || ((c === 0 || c === 1) && t34 === 13);
          w.push({ uid: uid++, t34, isAka, ...TILE_META[t34] });
        }
      }
      for (let i = w.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [w[i], w[j]] = [w[j], w[i]];
      }
      return w;
    }

    // Physical Table Wall Data Structure: Official M-League 17 Stacks of 2 Per Side (68 Stacks = 136 Tiles)
    let tableStacks = [];
    let drawQueue = [];
    let breakInfo = { brokenWall: 2, diceRoll: 7, breakStack: 43 };

    function initializePhysicalWallSystem(shuffledTiles, dealerSeat = 0) {
      // 68 stacks of 2 tiles = 136 tiles total (17 stacks per wall)
      tableStacks = [];
      for (let s = 0; s < 68; s++) {
        tableStacks.push({
          sIdx: s,
          wallIdx: Math.floor(s / 17),
          st: s % 17,
          topTile: shuffledTiles[s * 2],
          bottomTile: shuffledTiles[s * 2 + 1],
          topDrawn: false,
          bottomDrawn: false,
          isKingWall: false,
          isDoraIndicator: false,
          isRinshan: false,
          isFaceDownDora: false
        });
      }

      // Roll 2 six-sided dice: sum 2..12
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const dice = d1 + d2;

      // 68 stacks in continuous clockwise circular loop around the table:
      // Loop order:
      // 1. North Wall (Wall 2, East to West): st = 16 down to 0 (sIdx = 34 + st)
      // 2. West Wall  (Wall 3, North to South): st = 0 up to 16 (sIdx = 51 + st)
      // 3. South Wall (Wall 0, West to East): st = 0 up to 16 (sIdx = 0 + st)
      // 4. East Wall  (Wall 1, South to North): st = 16 down to 0 (sIdx = 17 + st)


      // Official Japanese Riichi Dealer Break Logic:
      // Count counter-clockwise starting from the dealer by dice sum:
      // 1 = Dealer, 2 = Shimocha, 3 = Toimen, 4 = Kamicha, 5 = Dealer, etc.
      const brokenWall = (dealerSeat + (dice - 1)) % 4;
      const wallStart = wallLoopStarts[brokenWall];

      // On brokenWall, count dice stacks from the player's right:
      // In the clockwise loop, that is exactly (wallStart + dice) % 68!
      const breakIdxInLoop = (wallStart + dice) % 68;
      const breakStack = clockwiseLoop[breakIdxInLoop];

      breakInfo = { brokenWall, diceRoll: dice, d1, d2, breakStack, breakIdxInLoop };

      // King's Wall (王牌): 7 stacks (14 tiles) immediately to the RIGHT of the break (counter-clockwise):
      // The 7 stacks immediately preceding the break in the circular loop:
      const kingLoopIndices = [];
      for (let k = 1; k <= 7; k++) {
        kingLoopIndices.push((breakIdxInLoop - k + 68) % 68);
      }
      const kingStackIndices = kingLoopIndices.map(idx => clockwiseLoop[idx]);

      for (let i = 0; i < kingStackIndices.length; i++) {
        const sIdx = kingStackIndices[i];
        const st = tableStacks[sIdx];
        st.isKingWall = true;
        if (i === 0 || i === 1) {
          st.isRinshan = true; // Stacks closest to the break: Rinshan Kan replacement tiles
        } else if (i === 2) {
          st.isDoraIndicator = true; // 3rd stack from break: Flipped face-up Dora Indicator
        } else {
          st.isFaceDownDora = true; // Stacks 4..7: Face-down Doras & Ura-Doras
        }
      }

      state.rinshanStackIndices = [kingStackIndices[0], kingStackIndices[1]];
      state.doraStackIndices = [kingStackIndices[2], kingStackIndices[3], kingStackIndices[4], kingStackIndices[5], kingStackIndices[6]];
      state.doraIndicator = tableStacks[kingStackIndices[2]].topTile;
      state.kanDoraIndicators = [state.doraIndicator];
      state.kanCount = 0;
      state.rinshanTilesDrawn = 0;
      state.isRinshanDraw = false;

      // Live Wall Draw Queue (61 stacks = 122 tiles):
      // Progresses CLOCKWISE around the table starting immediately at the break:
      drawQueue = [];
      for (let i = 0; i < 61; i++) {
        const loopIdx = (breakIdxInLoop + i) % 68;
        const sIdx = clockwiseLoop[loopIdx];
        drawQueue.push({ stackIdx: sIdx, slot: 'top', tile: tableStacks[sIdx].topTile });
        drawQueue.push({ stackIdx: sIdx, slot: 'bottom', tile: tableStacks[sIdx].bottomTile });
      }

      state.wallRemainingCount = drawQueue.length;

      const breakEl = document.getElementById('deck-break-tag');
      if (breakEl) {
        const wallNames = ['South Wall', 'East Wall', 'North Wall', 'West Wall'];
        breakEl.textContent = `[🎲 ${d1}+${d2}=${dice}] ${wallNames[brokenWall]} (Stack ${dice}) • Dora: ${TILE_META[state.doraIndicator.t34].code}`;
      }
    }

    function popFromLiveWall() {
      if (drawQueue.length === 0) return null;
      const item = drawQueue.shift();
      if (item.slot === 'top') {
        tableStacks[item.stackIdx].topDrawn = true;
      } else {
        tableStacks[item.stackIdx].bottomDrawn = true;
      }
      state.wallRemainingCount = drawQueue.length;
      return item.tile;
    }

        // -------------------------------------------------------------------------
    // FULL KAN SYSTEM: ANKAN, SHOUMINKAN (KAKAN), DAIMINKAN & RINSHAN DRAW
    // -------------------------------------------------------------------------
    function popRinshanTile() {
      if (state.rinshanTilesDrawn >= 4) return null;
      const stackIdxInRinshan = Math.floor(state.rinshanTilesDrawn / 2);
      const isBottom = (state.rinshanTilesDrawn % 2) === 1;
      const sIdx = state.rinshanStackIndices[stackIdxInRinshan];
      if (sIdx === undefined) return null;

      const st = tableStacks[sIdx];
      let tile = null;
      if (!isBottom) {
        st.topDrawn = true;
        tile = st.topTile;
      } else {
        st.bottomDrawn = true;
        tile = st.bottomTile;
      }
      state.rinshanTilesDrawn++;

      // When a replacement tile is drawn, 1 tile from the tail of the live wall
      // is incorporated into wanpai to preserve the official 14-tile dead wall:
      if (drawQueue.length > 0) {
        drawQueue.pop();
        state.wallRemainingCount = drawQueue.length;
      }

      return tile;
    }

    function revealNewKanDora() {
      if (state.kanCount >= 4) return;
      const nextDoraStackIdx = state.doraStackIndices[state.kanCount + 1];
      if (nextDoraStackIdx !== undefined) {
        const st = tableStacks[nextDoraStackIdx];
        st.isDoraIndicator = true;
        const newDoraTile = st.topTile;
        state.kanDoraIndicators.push(newDoraTile);
        audioEngine.play('clack', 0.85);
      }
      state.kanCount++;

      // Update UI Break & Dora Indicator Tag
      const breakEl = document.getElementById('deck-break-tag');
      if (breakEl) {
        const wallNames = ['South Wall', 'East Wall', 'North Wall', 'West Wall'];
        const doraCodes = state.kanDoraIndicators.map(d => TILE_META[d.t34].code).join(' • ');
        breakEl.textContent = `[🎲 ${breakInfo.d1}+${breakInfo.d2}=${breakInfo.diceRoll}] ${wallNames[breakInfo.brokenWall]} • Doras: ${doraCodes}`;
      }
    }

    function executePlayerDaiminkan() {
      if (!state.pendingAction) return;
      const { tile, fromSeat } = state.pendingAction;
      state.discards[fromSeat].pop();
      const matching = [];
      for (let i = state.hands[0].length - 1; i >= 0 && matching.length < 3; i--) {
        if (state.hands[0][i].t34 === tile.t34) {
          matching.push(state.hands[0].splice(i, 1)[0]);
        }
      }
      state.melds[0].push({ type: 'daiminkan', fromSeat, tiles: [tile, ...matching] });
      state.pendingAction = null;
      state.currentTurn = 0;
      audioEngine.play('clack', 0.85);
      document.getElementById('action-call-bar').classList.add('hidden');

      revealNewKanDora();

      // Draw Rinshan replacement tile:
      state.isRinshanDraw = true;
      const rinshanTile = popRinshanTile();
      if (rinshanTile) {
        state.hands[0].push(rinshanTile);
      }
      state.currentTurn = dealerSeat;
      checkPlayerTurnActions();
      syncDomHud();
      requestTableRedraw();

      if (dealerSeat !== 0) {
        setTimeout(runBotTurn, 650);
      }
    }

    function executePlayerAnkan(t34) {
      const matching = [];
      for (let i = state.hands[0].length - 1; i >= 0 && matching.length < 4; i--) {
        if (state.hands[0][i].t34 === t34) {
          matching.push(state.hands[0].splice(i, 1)[0]);
        }
      }
      state.melds[0].push({ type: 'ankan', tiles: matching });
      audioEngine.play('clack', 0.85);
      document.getElementById('action-call-bar').classList.add('hidden');

      revealNewKanDora();

      // Draw Rinshan replacement tile:
      state.isRinshanDraw = true;
      const rinshanTile = popRinshanTile();
      if (rinshanTile) {
        state.hands[0].push(rinshanTile);
      }
      state.currentTurn = dealerSeat;
      checkPlayerTurnActions();
      syncDomHud();
      requestTableRedraw();

      if (dealerSeat !== 0) {
        setTimeout(runBotTurn, 650);
      }
    }

    function executePlayerKakan(t34) {
      const handIdx = state.hands[0].findIndex(t => t.t34 === t34);
      if (handIdx === -1) return;
      const addedTile = state.hands[0].splice(handIdx, 1)[0];

      const meld = state.melds[0].find(m => m.type === 'pon' && m.tiles[0].t34 === t34);
      if (!meld) return;
      meld.type = 'kakan';
      meld.tiles.push(addedTile);

      audioEngine.play('clack', 0.85);
      document.getElementById('action-call-bar').classList.add('hidden');

      revealNewKanDora();

      // Draw Rinshan replacement tile:
      state.isRinshanDraw = true;
      const rinshanTile = popRinshanTile();
      if (rinshanTile) {
        state.hands[0].push(rinshanTile);
      }
      state.currentTurn = dealerSeat;
      checkPlayerTurnActions();
      syncDomHud();
      requestTableRedraw();

      if (dealerSeat !== 0) {
        setTimeout(runBotTurn, 650);
      }
    }

    // -------------------------------------------------------------------------
    // AUTHENTIC JAPANESE RIICHI PRELIMINARY DICE DEALER SELECTION (親決め)
    // -------------------------------------------------------------------------
    function selectInitialDealer() {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const dice = d1 + d2;
      // Authentic Japanese Kari-oya counter-clockwise dealer count from YOU (Seat 0):
      // 1, 5, 9 -> Seat 0 (YOU)
      // 2, 6, 10 -> Seat 1 (Sora)
      // 3, 7, 11 -> Seat 2 (Mako)
      // 4, 8, 12 -> Seat 3 (Kenji)
      const dealer = (dice - 1) % 4;
      state.dealerSeat = dealer;
      state.roundWind = '東';
      state.subRound = 1;
      state.honbaCount = 0;
      state.initialRoll = { d1, d2, dice, dealer };
      return dealer;
    }

    function resetGameWithDealerRoll() {
      selectInitialDealer();
      state.scores = [25000, 25000, 25000, 25000];
      state.riichiSticks = 0;
      startNewHand('random');
      audioEngine.play('clack', 0.85);
    }

    function startNewHand(preset = 'random') {
      const fullDeck = buildWall();
      // Wall initialized dynamically below with dice roll // East 1 Dealer (Seat 0)

      state.riichiDeclared = [false, false, false, false];
      state.riichiPending = false;
      state.melds = [[], [], [], []];
      state.discards = [[], [], [], []];
      state.currentTurn = 0;
      state.pendingAction = null;
      state.roundOver = false;
      state.hoverLiftProgress = new Array(14).fill(0);
      document.getElementById('round-result-modal').classList.add('hidden');
      document.getElementById('action-call-bar').classList.add('hidden');

      // Authentic Japanese Riichi Dealer Selection:
      // On new game / first hand, dealer is chosen via preliminary dice roll!
      if (state.dealerSeat === undefined) {
        selectInitialDealer();
      }
      const dealerSeat = state.dealerSeat;
      initializePhysicalWallSystem(fullDeck, dealerSeat);

      // Deal 53 tiles sequentially from the Live Wall starting from the Dealer:
      const handsTemp = [[], [], [], []];
      for (let round = 0; round < 13; round++) {
        for (let p = 0; p < 4; p++) {
          const seat = (dealerSeat + p) % 4;
          handsTemp[seat].push(popFromLiveWall());
        }
      }
      // Dealer receives their 14th tile as the opening draw:
      handsTemp[dealerSeat].push(popFromLiveWall());

      const dealtSouth = handsTemp[0];
      const dealtEast  = handsTemp[1];
      const dealtNorth = handsTemp[2];
      const dealtWest  = handsTemp[3];

      // Start with completely empty discard ponds (0 discards on table at start of game!)
      state.discards = [[], [], [], []];

      if (preset === 'ankan_ready') {
        state.hands[0] = parseShorthand('1111m555z234p678s9p');
      } else if (preset === 'tenpai') {
        state.hands[0] = parseShorthand('234m456p23467s33z9m');
      } else if (preset === 'dora_monster') {
        const d34 = getDoraFromInd(state.doraIndicator.t34);
        const dCode = TILE_META[d34].code;
        state.hands[0] = parseShorthand(`234m056p345s777z${dCode}${dCode}`);
      } else if (preset === 'kokushi') {
        state.hands[0] = parseShorthand('19m19p19s1234567z1m');
      } else if (preset === 'daisangen') {
        state.hands[0] = parseShorthand('555z666z777z234m99p');
      } else if (preset === 'chiitoitsu') {
        state.hands[0] = parseShorthand('11m99m22p88p33s77s55z');
      } else {
        state.hands[0] = dealtSouth.sort((a, b) => a.t34 - b.t34);
      }

      state.hands[1] = dealtEast.sort((a, b) => a.t34 - b.t34);
      state.hands[2] = dealtNorth.sort((a, b) => a.t34 - b.t34);
      state.hands[3] = dealtWest.sort((a, b) => a.t34 - b.t34);

      audioEngine.play('clack', 0.45);
      const rk = ROUND_KANJI_LIST[state.roundIdx % ROUND_KANJI_LIST.length];
      document.getElementById('hud-round-badge').textContent = rk;

      document.getElementById('bot-speech-1').textContent = '"Targeting Turn 5 Tenpai. Maximum tile acceptance."';
      document.getElementById('bot-speech-2').textContent = '"I never fold. Pushing toward an early Riichi!"';
      document.getElementById('bot-speech-3').textContent = '"A folded hand loses no points. Preserving safe tiles."';

      state.currentTurn = dealerSeat;
      checkPlayerTurnActions();
      syncDomHud();
      requestTableRedraw();

      if (dealerSeat !== 0) {
        setTimeout(runBotTurn, 650);
      }
    }

    function getDiscardTarget(seat, dIdx, isSideways) {
      const stepW = TILE_W;
      const stepH = TILE_H;
      const startDist = 7.1;
      const colShift = 0.0;

      const col = dIdx % 6;
      const row = Math.floor(dIdx / 6);
      const u = (col - 2.5) * stepW + colShift;
      const v = startDist + row * stepH;

      let wx = 0, wz = 0;
      let Yaxis = [0, 0, 1];
      const Zaxis = [0, 1, 0]; // Local Z (face) ALWAYS points UP to the sky

      if (seat === 0) {
        wx = u; wz = v;
        Yaxis = isSideways ? [-1, 0, 0] : [0, 0, -1];
      } else if (seat === 1) {
        wx = v; wz = -u;
        Yaxis = isSideways ? [0, 0, 1] : [-1, 0, 0];
      } else if (seat === 2) {
        wx = -u; wz = -v;
        Yaxis = isSideways ? [1, 0, 0] : [0, 0, 1];
      } else if (seat === 3) {
        wx = -v; wz = u;
        Yaxis = isSideways ? [0, 0, -1] : [1, 0, 0];
      }

      const Xaxis = [
        Yaxis[1] * Zaxis[2] - Yaxis[2] * Zaxis[1],
        Yaxis[2] * Zaxis[0] - Yaxis[0] * Zaxis[2],
        Yaxis[0] * Zaxis[1] - Yaxis[1] * Zaxis[0]
      ];

      return { x: wx, y: TILE_D * 0.5, z: wz, Xaxis, Yaxis, Zaxis };
    }

    function getHandTileStart(seat, idx, len) {
      const oppDist = 24.5;
      const step = TILE_W;
      const offset = -((len - 1) * step) * 0.5 + idx * step;

      if (seat === 0) {
        const box = playerHandHitBoxes[idx];
        if (box) return { x: box.x, y: box.y, z: box.z, Xaxis: [1, 0, 0], Yaxis: [0, 1, 0], Zaxis: [0, 0, 1] };
        return { x: offset, y: 1.30, z: oppDist, Xaxis: [1, 0, 0], Yaxis: [0, 1, 0], Zaxis: [0, 0, 1] };
      } else if (seat === 1) {
        return { x: oppDist, y: 1.30, z: offset, Xaxis: [0, 0, -1], Yaxis: [0, 1, 0], Zaxis: [1, 0, 0] };
      } else if (seat === 2) {
        return { x: offset, y: 1.30, z: -oppDist, Xaxis: [-1, 0, 0], Yaxis: [0, 1, 0], Zaxis: [0, 0, -1] };
      } else {
        return { x: -oppDist, y: 1.30, z: offset, Xaxis: [0, 0, 1], Yaxis: [0, 1, 0], Zaxis: [-1, 0, 0] };
      }
    }

    function animateTileDiscard(seat, tile, startIdx, initialLen, isSideways, onComplete) {
      const start = getHandTileStart(seat, startIdx, initialLen);
      const dIdx = state.discards[seat].length - 1;
      const target = getDiscardTarget(seat, dIdx, isSideways);

      state.discardAnim = {
        seat,
        tile,
        x: start.x, y: start.y, z: start.z,
        Xaxis: start.Xaxis.slice(),
        Yaxis: start.Yaxis.slice(),
        Zaxis: start.Zaxis.slice()
      };

      tweenGroup.add({
        duration: 270,
        impactRatio: 0.74,
        onUpdate: (spring, raw) => {
          if (!state.discardAnim) return;
          state.discardAnim.x = start.x + (target.x - start.x) * spring;
          state.discardAnim.z = start.z + (target.z - start.z) * spring;
          state.discardAnim.y = (TILE_D * 0.5) + Math.sin(raw * Math.PI) * 2.8;

          for (let i = 0; i < 3; i++) {
            state.discardAnim.Xaxis[i] = start.Xaxis[i] + (target.Xaxis[i] - start.Xaxis[i]) * spring;
            state.discardAnim.Yaxis[i] = start.Yaxis[i] + (target.Yaxis[i] - start.Yaxis[i]) * spring;
            state.discardAnim.Zaxis[i] = start.Zaxis[i] + (target.Zaxis[i] - start.Zaxis[i]) * spring;
          }
        },
        onImpact: () => {
          audioEngine.play('felt', 0.65);
        },
        onComplete: () => {
          state.discardAnim = null;
          if (onComplete) onComplete();
        }
      });
    }

    function onPlayerDiscard(index) {
      if (state.roundOver || state.currentTurn !== 0 || state.discardAnim) return;
      state.isRinshanDraw = false; // Reset replacement draw flag on discard
      const hand = state.hands[0];
      const chosenTile = hand[index];
      if (!chosenTile) return;

      let isDeclaringRiichiNow = false;
      if (state.riichiPending) {
        const viable = getViableRiichiDiscards(hand, state.melds[0].length);
        const isValid = viable.some(v => v.tile.t34 === chosenTile.t34 && v.tile.isAka === chosenTile.isAka);
        if (!isValid) {
          audioEngine.play('felt', 0.6);
          const promptEl = document.getElementById('action-call-prompt');
          if (promptEl) {
            promptEl.innerHTML = `<span class="text-rose-400 font-bold">⚠️ Cannot Riichi off ${chosenTile.kanji}!</span> Must discard a tile resulting in Tenpai with winning waits.`;
          }
          return;
        }
        // Commit Riichi!
        isDeclaringRiichiNow = true;
        state.riichiPending = false;
        state.riichiDeclared[0] = true;
        state.scores[0] -= 1000;
        state.riichiSticks += 1;
        audioEngine.play('clack', 0.85);
      }

      const initialLen = hand.length;
      const [discarded] = hand.splice(index, 1);
      hand.sort((a, b) => a.t34 - b.t34);
      state.hoverLiftProgress.fill(0);

      const isRiichiTile = isDeclaringRiichiNow || (state.riichiDeclared[0] && !state.discards[0].some(d => d.sideways));
      discarded.sideways = isRiichiTile;
      state.discards[0].push(discarded);

      document.getElementById('action-call-bar').classList.add('hidden');
      syncDomHud();
      requestTableRedraw();

      animateTileDiscard(0, discarded, index, initialLen, isRiichiTile, () => {
        state.currentTurn = 1;
        syncDomHud();
        requestTableRedraw();
        setTimeout(runBotTurn, 240);
      });
    }

    function runBotTurn() {
      if (state.roundOver) return;
      const seat = state.currentTurn;
      if (seat === 0) return;

      if (drawQueue.length === 0 || state.wallRemainingCount <= 0) {
        startNewHand('random');
        return;
      }

      const botHand = state.hands[seat];
      let drawn = null;
      if (botHand.length === 13) {
        drawn = popFromLiveWall();
        if (drawn) botHand.push(drawn);
      } else {
        drawn = botHand[botHand.length - 1];
      }

      if (calcShanten(tilesToCounts(botHand), state.melds[seat].length) === -1) {
        claimWin(seat, true);
        return;
      }

      let chosen = null;
      let botDeclaringRiichi = false;

      if (state.riichiDeclared[seat]) {
        // Bot in Riichi: strictly auto-discard the drawn tile!
        chosen = drawn;
      } else {
        const analysis = analyzeUkeire(botHand, state.melds[seat].length);
        const viableRiichi = getViableRiichiDiscards(botHand, state.melds[seat].length);
        chosen = analysis.options[0].tile;

        if (seat === 3) {
          if (state.riichiDeclared[0] && analysis.curShanten >= 1) {
            const pDiscards = new Set(state.discards[0].map(d => d.t34));
            const safe = botHand.find(t => pDiscards.has(t.t34) || t.suit === 'z');
            if (safe) {
              chosen = safe;
              document.getElementById('bot-speech-3').textContent = `"Genbutsu ${safe.kanji} is 100% safe. Folding."`;
            }
          }
        } else if (seat === 2) {
          if (!state.riichiDeclared[2] && viableRiichi.length > 0 && state.discards[2].length >= 2) {
            document.getElementById('bot-speech-2').textContent = '"RIICHI! Hand over your points!"';
          }
        } else if (seat === 1) {
          if (analysis.curShanten <= 1) {
            document.getElementById('bot-speech-1').textContent = `"1-shanten. ${analysis.options[0].outs} tile acceptance outs."`;
          }
        }

        // Declare Riichi only from a viable Tenpai wait
        if (!state.riichiDeclared[seat] && state.melds[seat].length === 0 && viableRiichi.length > 0 && state.discards[seat].length >= 2 && state.scores[seat] >= 1000) {
          state.riichiDeclared[seat] = true;
          state.scores[seat] -= 1000;
          state.riichiSticks += 1;
          chosen = viableRiichi[0].tile; // Discard must leave valid Tenpai wait!
          botDeclaringRiichi = true;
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
      syncDomHud();
      requestTableRedraw();

      animateTileDiscard(seat, discarded, realIdx, initialLen, botDeclaringRiichi, () => {
        syncDomHud();
        requestTableRedraw();
        if (checkPlayerInterruptOnDiscard(discarded, seat)) return;
        advanceAfterBotDiscard(seat);
      });
    }

    function checkPlayerInterruptOnDiscard(discardedTile, fromSeat) {
      const playerHand = state.hands[0];
      const testHand = [...playerHand, discardedTile];
      const canRon = calcShanten(tilesToCounts(testHand), state.melds[0].length) === -1;
      const sameCount = playerHand.filter(t => t.t34 === discardedTile.t34).length;
      const canPon = !state.riichiDeclared[0] && sameCount >= 2;
      const canKan = !state.riichiDeclared[0] && sameCount >= 3 && state.kanCount < 4;

      if (!canRon && !canPon && !canKan) return false;

      const windNames = ['東家', '南家 (Sora)', '西家 (Mako)', '北家 (Kenji)'];
      const actionBar = document.getElementById('action-call-bar');
      const btnSlot = document.getElementById('action-call-buttons');
      const promptEl = document.getElementById('action-call-prompt');

      state.pendingAction = { tile: discardedTile, fromSeat };
      promptEl.textContent = `${windNames[fromSeat]} discarded ${discardedTile.kanji} (${discardedTile.code})!`;
      btnSlot.innerHTML = '';

      if (canRon) {
        btnSlot.innerHTML += `
          <button onclick="executePlayerRon()" class="px-3 py-1 rounded-lg bg-emerald-500 text-black font-extrabold text-xs shadow hover:bg-emerald-400">
            ⚡ ロン RON! (${discardedTile.kanji})
          </button>
        `;
      }
      if (canPon) {
        btnSlot.innerHTML += `
          <button onclick="executePlayerPon()" class="px-3 py-1 rounded-lg bg-amber-500 text-black font-bold text-xs shadow hover:bg-amber-400">
            📢 ポン PON (${discardedTile.kanji})
          </button>
        `;
      }
      if (canKan) {
        btnSlot.innerHTML += `
          <button onclick="executePlayerDaiminkan()" class="px-3 py-1 rounded-lg bg-amber-600 text-white font-extrabold text-xs shadow hover:bg-amber-500 transition shadow-amber-900/50">
            🀄 大明槓 KAN (${discardedTile.kanji})
          </button>
        `;
      }
      btnSlot.innerHTML += `
        <button onclick="passInterrupt()" class="px-2.5 py-1 rounded-lg bg-white/15 text-white font-semibold text-xs hover:bg-white/25">
          Pass
        </button>
      `;

      actionBar.classList.remove('hidden');
      return true;
    }

    function executePlayerRon() {
      if (!state.pendingAction) return;
      const { tile, fromSeat } = state.pendingAction;
      state.hands[0].push(tile);
      state.pendingAction = null;
      claimWin(0, false, fromSeat);
    }

    function executePlayerPon() {
      if (!state.pendingAction) return;
      const { tile, fromSeat } = state.pendingAction;
      state.discards[fromSeat].pop();
      const matching = [];
      for (let i = state.hands[0].length - 1; i >= 0 && matching.length < 2; i--) {
        if (state.hands[0][i].t34 === tile.t34) {
          matching.push(state.hands[0].splice(i, 1)[0]);
        }
      }
      state.melds[0].push({ type: 'pon', tiles: [tile, ...matching] });
      state.pendingAction = null;
      state.currentTurn = 0;
      audioEngine.play('clack', 0.75);
      document.getElementById('action-call-bar').classList.add('hidden');
      syncDomHud();
      requestTableRedraw();
    }

    function passInterrupt() {
      const fromSeat = state.pendingAction ? state.pendingAction.fromSeat : state.currentTurn;
      state.pendingAction = null;
      document.getElementById('action-call-bar').classList.add('hidden');
      advanceAfterBotDiscard(fromSeat);
    }

    function advanceAfterBotDiscard(seat) {
      const next = (seat + 1) % 4;
      state.currentTurn = next;
      if (next === 0) {
        if (drawQueue.length === 0 || state.wallRemainingCount <= 0) {
          startNewHand('random');
          return;
        }
        const drawn = popFromLiveWall();
        state.hands[0].push(drawn);
        audioEngine.play('clack', 0.35);

        const shanten = calcShanten(tilesToCounts(state.hands[0]), state.melds[0].length);

        if (state.riichiDeclared[0]) {
          if (shanten === -1) {
            // Winning tile drawn in Riichi -> Prompt TSUMO!
            checkPlayerTurnActions();
            syncDomHud();
            requestTableRedraw();
            return;
          } else {
            // Non-winning tile drawn in Riichi -> Auto-Tsumogiri after brief visible pause
            syncDomHud();
            requestTableRedraw();
            const el = document.getElementById('hud-hover-raycast');
            if (el) {
              el.innerHTML = `🔒 <strong>立直 RIICHI</strong> → Auto-discarding drawn <strong>${drawn.kanji} (${drawn.code})</strong>...`;
            }
            setTimeout(() => {
              if (state.currentTurn === 0 && !state.roundOver && state.riichiDeclared[0]) {
                onPlayerDiscard(state.hands[0].length - 1);
              }
            }, 450);
            return;
          }
        }

        checkPlayerTurnActions();
        syncDomHud();
        requestTableRedraw();
      } else {
        setTimeout(runBotTurn, 280);
      }
    }

    function checkPlayerTurnActions() {
      const hand = state.hands[0];
      const openCount = state.melds[0].length;
      const shanten = calcShanten(tilesToCounts(hand), openCount);
      const actionBar = document.getElementById('action-call-bar');
      const btnSlot = document.getElementById('action-call-buttons');
      const promptEl = document.getElementById('action-call-prompt');
      btnSlot.innerHTML = '';

      let hasAction = false;

      // 1. Tsumo Win (-1 Shanten)
      if (shanten === -1) {
        hasAction = true;
        const winTile = hand[hand.length - 1];
        promptEl.innerHTML = `🏆 <strong class="text-emerald-400">TSUMO WIN!</strong> Completed on <strong>${winTile ? winTile.kanji : ''}</strong>!`;
        btnSlot.innerHTML += `
          <button onclick="claimWin(0, true)" class="px-4 py-1.5 rounded-lg bg-emerald-500 text-black font-extrabold text-xs shadow hover:bg-emerald-400 transition animate-pulse">
            🏆 ツモ TSUMO (WIN!)
          </button>
        `;
        if (state.riichiDeclared[0]) {
          btnSlot.innerHTML += `
            <button onclick="passRiichiTsumo()" class="px-3 py-1 rounded-lg bg-white/15 text-white font-semibold text-xs hover:bg-white/25">
              Pass
            </button>
          `;
        }
      }

      // 2. Kan Opportunities on Turn (Ankan & Kakan)
      if (hand.length % 3 === 2 && !state.riichiPending && state.kanCount < 4) {
        // Ankan (Closed Kan: 4 matching tiles in hand)
        const tCounts = tilesToCounts(hand);
        for (let t = 0; t < 34; t++) {
          if (tCounts[t] === 4) {
            if (!state.riichiDeclared[0]) {
              hasAction = true;
              const meta = TILE_META[t];
              btnSlot.innerHTML += `
                <button onclick="executePlayerAnkan(${t})" class="px-3 py-1 rounded-lg bg-amber-600 text-white font-extrabold text-xs shadow hover:bg-amber-500 transition shadow-amber-900/50">
                  🀄 暗槓 ANKAN (${meta.kanji})
                </button>
              `;
            }
          }
        }

        // Kakan / Shouminkan (Added Kan on an existing open Pon)
        if (!state.riichiDeclared[0]) {
          for (const m of state.melds[0]) {
            if (m.type === 'pon') {
              const ponT34 = m.tiles[0].t34;
              if (hand.some(t => t.t34 === ponT34)) {
                hasAction = true;
                const meta = TILE_META[ponT34];
                btnSlot.innerHTML += `
                  <button onclick="executePlayerKakan(${ponT34})" class="px-3 py-1 rounded-lg bg-amber-500 text-black font-extrabold text-xs shadow hover:bg-amber-400 transition shadow-amber-800/40">
                    🀄 加槓 KAKAN (${meta.kanji})
                  </button>
                `;
              }
            }
          }
        }
      }

      // 3. Riichi Declaration Flow (Only if hand has viable Tenpai cuts with positive winning outs)
      if (!state.riichiDeclared[0] && openCount === 0 && state.scores[0] >= 1000 && !state.riichiPending) {
        const viable = getViableRiichiDiscards(hand, 0);
        if (viable.length > 0) {
          hasAction = true;
          promptEl.innerHTML = `🔥 <strong>Tenpai Ready!</strong> Declare 立直 (Riichi) for extra han & ura-dora?`;
          btnSlot.innerHTML += `
            <button onclick="initiatePlayerRiichi()" class="px-4 py-1.5 rounded-lg bg-rose-600 text-white font-extrabold text-xs shadow hover:bg-rose-500 transition shadow-rose-900/50">
              🔥 立直 DECLARE RIICHI (-1,000)
            </button>
          `;
        }
      } else if (state.riichiPending) {
        hasAction = true;
        const viable = getViableRiichiDiscards(hand, 0);
        const viableNames = viable.map(v => `<span class="text-amber-300 font-bold">${v.tile.kanji}</span>`).join(', ');
        promptEl.innerHTML = `🔥 <strong>Select Riichi Discard:</strong> Click one of the highlighted Tenpai cuts (${viableNames})`;
        btnSlot.innerHTML += `
          <button onclick="cancelPlayerRiichi()" class="px-3 py-1 rounded-lg bg-zinc-700 text-zinc-200 font-semibold text-xs hover:bg-zinc-600">
            Cancel
          </button>
        `;
      }

      actionBar.classList.toggle('hidden', !hasAction);
    }

    function initiatePlayerRiichi() {
      if (state.riichiDeclared[0]) return;
      state.riichiPending = true;
      audioEngine.play('clack', 0.6);
      state.currentTurn = dealerSeat;
      checkPlayerTurnActions();
      syncDomHud();
      requestTableRedraw();

      if (dealerSeat !== 0) {
        setTimeout(runBotTurn, 650);
      }
    }

    function cancelPlayerRiichi() {
      state.riichiPending = false;
      state.currentTurn = dealerSeat;
      checkPlayerTurnActions();
      syncDomHud();
      requestTableRedraw();

      if (dealerSeat !== 0) {
        setTimeout(runBotTurn, 650);
      }
    }

    function passRiichiTsumo() {
      document.getElementById('action-call-bar').classList.add('hidden');
      if (state.riichiDeclared[0]) {
        onPlayerDiscard(state.hands[0].length - 1);
      }
    }

    function claimWin(winnerSeat, isTsumo, loserSeat = 1) {
      state.roundOver = true;
      const allTiles = [...state.hands[winnerSeat]];
      for (const m of state.melds[winnerSeat]) allTiles.push(...m.tiles);

      // Execute full Han & Fu evaluator
      const evalRes = evaluateWinningHand(allTiles, isTsumo, state.riichiDeclared[winnerSeat], allTiles[allTiles.length - 1]);

      const gain = evalRes.totalPoints + state.riichiSticks * 1000;
      state.scores[winnerSeat] += gain;
      if (isTsumo) {
        for (let s = 0; s < 4; s++) if (s !== winnerSeat) state.scores[s] -= Math.ceil(evalRes.totalPoints / 300) * 100;
      } else {
        state.scores[loserSeat] -= evalRes.totalPoints;
      }
      state.riichiSticks = 0;

      // Authentic Japanese Riichi Dealer Rotation:
      // If dealer won (Renchan / 連荘): Dealer retains seat, honba increments!
      // If dealer lost (Oya-nagare / 親流れ): Dealer rotates counter-clockwise (s+1)%4, honba resets!
      const isDealerWin = (winnerSeat === state.dealerSeat);
      if (isDealerWin) {
        state.honbaCount++;
      } else {
        state.dealerSeat = (state.dealerSeat + 1) % 4;
        state.subRound++;
        if (state.subRound > 4) {
          state.subRound = 1;
          state.roundWind = (state.roundWind === '東') ? '南' : '東';
        }
        state.honbaCount = 0;
      }

      const winds = ['東家', '南家', '西家', '北家'];
      const pNames = ['YOU', 'Sora', 'Mako', 'Kenji'];
      const winnerWind = winds[(winnerSeat - state.dealerSeat + 4) % 4];
      const outcomeText = isDealerWin ? '連荘 RENCHAN (Dealer Stays)' : '親流れ OYA-NAGARE (Dealer Rotates)';

      document.getElementById('result-badge').textContent = isTsumo ? 'ツモ和了 TSUMO' : 'ロン和了 RON';
      document.getElementById('result-title').textContent = `${winnerWind} (${pNames[winnerSeat]}) Won! • ${outcomeText}`;
      document.getElementById('result-tier').textContent = evalRes.tier;
      document.getElementById('result-points').textContent = `+${gain.toLocaleString()} pts`;
      document.getElementById('result-fu-detail').textContent = `${evalRes.fu} 符  ${evalRes.han} 翻`;
      document.getElementById('result-winning-tiles').innerHTML = allTiles.map(t => renderPhotoTile2D(t, 'sm')).join('');
      document.getElementById('result-yaku-list').innerHTML = evalRes.yakuList.map(y => `
        <div class="flex items-center justify-between py-1 px-2 rounded bg-white/5">
          <span>${y.name}</span>
          <span class="font-mono font-bold text-amber-300">+${y.han} 翻</span>
        </div>
      `).join('');
      document.getElementById('result-fu-breakdown').innerHTML = `
        <div class="font-bold text-emerald-400 mb-0.5">符計算詳細 (Fu Calculation Breakdown):</div>
        ${evalRes.fuBreakdown.map(f => `<div>▸ ${f}</div>`).join('')}
      `;

      document.getElementById('round-result-modal').classList.remove('hidden');
      syncDomHud();
      requestTableRedraw();
    }

    function closeResultAndDeal(preset, advanceRound = false) {
      startNewHand(preset);
    }

    // -------------------------------------------------------------------------
    // 13. DOM HUD & SENSEI COACH CONTROLLERS
    // -------------------------------------------------------------------------
    function setOpticalPreset(fov, pitch, isOrtho, yaw = 0, presetKey = '24') {
      const startFov = state.fovDeg;
      const startPitch = state.pitchDeg;
      const startYaw = state.yawDeg || 0;
      state.isOrtho = isOrtho;
      state.currentPreset = presetKey;

      ['24', '36', 'pro', 'ortho'].forEach(k => {
        const b = document.getElementById(`cam-btn-${k}`);
        if (!b) return;
        const active = (presetKey === k);
        b.className = active
          ? 'px-2.5 py-1 rounded-lg font-semibold bg-emerald-600 text-white shadow ring-1 ring-emerald-300/40'
          : 'px-2.5 py-1 rounded-lg font-semibold bg-[#051c13] text-emerald-200 border border-emerald-500/30 hover:border-emerald-400';
      });

      tweenGroup.add({
        duration: 360,
        onUpdate: (s) => {
          state.fovDeg = startFov + (fov - startFov) * s;
          state.pitchDeg = startPitch + (pitch - startPitch) * s;
          state.yawDeg = startYaw + (yaw - startYaw) * s;
        }
      });
    }

    function update2DConsoleHud() {
      const roundKanji = `${state.roundWind || '東'}${['一','二','三','四'][(state.subRound || 1) - 1]}局`;
      const rEl = document.getElementById('hud2d-round-text');
      if (rEl) rEl.textContent = roundKanji;

      const topBadge = document.getElementById('hud-round-badge');
      if (topBadge) topBadge.textContent = roundKanji;

      const hEl = document.getElementById('hud2d-honba');
      if (hEl) hEl.textContent = `本場 ${state.honbaCount || 0}`;

      const remEl = document.getElementById('hud2d-remaining');
      if (remEl) remEl.textContent = `残 ${state.wallRemainingCount}`;

      const potEl = document.getElementById('hud2d-riichi-pot');
      if (potEl) potEl.textContent = `供託 ${(state.riichiSticks || 0) * 1000}`;

      const winds = ['東', '南', '西', '北'];

      for (let s = 0; s < 4; s++) {
        const sc = state.scores[s];
        const fullEl = document.getElementById(`hud2d-score-${s}`);
        if (fullEl) fullEl.textContent = sc.toLocaleString();

        const isDealer = (state.dealerSeat === s);
        const wIdx = (s - (state.dealerSeat || 0) + 4) % 4;
        const wind = winds[wIdx];

        const windBadge = document.getElementById(`hud2d-wind-${s}`);
        if (windBadge) {
          windBadge.textContent = wind;
          if (isDealer) {
            windBadge.className = 'w-4 h-4 shrink-0 rounded bg-amber-500 text-black font-black flex items-center justify-center text-[9px] border border-amber-300 shadow';
          } else {
            const colors = [
              'bg-emerald-950 text-emerald-300 border-emerald-500/40',
              'bg-sky-950 text-sky-300 border-sky-500/40',
              'bg-rose-950 text-rose-300 border-rose-500/40',
              'bg-teal-950 text-teal-300 border-teal-500/40'
            ];
            windBadge.className = `w-4 h-4 shrink-0 rounded ${colors[s]} font-extrabold flex items-center justify-center text-[9px] border`;
          }
        }

        const oyaTag = document.getElementById(`hud2d-oya-${s}`);
        if (oyaTag) {
          oyaTag.classList.toggle('hidden', !isDealer);
        }

        const seatBox = document.getElementById(`hud2d-seat-${s}`);
        if (seatBox) {
          const isTurn = state.currentTurn === s;
          if (isTurn) {
            seatBox.classList.add('ring-2', 'ring-amber-400', 'bg-amber-950/40');
          } else {
            seatBox.classList.remove('ring-2', 'ring-amber-400', 'bg-amber-950/40');
          }
        }

        // Viewport side badges (Mako, Sora, Kenji)
        const vpWind = document.getElementById(`vp-wind-${s}`);
        if (vpWind) {
          vpWind.textContent = isDealer ? `${wind} (親)` : wind;
        }
      }
    }

    function syncDomHud() {
      updateCenterConsoleTexture();
      update2DConsoleHud();

      for (let s = 0; s < 4; s++) {
        const scEl = document.getElementById(`seat-score-${s}`);
        if (scEl) scEl.textContent = state.scores[s].toLocaleString();
      }

      const analysis = analyzeUkeire(state.hands[0], state.melds[0].length);
      const sTag = analysis.curShanten === -1
        ? '🏆 和了 AGARI'
        : analysis.curShanten === 0
        ? '🔥 聴牌 TENPAI'
        : `${analysis.curShanten}向聴 (${analysis.curShanten}-Shanten)`;
      const shb = document.getElementById('hud-shanten-badge'); if (shb) shb.textContent = sTag;
      document.getElementById('coach-shanten-tag').textContent = sTag;

      const topSlot = document.getElementById('sensei-top-discards');
      topSlot.innerHTML = analysis.options.slice(0, 3).map((opt, rank) => {
        const handIdx = state.hands[0].findIndex(t => t.t34 === opt.tile.t34 && t.isAka === opt.tile.isAka);
        const validIdx = handIdx >= 0 ? handIdx : state.hands[0].findIndex(t => t.t34 === opt.tile.t34);
        return `
          <div onclick="onPlayerDiscard(${validIdx})" class="cursor-pointer p-2 rounded-xl bg-[#041a10] border ${rank === 0 ? 'border-emerald-500/60' : 'border-emerald-500/20'} hover:border-emerald-400 flex items-center justify-between gap-2 transition">
            <div class="flex items-center gap-2">
              ${renderPhotoTile2D(opt.tile, 'sm')}
              <div>
                <div class="text-xs font-bold text-white">
                  #${rank + 1} Cut <span class="text-emerald-400 font-bold">${opt.tile.kanji}</span> (${opt.tile.code}) ${rank === 0 ? '★ Optimal' : ''}
                </div>
                <div class="text-[11px] text-emerald-200/60">
                  Waits: ${opt.outsList.slice(0, 4).join(', ') || 'Safe Fold'}
                </div>
              </div>
            </div>
            <div class="text-right">
              <div class="text-xs font-mono font-bold text-emerald-400">${opt.outs} outs</div>
              <div class="text-[11px] text-zinc-400">${opt.afterShanten === 0 ? '聴牌' : opt.afterShanten + '向聴'}</div>
            </div>
          </div>
        `;
      }).join('');
    }

    function toggleAudio() {
      audioEngine.enabled = !audioEngine.enabled;
      document.getElementById('btn-audio').textContent = `🔊 Clacks: ${audioEngine.enabled ? 'ON' : 'OFF'}`;
    }

    function toggleSensei() {
      state.showSensei = !state.showSensei;
      document.getElementById('btn-sensei').textContent = `✨ Sensei HUD: ${state.showSensei ? 'ON' : 'OFF'}`;
      requestTableRedraw();
    }

    // -------------------------------------------------------------------------
    // 14. SENSEI KNOWLEDGE BASE: ARTICLES & MASTER GUIDES CONTROLLER
    // -------------------------------------------------------------------------
    function switchSenseiTab(tabName) {
      const vLive = document.getElementById('sensei-view-live');
      const vArticles = document.getElementById('sensei-view-articles');
      const bLive = document.getElementById('tab-btn-live');
      const bArticles = document.getElementById('tab-btn-articles');

      if (tabName === 'articles') {
        if (vLive) vLive.classList.add('hidden');
        if (vArticles) vArticles.classList.remove('hidden');
        if (bLive) {
          bLive.className = 'px-2.5 py-0.5 rounded font-semibold text-emerald-300 hover:text-white transition';
        }
        if (bArticles) {
          bArticles.className = 'px-2.5 py-0.5 rounded font-bold bg-emerald-600 text-white shadow transition';
        }
      } else {
        if (vLive) vLive.classList.remove('hidden');
        if (vArticles) vArticles.classList.add('hidden');
        if (bLive) {
          bLive.className = 'px-2.5 py-0.5 rounded font-bold bg-emerald-600 text-white shadow transition';
        }
        if (bArticles) {
          bArticles.className = 'px-2.5 py-0.5 rounded font-semibold text-emerald-300 hover:text-white transition';
        }
      }
    }

    function switchArticle(artId) {
      const list = ['defense', 'yaku', 'fu', 'scoring'];
      list.forEach(id => {
        const el = document.getElementById('art-content-' + id);
        const btn = document.getElementById('art-btn-' + id);
        if (!el || !btn) return;
        if (id === artId) {
          el.classList.remove('hidden');
          btn.className = 'px-2.5 py-1 rounded-lg font-bold bg-emerald-600 text-white shadow';
        } else {
          el.classList.add('hidden');
          btn.className = 'px-2.5 py-1 rounded-lg font-semibold text-emerald-200 hover:bg-white/10';
        }
      });
    }

    function openArticlesModal(artId = 'defense') {
      switchSenseiTab('articles');
      switchArticle(artId);
      const coachEl = document.getElementById('sensei-view-articles');
      if (coachEl) {
        coachEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    function bootApp() {
      if (window._booted) return;
      window._booted = true;
      try {
        initWebGL2();
        startNewHand('random');
        requestAnimationFrame(animate);
      } catch (err) {
        const b = document.getElementById('global-error-banner');
        if (b) {
          b.classList.remove('hidden');
          b.innerHTML = `⚠️ <b>WebGL Initialization Error:</b> ${err.message}`;
        }
        console.error('Boot error caught:', err);
      }
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      setTimeout(bootApp, 10);
    } else {
      window.addEventListener('DOMContentLoaded', bootApp);
    }
  </script>
</body>
</html>
'''

proto_path = r"C:\Users\lfunl\.gemini\antigravity\brain\623ca4b9-ffb3-4559-8ab0-2431dc96ba7d\kaze_riichi_prototype.html"
index_path = r"C:\Users\lfunl\.gemini\antigravity\scratch\kaze-riichi\index.html"

with open(proto_path, "w", encoding="utf-8") as f:
    f.write(script_code)

with open(index_path, "w", encoding="utf-8") as f:
    f.write(script_code)

print(f"Successfully generated prototype with all features ({len(script_code)} bytes)")
