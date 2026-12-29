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
    const scoreStr = `${state.scores[cfg.seat].toLocaleString()}点`;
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

    // Wind badge (matches 2D HUD seat icon colors in update2DConsoleHud)
    const seatBadgeColors = [
      { bg: '#27272a', border: 'rgba(161, 161, 170, 0.5)', text: '#e4e4e7' }, // Seat 0: light gray
      { bg: '#082f49', border: 'rgba(14, 165, 233, 0.4)', text: '#7dd3fc' },  // Seat 1: sky
      { bg: '#4c0519', border: 'rgba(244, 63, 94, 0.4)', text: '#fda4af' },   // Seat 2: rose
      { bg: '#042f2e', border: 'rgba(20, 184, 166, 0.4)', text: '#5eead4' }   // Seat 3: teal
    ];
    const badgeStyle = isDealer
      ? { bg: '#f59e0b', border: '#fcd34d', text: '#000000' }
      : seatBadgeColors[cfg.seat];
    const badgeSize = 80;
    const bx = px + 20;
    const by = -badgeSize / 2;

    ctx.fillStyle = badgeStyle.bg;
    ctx.strokeStyle = badgeStyle.border;
    ctx.lineWidth = 4;
    roundRect(ctx, bx, by, badgeSize, badgeSize, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = badgeStyle.text;
    ctx.font = '900 56px "Noto Serif JP", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(windKanji, bx + badgeSize / 2, by + badgeSize / 2 + 2);

    // Score String
    ctx.fillStyle = inRiichi ? '#f43f5e' : (isDealer ? '#fbbf24' : (cfg.seat === 0 ? '#e4e4e7' : '#6ee7b7'));
    ctx.font = '900 56px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scoreStr, px + 290, 2);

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

  // Honba (100-pt, 8 black dots) & Riichi (1,000-pt, 1 red dot) tenbou stick graphics
  const stickW = 96, stickH = 24, stickY = 532;

  // Honba stick + count
  const hX = 360;
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#a1a1aa';
  ctx.lineWidth = 2.5;
  roundRect(ctx, hX, stickY, stickW, stickH, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#18181b';
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.beginPath();
      ctx.arc(hX + 21 + col * 18, stickY + 8 + row * 8, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#e4e4e7';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${state.honbaCount || 0}`, hX + stickW + 20, 545);

  // Riichi stick + count
  const rX = 528;
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#a1a1aa';
  ctx.lineWidth = 2.5;
  roundRect(ctx, rX, stickY, stickW, stickH, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.arc(rX + stickW / 2, stickY + stickH / 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fcd34d';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${state.riichiSticks || 0}`, rX + stickW + 20, 545);

  // Remaining tiles (Nokori) below the sticks to match the 2D HUD
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 48px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`残 ${state.wallRemainingCount}`, 512, 618);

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
let rexRimProg = null;
let bgProg = null;

let tileVao = null;
let bgVao = null;
let matVao = null;
let centerVao = null;
let rexRimVao = null;
let tileIndexCount = 0;
let rexRimIndexCount = 0;

let diceProg = null;
let diceVao = null;
let diceIndexCount = 0;
const DICE_SIZE = 1.30;

let stickProg = null;
let stickVao = null;
let stickIndexCount = 0;
const STICK_W = 3.70;
const STICK_H = 0.24;
const STICK_D = 0.36;
const CONSOLE_H = 0.72;
const CONSOLE_STICK_R = 4.93;

let dustProg = null;
let dustVao = null;
let dustInstancePosSizeBuf = null;
let dustInstanceColorAlphaBuf = null;
const MAX_DUST = 160;
const dustPosSizeData = new Float32Array(MAX_DUST * 4);
const dustColorAlphaData = new Float32Array(MAX_DUST * 4);
let lastAnimNow = 0;

let shaftProg = null;
let shaftDuctVao = null;
let shaftDuctVertCount = 0;
let shaftHatchVao = null;
let shaftHatchVertCount = 0;

let figurineProg = null;
let figurineVao = null;
let figurineIndexCount = 0;
let lastIdleRedraw = 0;
const figurineAnim = {
  nextWaveAt: 0,
  waveStart: -99999,
  waveDuration: 2100,
  mode: 'idle',
  actionStart: -99999,
  actionDuration: 0
};

function triggerFigurineAction(mode, durationMs) {
  const now = performance.now();
  figurineAnim.mode = mode;
  figurineAnim.actionStart = now;
  figurineAnim.actionDuration = durationMs || (mode === 'dance' ? 2500 : 3000);
  requestTableRedraw();
}

function triggerFigurineRandomMove() {
  const moves = ['dance', 'wave', 'cheer'];
  const pick = moves[Math.floor(Math.random() * moves.length)];
  const now = performance.now();
  if (pick === 'wave') {
    figurineAnim.mode = 'idle';
    figurineAnim.waveStart = now;
    figurineAnim.nextWaveAt = now + figurineAnim.waveDuration + 10000 + Math.random() * 29000;
  } else if (pick === 'dance') {
    triggerFigurineAction('dance', 2500);
  } else {
    triggerFigurineAction('cheer', 2400);
  }
  audioEngine.play('clack', 0.35);
  requestTableRedraw();
}

function evalFigurineState(now) {
  if (!figurineAnim.nextWaveAt) {
    figurineAnim.nextWaveAt = now + 10000 + Math.random() * 29000;
  }

  let standAmt = 0.0;
  let cheerAmt = 0.0;
  let danceAmt = 0.0;
  let dancePhase = 0.0;

  if (figurineAnim.mode !== 'idle') {
    const aElapsed = now - figurineAnim.actionStart;
    if (aElapsed >= 0 && aElapsed < figurineAnim.actionDuration) {
      const rampMs = 240;
      const outStart = Math.max(rampMs, figurineAnim.actionDuration - 280);
      let env = 1.0;
      if (aElapsed < rampMs) {
        const u = aElapsed / rampMs;
        env = u * u * (3 - 2 * u);
      } else if (aElapsed > outStart) {
        const u = (aElapsed - outStart) / Math.max(1, figurineAnim.actionDuration - outStart);
        env = 1.0 - u * u * (3 - 2 * u);
      }
      standAmt = env;
      dancePhase = aElapsed * 0.011;
      if (figurineAnim.mode === 'cheer') cheerAmt = env;
      else if (figurineAnim.mode === 'dance') danceAmt = env;
    } else {
      figurineAnim.mode = 'idle';
    }
  }

  if (figurineAnim.mode === 'idle' && now >= figurineAnim.nextWaveAt) {
    figurineAnim.waveStart = now;
    figurineAnim.nextWaveAt = now + figurineAnim.waveDuration + 10000 + Math.random() * 29000;
  }

  const breath = 0.5 + 0.5 * Math.sin(now * 0.0022);
  const elapsed = now - figurineAnim.waveStart;
  let waveRaise = 0.0;
  let waveSwing = 0.0;
  let isWaving = false;

  if (figurineAnim.mode === 'idle' && elapsed >= 0 && elapsed < figurineAnim.waveDuration) {
    isWaving = true;
    const raiseMs = 350;
    const holdEnd = figurineAnim.waveDuration - 350;
    if (elapsed < raiseMs) {
      const u = elapsed / raiseMs;
      waveRaise = u * u * (3 - 2 * u);
    } else if (elapsed < holdEnd) {
      waveRaise = 1.0;
    } else {
      const u = (elapsed - holdEnd) / 350;
      waveRaise = 1.0 - u * u * (3 - 2 * u);
    }
    waveSwing = Math.sin(elapsed * 0.013);
  }

  return { breath, waveRaise, waveSwing, isWaving, standAmt, cheerAmt, danceAmt, dancePhase };
}

function buildConsoleFigurineGeometry() {
  const positions = [];
  const normals = [];
  const colors = [];
  const partIds = [];
  const indices = [];

  function rotXZ(x, y, z, rotX, rotZ) {
    let x1 = x, y1 = y, z1 = z;
    if (rotX) {
      const cx = Math.cos(rotX), sx = Math.sin(rotX);
      const ny = y1 * cx - z1 * sx;
      const nz = y1 * sx + z1 * cx;
      y1 = ny; z1 = nz;
    }
    if (rotZ) {
      const cz = Math.cos(rotZ), sz = Math.sin(rotZ);
      const nx = x1 * cz - y1 * sz;
      const ny = x1 * sz + y1 * cz;
      x1 = nx; y1 = ny;
    }
    return [x1, y1, z1];
  }

  function addEllipsoid(cx, cy, cz, rx, ry, rz, rotX, rotZ, color, partId, segU = 16, segV = 12) {
    const base = positions.length / 3;
    for (let v = 0; v <= segV; v++) {
      const phi = (v / segV) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      for (let u = 0; u <= segU; u++) {
        const theta = (u / segU) * Math.PI * 2;
        const ct = Math.cos(theta), st = Math.sin(theta);

        const lx = rx * sp * ct;
        const ly = ry * cp;
        const lz = rz * sp * st;
        const [px, py, pz] = rotXZ(lx, ly, lz, rotX, rotZ);

        let nx = (sp * ct) / Math.max(0.001, rx);
        let ny = cp / Math.max(0.001, ry);
        let nz = (sp * st) / Math.max(0.001, rz);
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const [rnx, rny, rnz] = rotXZ(nx / nLen, ny / nLen, nz / nLen, rotX, rotZ);

        positions.push(cx + px, cy + py, cz + pz);
        normals.push(rnx, rny, rnz);
        colors.push(color[0], color[1], color[2]);
        partIds.push(partId);
      }
    }
    const stride = segU + 1;
    for (let v = 0; v < segV; v++) {
      for (let u = 0; u < segU; u++) {
        const a = base + v * stride + u;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  function addCapsule(p0, p1, r0, r1, color, partId, segU = 14, segV = 8) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const T = [dx / len, dy / len, dz / len];
    const ref = Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let ux = ref[1] * T[2] - ref[2] * T[1];
    let uy = ref[2] * T[0] - ref[0] * T[2];
    let uz = ref[0] * T[1] - ref[1] * T[0];
    const uLen = Math.hypot(ux, uy, uz) || 1;
    const U = [ux / uLen, uy / uLen, uz / uLen];
    const V = [
      T[1] * U[2] - T[2] * U[1],
      T[2] * U[0] - T[0] * U[2],
      T[0] * U[1] - T[1] * U[0]
    ];

    const base = positions.length / 3;
    const totalV = segV + 2;
    for (let iv = 0; iv <= totalV; iv++) {
      let cx, cy, cz, rad, tNorm;
      if (iv === 0) {
        cx = p0[0]; cy = p0[1]; cz = p0[2]; rad = r0; tNorm = -1;
      } else if (iv === totalV) {
        cx = p1[0]; cy = p1[1]; cz = p1[2]; rad = r1; tNorm = 1;
      } else {
        const s = (iv - 1) / segV;
        cx = p0[0] + dx * s;
        cy = p0[1] + dy * s;
        cz = p0[2] + dz * s;
        rad = r0 + (r1 - r0) * s;
        tNorm = 0;
      }

      for (let iu = 0; iu <= segU; iu++) {
        const ang = (iu / segU) * Math.PI * 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const rx = U[0] * ca + V[0] * sa;
        const ry = U[1] * ca + V[1] * sa;
        const rz = U[2] * ca + V[2] * sa;
        if (tNorm !== 0) {
          positions.push(cx + T[0] * tNorm * rad * 0.55, cy + T[1] * tNorm * rad * 0.55, cz + T[2] * tNorm * rad * 0.55);
          normals.push(T[0] * tNorm, T[1] * tNorm, T[2] * tNorm);
        } else {
          positions.push(cx + rx * rad, cy + ry * rad, cz + rz * rad);
          normals.push(rx, ry, rz);
        }
        colors.push(color[0], color[1], color[2]);
        partIds.push(partId);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < totalV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = base + iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  // Color palette
  const skin  = [0.84, 0.76, 0.59]; // Light olive skin
  const shirt = [0.95, 0.95, 0.93]; // White shirt
  const pants = [0.18, 0.39, 0.76]; // Blue pants
  const shoe  = [0.16, 0.19, 0.23]; // Dark slate shoes
  const hat   = [0.95, 0.45, 0.39]; // Salmon red hat

  // Part 0: Seated lower body (blue pants hips, longer legs extending over the front console edge & dangling)
  addEllipsoid(0.0, 0.20, 0.0, 0.40, 0.21, 0.31, 0, 0, pants, 0, 18, 12);
  // Part 5: Thighs (pivot at hip) | Part 6: Shins + shoes (pivot at knee, then hip)
  addCapsule([-0.20, 0.18, 0.06], [-0.20, 0.16, 0.47], 0.17, 0.155, pants, 5);
  addCapsule([ 0.20, 0.18, 0.06], [ 0.20, 0.16, 0.47], 0.17, 0.155, pants, 5);
  addCapsule([-0.20, 0.16, 0.47], [-0.20, -0.20, 0.52], 0.15, 0.135, pants, 6);
  addCapsule([ 0.20, 0.16, 0.47], [ 0.20, -0.20, 0.52], 0.15, 0.135, pants, 6);
  addEllipsoid(-0.21, -0.24, 0.62, 0.145, 0.105, 0.18, 0.08, 0, shoe, 6, 14, 10);
  addEllipsoid( 0.21, -0.24, 0.62, 0.145, 0.105, 0.18, 0.08, 0, shoe, 6, 14, 10);

  // Part 1: White-shirt rounded torso (Mr. Game & Watch chunky silhouette)
  addEllipsoid(0.0, 0.62, -0.02, 0.37, 0.39, 0.28, 0, 0, shirt, 1, 18, 14);

  // Part 2: Featureless light-olive head + prominent 3D round nose + salmon-red cap
  addEllipsoid(0.0, 1.24, 0.02, 0.38, 0.36, 0.36, 0, 0, skin, 2, 20, 14);
  addEllipsoid(0.0, 1.22, 0.40, 0.15, 0.14, 0.20, 0, 0, skin, 2, 16, 12);
  addEllipsoid(0.0, 1.43, 0.0,  0.40, 0.24, 0.40, 0, 0, hat,  2, 20, 12);
  addEllipsoid(0.0, 1.66, 0.0,  0.075, 0.055, 0.075, 0, 0, hat, 2, 12, 8);
  addEllipsoid(0.0, 1.40, 0.34, 0.33, 0.055, 0.27, 0.16, 0, hat, 2, 18, 8);

  // Part 3: Waving right arm (viewer's left, -X side)
  addEllipsoid(-0.42, 0.78, 0.0, 0.15, 0.16, 0.15, 0, 0.25, shirt, 3, 14, 10);
  addCapsule([-0.42, 0.74, 0.02], [-0.48, 0.32, 0.14], 0.105, 0.095, skin, 3);
  addEllipsoid(-0.49, 0.26, 0.16, 0.135, 0.135, 0.135, 0, 0, skin, 3, 14, 10);

  // Part 4: Resting left arm (viewer's right, +X side)
  addEllipsoid(0.42, 0.76, 0.0, 0.15, 0.16, 0.15, 0, -0.25, shirt, 4, 14, 10);
  addCapsule([0.42, 0.72, 0.03], [0.40, 0.32, 0.34], 0.105, 0.095, skin, 4);
  addEllipsoid(0.39, 0.28, 0.38, 0.12, 0.12, 0.12, 0, 0, skin, 4, 14, 10);

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
    partIds: new Float32Array(partIds),
    indices: new Uint16Array(indices)
  };
}

function buildWallElevatorShaftGeometry() {
  const halfL = 16.575;
  const halfD = 1.30;
  const centerDist = 17.88;
  const depth = 9.0;

  const ductPos = [];
  const ductUv = [];
  const ductIsFloor = [];

  function pushQuad(p0, p1, p2, p3, isFloor) {
    ductPos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    ductUv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    ductIsFloor.push(isFloor, isFloor, isFloor, isFloor, isFloor, isFloor);
  }

  for (let s = 0; s < 4; s++) {
    const vIn = centerDist - halfD;
    const vOut = centerDist + halfD;
    const pTL = seatRot(s, [-halfL, 0, vIn]);
    const pTR = seatRot(s, [ halfL, 0, vIn]);
    const pBR = seatRot(s, [ halfL, 0, vOut]);
    const pBL = seatRot(s, [-halfL, 0, vOut]);
    const bTL = [pTL[0], -depth, pTL[2]];
    const bTR = [pTR[0], -depth, pTR[2]];
    const bBR = [pBR[0], -depth, pBR[2]];
    const bBL = [pBL[0], -depth, pBL[2]];

    // 4 flat vertical duct walls pointing down to the floor
    pushQuad(pTL, pTR, bTR, bTL, 0.0); // inner wall
    pushQuad(pBR, pBL, bBL, bBR, 0.0); // outer wall
    pushQuad(pBL, pTL, bTL, bBL, 0.0); // left end wall
    pushQuad(pTR, pBR, bBR, bTR, 0.0); // right end wall
    // Pitch-black floor abyss cap at y = -depth so background never peeks through
    pushQuad(bTL, bTR, bBR, bBL, 1.0);
  }

  return {
    positions: new Float32Array(ductPos),
    uvs: new Float32Array(ductUv),
    isFloor: new Float32Array(ductIsFloor),
    vertCount: ductPos.length / 3
  };
}

function buildWallHatchGeometry() {
  // Each hatch cover is authored in Seat-0 local coords hinged along outer edge (vOut = 19.18)
  // with local dv in [-2*halfD, 0]. Shader rotates dv around hinge by angle = (1 - uHatchFlip) * (PI/2).
  const halfL = 16.575;
  const halfD = 1.30;
  const vOut = 17.88 + halfD;
  const fullD = halfD * 2.0;

  const positions = [];
  const meta = []; // [seatIdx, dv]
  for (let s = 0; s < 4; s++) {
    positions.push(
      -halfL, 0, vOut,
       halfL, 0, vOut,
       halfL, -fullD, vOut,
      -halfL, 0, vOut,
       halfL, -fullD, vOut,
      -halfL, -fullD, vOut
    );
    meta.push(
      s, 0.0,
      s, 0.0,
      s, -fullD,
      s, 0.0,
      s, -fullD,
      s, -fullD
    );
  }
  return {
    positions: new Float32Array(positions),
    meta: new Float32Array(meta),
    vertCount: positions.length / 3
  };
}

function buildRiichiStickGeometry(w, h, d) {
  const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  function addFace(p0, p1, p2, p3, norm) {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    normals.push(...norm, ...norm, ...norm, ...norm);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  addFace([-hw,  hh,  hd], [ hw,  hh,  hd], [ hw,  hh, -hd], [-hw,  hh, -hd], [ 0,  1,  0]); // Top
  addFace([-hw, -hh, -hd], [ hw, -hh, -hd], [ hw, -hh,  hd], [-hw, -hh,  hd], [ 0, -1,  0]); // Bottom
  addFace([-hw, -hh,  hd], [ hw, -hh,  hd], [ hw,  hh,  hd], [-hw,  hh,  hd], [ 0,  0,  1]); // Front
  addFace([ hw, -hh, -hd], [-hw, -hh, -hd], [-hw,  hh, -hd], [ hw,  hh, -hd], [ 0,  0, -1]); // Back
  addFace([ hw, -hh,  hd], [ hw, -hh, -hd], [ hw,  hh, -hd], [ hw,  hh,  hd], [ 1,  0,  0]); // Right
  addFace([-hw, -hh, -hd], [-hw, -hh,  hd], [-hw,  hh,  hd], [-hw,  hh, -hd], [-1,  0,  0]); // Left

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices)
  };
}

function getMeldWorldCenter(seat, meldIdx) {
  let currentRight = 21.5;
  const meldDist = 24.5 - 2.8;
  const meldGap = 0.65;
  const sMelds = (state.melds && state.melds[seat]) || [];
  for (let i = 0; i < sMelds.length; i++) {
    const m = sMelds[i];
    const mW = (m.type === 'ankan')
      ? (m.tiles.length * TILE_W)
      : (TILE_H + (m.tiles.length - 1) * TILE_W);
    if (i === meldIdx) {
      const uMid = currentRight - mW * 0.5;
      const [x, , z] = seatRot(seat, [uMid, 0, meldDist]);
      const [ux, , uz] = seatRot(seat, [1, 0, 0]);
      const [vx, , vz] = seatRot(seat, [0, 0, 1]);
      return { x, z, ux, uz, vx, vz, width: mW };
    }
    currentRight = (currentRight - mW) - meldGap;
  }
  const [x, , z] = seatRot(seat, [16, 0, meldDist]);
  return { x, z, ux: 1, uz: 0, vx: 0, vz: 1, width: 6 };
}

function spawnDustBurst(x, y, z, opts = {}) {
  if (!state.dustParticles) state.dustParticles = [];
  const count = opts.count || 16;
  const spreadU = opts.spreadU || 2.4;
  const spreadV = opts.spreadV || 0.7;
  const ux = opts.ux !== undefined ? opts.ux : 1;
  const uz = opts.uz !== undefined ? opts.uz : 0;
  const vx = opts.vx !== undefined ? opts.vx : 0;
  const vz = opts.vz !== undefined ? opts.vz : 1;
  const minSize = opts.minSize || 0.85;
  const maxSize = opts.maxSize || 2.15;
  const minLife = opts.minLife || 0.45;
  const maxLife = opts.maxLife || 0.72;
  const speed = opts.speed || 3.8;
  const upSpeed = opts.upSpeed || 1.25;
  const baseAlpha = opts.alpha || 0.46;
  const color = opts.color || [0.90, 0.94, 0.90];

  for (let i = 0; i < count; i++) {
    if (state.dustParticles.length >= MAX_DUST) state.dustParticles.shift();
    const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
    const ou = (Math.random() * 2 - 1) * spreadU * 0.5;
    const ov = (Math.random() * 2 - 1) * spreadV * 0.5;
    const spd = speed * (0.55 + Math.random() * 0.65);
    const dirX = Math.cos(ang);
    const dirZ = Math.sin(ang);
    state.dustParticles.push({
      x: x + ux * ou + vx * ov,
      y: y + Math.random() * 0.14,
      z: z + uz * ou + vz * ov,
      vx: (ux * dirX + vx * dirZ) * spd,
      vy: upSpeed * (0.45 + Math.random() * 0.85),
      vz: (uz * dirX + vz * dirZ) * spd,
      age: 0,
      life: minLife + Math.random() * (maxLife - minLife),
      startSize: minSize * (0.85 + Math.random() * 0.35),
      endSize: maxSize * (0.85 + Math.random() * 0.45),
      alpha: baseAlpha * (0.8 + Math.random() * 0.35),
      color: color.slice()
    });
  }
  requestTableRedraw();
}

function spawnMeldDust(seat, meldIdx) {
  const c = getMeldWorldCenter(seat, meldIdx);
  if (!state.dustParticles) state.dustParticles = [];
  const count = 38;
  const halfU = c.width * 0.59;
  const halfV = TILE_H * 0.625;
  const color = [0.91, 0.95, 0.91];

  for (let i = 0; i < count; i++) {
    if (state.dustParticles.length >= MAX_DUST) state.dustParticles.shift();
    // Distribute evenly around the full outer perimeter of the meld tiles
    const perim = 4 * (halfU + halfV);
    let d = ((i + (Math.random() - 0.5) * 0.65) / count) * perim;
    if (d < 0) d += perim;
    let ou = 0, ov = 0, dirU = 0, dirV = 0;
    const topLen = halfU * 2;
    const sideLen = halfV * 2;
    if (d < topLen) {
      ou = -halfU + d; ov = -halfV;
      dirU = (ou / Math.max(0.5, halfU)) * 0.45; dirV = -1;
    } else if (d < topLen + sideLen) {
      ou = halfU; ov = -halfV + (d - topLen);
      dirU = 1; dirV = (ov / Math.max(0.5, halfV)) * 0.45;
    } else if (d < topLen * 2 + sideLen) {
      ou = halfU - (d - topLen - sideLen); ov = halfV;
      dirU = (ou / Math.max(0.5, halfU)) * 0.45; dirV = 1;
    } else {
      ou = -halfU; ov = halfV - (d - topLen * 2 - sideLen);
      dirU = -1; dirV = (ov / Math.max(0.5, halfV)) * 0.45;
    }
    const len = Math.hypot(dirU, dirV) || 1;
    dirU /= len; dirV /= len;
    const spd = 7.4 * (0.62 + Math.random() * 0.62);
    state.dustParticles.push({
      x: c.x + c.ux * ou + c.vx * ov,
      y: 0.22 + Math.random() * 0.18,
      z: c.z + c.uz * ou + c.vz * ov,
      vx: (c.ux * dirU + c.vx * dirV) * spd,
      vy: 1.75 * (0.45 + Math.random() * 0.85),
      vz: (c.uz * dirU + c.vz * dirV) * spd,
      age: 0,
      life: 0.72 + Math.random() * 0.40,
      startSize: 1.25 * (0.85 + Math.random() * 0.35),
      endSize: 3.6 * (0.85 + Math.random() * 0.42),
      alpha: 0.56 * (0.8 + Math.random() * 0.32),
      color: color.slice()
    });
  }
  requestTableRedraw();
}

function spawnRiichiDust(seat) {
  const [x, , z] = seatRot(seat, [0, 0, CONSOLE_STICK_R]);
  const [ux, , uz] = seatRot(seat, [1, 0, 0]);
  const [vx, , vz] = seatRot(seat, [0, 0, 1]);
  spawnDustBurst(x, CONSOLE_H + 0.08, z, {
    count: 14,
    spreadU: STICK_W * 1.05,
    spreadV: 0.65,
    ux, uz, vx, vz,
    minSize: 0.45, maxSize: 1.35,
    minLife: 0.42, maxLife: 0.60,
    speed: 3.0, upSpeed: 0.85,
    alpha: 0.38,
    color: [0.76, 0.90, 1.0]
  });
}

function updateDustParticles(dtSec) {
  if (!state.dustParticles || state.dustParticles.length === 0) return false;
  for (let i = state.dustParticles.length - 1; i >= 0; i--) {
    const p = state.dustParticles[i];
    p.age += dtSec;
    if (p.age >= p.life) {
      state.dustParticles.splice(i, 1);
      continue;
    }
    const drag = Math.exp(-dtSec * 2.3);
    p.vx *= drag;
    p.vz *= drag;
    p.vy *= Math.exp(-dtSec * 2.2);
    p.x += p.vx * dtSec;
    p.y += p.vy * dtSec;
    p.z += p.vz * dtSec;
  }
  return state.dustParticles.length > 0;
}

function buildDiceGeometry(size) {
  const h = size * 0.5;
  const positions = [];
  const normals = [];
  const uvs = [];
  const faceVals = [];
  const indices = [];

  function addFace(p0, p1, p2, p3, norm, val) {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    normals.push(...norm, ...norm, ...norm, ...norm);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    faceVals.push(val, val, val, val);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // Opposite faces sum to 7: 1(+Y)/6(-Y), 2(+Z)/5(-Z), 3(+X)/4(-X)
  addFace([-h,  h,  h], [ h,  h,  h], [ h,  h, -h], [-h,  h, -h], [ 0,  1,  0], 1.0);
  addFace([-h, -h, -h], [ h, -h, -h], [ h, -h,  h], [-h, -h,  h], [ 0, -1,  0], 6.0);
  addFace([-h, -h,  h], [ h, -h,  h], [ h,  h,  h], [-h,  h,  h], [ 0,  0,  1], 2.0);
  addFace([ h, -h, -h], [-h, -h, -h], [-h,  h, -h], [ h,  h, -h], [ 0,  0, -1], 5.0);
  addFace([ h, -h,  h], [ h, -h, -h], [ h,  h, -h], [ h,  h,  h], [ 1,  0,  0], 3.0);
  addFace([-h, -h, -h], [-h, -h,  h], [-h,  h,  h], [-h,  h, -h], [-1,  0,  0], 4.0);

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    faceVals: new Float32Array(faceVals),
    indices: new Uint16Array(indices)
  };
}

function getDieRestBasis(val) {
  switch (val) {
    case 1: return { Xaxis: [1, 0, 0], Yaxis: [0, 1, 0], Zaxis: [0, 0, 1] };
    case 6: return { Xaxis: [1, 0, 0], Yaxis: [0, -1, 0], Zaxis: [0, 0, -1] };
    case 2: return { Xaxis: [1, 0, 0], Yaxis: [0, 0, -1], Zaxis: [0, 1, 0] };
    case 5: return { Xaxis: [1, 0, 0], Yaxis: [0, 0, 1], Zaxis: [0, -1, 0] };
    case 3: return { Xaxis: [0, 1, 0], Yaxis: [-1, 0, 0], Zaxis: [0, 0, 1] };
    case 4: return { Xaxis: [0, -1, 0], Yaxis: [1, 0, 0], Zaxis: [0, 0, 1] };
    default: return { Xaxis: [1, 0, 0], Yaxis: [0, 1, 0], Zaxis: [0, 0, 1] };
  }
}

function rotateVec3World(v, rx, ry, rz) {
  let x = v[0], y = v[1], z = v[2];
  // Rotate around world X
  let c = Math.cos(rx), s = Math.sin(rx);
  let y1 = y * c - z * s;
  let z1 = y * s + z * c;
  y = y1; z = z1;
  // Rotate around world Z
  c = Math.cos(rz); s = Math.sin(rz);
  let x2 = x * c - y * s;
  let y2 = x * s + y * c;
  x = x2; y = y2;
  // Rotate around world Y
  c = Math.cos(ry); s = Math.sin(ry);
  let x3 = x * c + z * s;
  let z3 = -x * s + z * c;
  return [x3, y, z3];
}

// -------------------------------------------------------------------------
// 6B. AMOS REX III SCULPTED 3D CONTOURED ABS PLASTIC FRAME BUILDER
// -------------------------------------------------------------------------
function evalAmosRexRimPoint(s, t) {
  // s in [0..1) around perimeter, t in [0..1] radial cross-section from inner felt edge to outer drop skirt
  const angle = s * Math.PI * 2.0;
  const dirX = Math.cos(angle), dirZ = Math.sin(angle);
  const ax = Math.abs(dirX), az = Math.abs(dirZ);

  // Sharp square inner felt boundary (max(ax, az) produces a perfect 90° square at 27.6)
  const rInner = 27.6 / Math.max(ax, az, 1e-5);

  // Corner proximity (peaks at 1.0 at the 4 corners where |dirX| == |dirZ|)
  const cornerDot = Math.max(0.0, 1.0 - Math.abs(ax - az) * 1.45);
  const cornerFactor = Math.pow(cornerDot, 2.2);

  // Corner outward flare & radial width
  const rimWidth = 6.2 + 2.3 * cornerFactor;
  const r = rInner + t * rimWidth;

  // Base cross-section height profile (t: 0=inner felt border, 0.18=inner bevel crest, 0.65=top rail, 1.0=outer curved skirt)
  let y = 0.0;
  if (t < 0.16) {
    const u = t / 0.16;
    y = 1.65 * Math.sin(u * Math.PI * 0.5); // Sloped inner bezel rising from felt
  } else if (t < 0.72) {
    const u = (t - 0.16) / 0.56;
    // Crowned top rail with subtle ergonomic arm-rest contour
    y = 1.65 + 0.32 * Math.sin(u * Math.PI) - 0.10 * Math.sin(u * Math.PI * 2.0);
  } else {
    const u = (t - 0.72) / 0.28;
    // Rounded outer bullnose lip curving down into the table skirt
    y = 1.65 * Math.cos(u * Math.PI * 0.62) - 0.85 * Math.pow(u, 1.8);
  }

  // Sculpted Corner Bolsters (raised outer corner arch & subtle contour ribs)
  const pocketMask = 0.0;
  if (cornerFactor > 0.01) {
    const bolsterArch = Math.sin(Math.min(1.0, t / 0.85) * Math.PI) * 0.82 * cornerFactor;
    const cornerPhase = (ax - az) * 3.2;
    const ribWave = Math.cos(cornerPhase * Math.PI) * 0.28 * cornerFactor * Math.sin(t * Math.PI);
    y += bolsterArch + ribWave;
  }

  const ledBayMask = 0.0;

  return {
    x: dirX * r,
    y,
    z: dirZ * r,
    s,
    t,
    cornerFactor,
    pocketMask,
    ledBayMask
  };
}

function buildAmosRexRimGeometry() {
  const segS = 256;
  const segT = 28;
  const positions = [];
  const normals = [];
  const meta = []; // [t, cornerFactor, pocketMask, ledBayMask]
  const indices = [];

  const epsS = 1.0 / (segS * 2.0);
  const epsT = 1.0 / (segT * 2.0);

  for (let i = 0; i <= segS; i++) {
    const s = (i % segS) / segS;
    for (let j = 0; j <= segT; j++) {
      const t = j / segT;
      const p = evalAmosRexRimPoint(s, t);
      const pS1 = evalAmosRexRimPoint(s + epsS, t);
      const pS0 = evalAmosRexRimPoint(s - epsS, t);
      const pT1 = evalAmosRexRimPoint(s, Math.min(1.0, t + epsT));
      const pT0 = evalAmosRexRimPoint(s, Math.max(0.0, t - epsT));

      const dS = [pS1.x - pS0.x, pS1.y - pS0.y, pS1.z - pS0.z];
      const dT = [pT1.x - pT0.x, pT1.y - pT0.y, pT1.z - pT0.z];
      // Outward/upward normal = dT x dS
      let nx = dT[1] * dS[2] - dT[2] * dS[1];
      let ny = dT[2] * dS[0] - dT[0] * dS[2];
      let nz = dT[0] * dS[1] - dT[1] * dS[0];
      if (ny < 0 && t < 0.85) { nx = -nx; ny = -ny; nz = -nz; }
      const len = Math.hypot(nx, ny, nz) || 1.0;

      positions.push(p.x, p.y, p.z);
      normals.push(nx / len, ny / len, nz / len);
      meta.push(t, p.cornerFactor, p.pocketMask, p.ledBayMask);
    }
  }

  const row = segT + 1;
  for (let i = 0; i < segS; i++) {
    for (let j = 0; j < segT; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    meta: new Float32Array(meta),
    indices: new Uint16Array(indices)
  };
}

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

  const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic')
    || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
    || gl.getExtension('MOZ_EXT_texture_filter_anisotropic');
  const maxAniso = anisoExt ? Math.min(16, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;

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
    if (anisoExt && maxAniso > 1) {
      gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    }
    requestTableRedraw();
  };
  img.src = window.TILE_ATLAS_DATA_URI;

  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, centerConsoleTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (anisoExt && maxAniso > 1) {
    gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
  }
  updateCenterConsoleTexture();

  // SHADER 1: EMERALD TABLE MAT FELT (Classic & AMOS REX III Mat Markings)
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
    uniform int uTableStyle;
    uniform int uShaftOpen;
    out vec4 fragColor;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() {
      vec2 p = vWorldPos.xz;
      vec2 ap = abs(p);
      // In AMOS REX III mode, clip felt outside the contoured plastic rim
      if (uTableStyle == 1 && max(ap.x, ap.y) > 29.2) discard;

      // During dealing/wall rise, cut 4 crisp rectangular voids straight through the felt under the walls
      if (uShaftOpen == 1) {
        float inH = step(abs(ap.y - 17.88), 1.30) * step(ap.x, 16.575);
        float inV = step(abs(ap.x - 17.88), 1.30) * step(ap.y, 16.575);
        if (inH > 0.5 || inV > 0.5) discard;
      }

      float grain = (hash(floor(p * 36.0)) - 0.5) * 0.032;
      vec3 feltTone = (uTableStyle == 1) ? vec3(0.045, 0.44, 0.33) : uFeltColor;
      vec3 base = feltTone + vec3(grain);
      float r = length(p);
      float spotlight = smoothstep(42.0, 3.0, r);
      float centerAo = 1.0 - 0.38 * step(ap.x, 6.6) * step(ap.y, 6.6);
      vec3 col = base * (0.64 + 0.44 * spotlight) * centerAo;

      if (uTableStyle == 1) {
        // 1. Subtle Automatic Wall-Elevator Hatch Seams strictly under each 17-stack wall (halfLen = 16.575, halfDepth = 1.30)
        float seamH = step(abs(ap.y - 17.88), 1.28) * step(ap.x, 16.55);
        float seamV = step(abs(ap.x - 17.88), 1.28) * step(ap.y, 16.55);
        float borderH = (1.0 - smoothstep(0.0, 0.05, abs(abs(ap.y - 17.88) - 1.24))) * step(ap.x, 16.55);
        float borderV = (1.0 - smoothstep(0.0, 0.05, abs(abs(ap.x - 17.88) - 1.24))) * step(ap.y, 16.55);

        // 2. Center-console outline square (2 tile lengths = 5.20 outward from R=5.70 -> 10.90) & 45° corner diagonals
        float sqEdge = 1.0 - smoothstep(0.0, 0.05, abs(max(ap.x, ap.y) - 10.90));
        float diagDist = abs(ap.x - ap.y) * 0.70710678;
        float diagEdge = (1.0 - smoothstep(0.0, 0.05, diagDist)) * step(5.70, min(ap.x, ap.y)) * step(max(ap.x, ap.y), 10.90);

        float hatchEdge = max(max(borderH, borderV), max(sqEdge, diagEdge));
        col *= (1.0 - 0.16 * hatchEdge - 0.03 * max(seamH, seamV));

        // 3. Clean sharp perimeter border where felt meets inner frame bezel
        float edgeDist = 27.6 - max(ap.x, ap.y);
        float rimAo = smoothstep(0.0, 0.6, edgeDist) * 0.18 + 0.82;
        col *= rimAo;
      }

      fragColor = vec4(col, 1.0);
    }
  `;
        // SHADER 0: RETRO GAMECUBE / VAPORWAVE PARLOR BACKGROUND
  const bgVS = `#version 300 es
    layout(location=0) in vec2 aPos;
    out vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }
  `;
  const bgFS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform float uTime;
    uniform int uBgStyle;
    out vec4 fragColor;

    void main() {
      if (uBgStyle == 0) {
        fragColor = vec4(0.02, 0.10, 0.07, 1.0);
        return;
      }

      // Retro GameCube / 90s anime arcade twilight palette:
      // Deep indigo twilight sky blending down into electric plum, soft magenta, and aqua glow
      vec2 uv = vUv;
      vec3 topIndigo   = vec3(0.08, 0.06, 0.20);
      vec3 midPlum     = vec3(0.22, 0.10, 0.32);
      vec3 horizonPink = vec3(0.50, 0.16, 0.36);
      vec3 aquaGlow    = vec3(0.07, 0.28, 0.34);

      float y = uv.y;
      vec3 sky = mix(midPlum, topIndigo, smoothstep(0.45, 0.95, y));
      sky = mix(horizonPink, sky, smoothstep(0.20, 0.55, y));
      sky = mix(aquaGlow, sky, smoothstep(0.0, 0.30, y));

      // Soft floating colorful anime arcade bokeh orbs
      float t = uTime * 0.00035;
      vec2 b1 = vec2(0.22 + 0.07 * sin(t * 1.7), 0.72 + 0.04 * cos(t * 1.3));
      vec2 b2 = vec2(0.82 + 0.05 * cos(t * 1.1), 0.68 + 0.06 * sin(t * 1.5));
      vec2 b3 = vec2(0.48 + 0.08 * sin(t * 0.8), 0.84 + 0.03 * cos(t * 1.9));
      vec2 b4 = vec2(0.12 + 0.04 * cos(t * 2.1), 0.35 + 0.05 * sin(t * 1.0));

      float orb1 = smoothstep(0.14, 0.0, length(uv - b1)) * 0.32;
      float orb2 = smoothstep(0.18, 0.0, length(uv - b2)) * 0.28;
      float orb3 = smoothstep(0.10, 0.0, length(uv - b3)) * 0.25;
      float orb4 = smoothstep(0.15, 0.0, length(uv - b4)) * 0.22;

      vec3 col = sky + vec3(0.9, 0.35, 0.8) * orb1 
                     + vec3(0.2, 0.8, 0.95) * orb2 
                     + vec3(1.0, 0.8, 0.3) * orb3 
                     + vec3(0.3, 0.9, 0.6) * orb4;

      // Subtle scanline warmth
      float scanline = sin(uv.y * 360.0) * 0.022;
      col += vec3(scanline);

      // Soft vignette around canvas edges
      float vig = smoothstep(0.95, 0.35, length(uv - 0.5));
      col *= (vig * 0.35 + 0.65);

      fragColor = vec4(col, 1.0);
    }
  `;
  bgProg = createProgram(gl, bgVS, bgFS);

  bgVao = gl.createVertexArray();
  gl.bindVertexArray(bgVao);
  const bgQuad = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
  const bgBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bgBuf);
  gl.bufferData(gl.ARRAY_BUFFER, bgQuad, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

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
      vIsTop = aNormal.y > 0.5 ? 1.0 : 0.0;
      gl_Position = uProj * uView * vec4(aPos, 1.0);
    }
  `;
  const centerFS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in vec3 vNormal;
    in float vIsTop;
    uniform sampler2D uCenterMap;
    uniform int uTableStyle;
    out vec4 fragColor;
    void main() {
      if (vIsTop > 0.5) {
        vec4 c = texture(uCenterMap, vUv);
        if (uTableStyle == 1) {
          // Brushed silver/chrome outer bezel trim on the AMOS REX III center unit
          vec2 dEdge = min(vUv, 1.0 - vUv);
          float edge = min(dEdge.x, dEdge.y);
          if (edge < 0.042) {
            float bevel = smoothstep(0.0, 0.042, edge);
            vec3 chrome = mix(vec3(0.55, 0.62, 0.60), vec3(0.88, 0.92, 0.90), sin(bevel * 3.14159));
            fragColor = vec4(chrome, 1.0);
            return;
          }
        }
        fragColor = vec4(c.rgb, 1.0);
      } else {
        // Solid black sides with double outline on left, right, and top edges (no bottom edge)
        float dx = min(vUv.x, 1.0 - vUv.x);
        float dyTop = 1.0 - vUv.y;
        bool isOuter = (dx < 0.010) || (dyTop < 0.11);
        bool isGold  = (!isOuter) && (dx >= 0.016 && dyTop >= 0.19) && (dx < 0.021 || dyTop < 0.245);
        vec3 outerCol = (uTableStyle == 1) ? vec3(0.68, 0.74, 0.72) : vec3(0.06, 0.73, 0.51);
        vec3 goldCol  = vec3(0.96, 0.62, 0.04);
        vec3 sideCol  = isOuter ? outerCol : (isGold ? goldCol : vec3(0.01, 0.01, 0.015));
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
    out vec2 vAtlasOffset;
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
        vAtlasOffset = aUvOffset;
      } else {
        vIsFrontFace = 0.0;
        vAtlasOffset = vec2(0.0);
      }
      gl_Position = uProj * uView * wp;
    }
  `;
  const tileFS = `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNormal;
    in vec3 vLocalPos;
    in vec2 vAtlasOffset;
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
        vec2 shrunkUv = (vFaceUv - 0.5) / 0.95 + 0.5;
        vec2 cellScale = vec2(0.92 / 9.0, 0.92 / 5.0);
        vec2 atlasUv = vAtlasOffset + clamp(shrunkUv, 0.0, 1.0) * cellScale;
        vec4 photoCol = texture(uAlbedoMap, atlasUv, -0.35);
        vec2 dEdge = min(shrunkUv, 1.0 - shrunkUv);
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

  // SHADER 4: AMOS REX III GREEN & WHITE SWIRL MOLDED ABS PLASTIC 3D RIM
  const rexRimVS = `#version 300 es
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNormal;
    layout(location=2) in vec4 aMeta; // x=t, y=cornerFactor, z=pocketMask, w=ledBayMask
    uniform mat4 uProj;
    uniform mat4 uView;
    out vec3 vWorldPos;
    out vec3 vNormal;
    out vec4 vMeta;
    void main() {
      vWorldPos = aPos;
      vNormal = aNormal;
      vMeta = aMeta;
      gl_Position = uProj * uView * vec4(aPos, 1.0);
    }
  `;
  const rexRimFS = `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNormal;
    in vec4 vMeta;
    uniform vec3 uCameraPos;
    out vec4 fragColor;

    float hash2(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash2(i + vec2(0.0, 0.0)), hash2(i + vec2(1.0, 0.0)), u.x),
        mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += a * vnoise(p);
        p = rot * p * 2.04 + vec2(11.3, 7.9);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      float t = vMeta.x;
      float cornerFactor = vMeta.y;
      float pocketMask = vMeta.z;
      float ledBayMask = vMeta.w;

      // Domain-warped organic green + creamy-white pearlescent swirl ABS plastic
      vec2 uv = vWorldPos.xz * 0.19;
      vec2 q = vec2(fbm(uv + vec2(1.7, 9.2)), fbm(uv + vec2(8.3, 2.8)));
      vec2 r = vec2(fbm(uv + 2.8 * q + vec2(4.1, 1.4)), fbm(uv + 2.8 * q + vec2(2.6, 6.7)));
      float swirlFlow = fbm(uv * 1.35 + 3.2 * r);

      // Fine molded marble veins & milky white swirl ribbons
      float ribbonA = smoothstep(0.53, 0.76, swirlFlow);
      float ribbonB = pow(max(0.0, sin((uv.x + uv.y + 4.2 * swirlFlow) * 3.14159)), 3.2) * 0.65;
      float whiteSwirl = clamp(ribbonA * 0.78 + ribbonB * 0.55, 0.0, 1.0);

      // Authentic AMOS REX III sage green & creamy pearl swirl palette (subtle, desaturated broadcast look)
      vec3 deepSage    = vec3(0.11, 0.36, 0.25);
      vec3 sageGreen   = vec3(0.18, 0.54, 0.37);
      vec3 paleSage    = vec3(0.52, 0.78, 0.64);
      vec3 creamyPearl = vec3(0.89, 0.95, 0.90);

      vec3 plasticAlbedo = mix(deepSage, sageGreen, smoothstep(0.20, 0.65, swirlFlow));
      plasticAlbedo = mix(plasticAlbedo, paleSage, smoothstep(0.35, 0.72, whiteSwirl));
      plasticAlbedo = mix(plasticAlbedo, creamyPearl, smoothstep(0.62, 0.92, whiteSwirl) * 0.78);

      // 45° corner joint seam line on the molded plastic table surface
      // Thicker, realistic physical panel split groove with soft ambient shadow edge
      vec2 ap = abs(vWorldPos.xz);
      float diagDist = abs(ap.x - ap.y) * 0.7071;
      float cornerSeam = (1.0 - smoothstep(0.04, 0.18, diagDist)) * step(0.05, cornerFactor);
      float coreGroove = (1.0 - smoothstep(0.0, 0.08, diagDist)) * step(0.05, cornerFactor);
      // Deep shadow in the core split plus softer ambient occlusion around the bevel
      plasticAlbedo = mix(plasticAlbedo, vec3(0.02, 0.06, 0.03), cornerSeam * 0.55 + coreGroove * 0.38);

      vec3 emissive = vec3(0.0);

      // Two-light studio setup for glossy contoured ABS plastic highlights
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCameraPos - vWorldPos);
      vec3 L1 = normalize(vec3(0.28, 0.88, 0.42));
      vec3 L2 = normalize(vec3(-0.45, 0.72, -0.35));
      vec3 H1 = normalize(L1 + V);
      vec3 H2 = normalize(L2 + V);

      float diff1 = max(dot(N, L1), 0.0);
      float diff2 = max(dot(N, L2), 0.0) * 0.35;
      float spec1 = pow(max(dot(N, H1), 0.0), 96.0) * 0.62;
      float spec2 = pow(max(dot(N, H2), 0.0), 48.0) * 0.28;
      float clearcoat = pow(1.0 - max(dot(N, V), 0.0), 3.5) * 0.26;

      // Subtle contour AO in recessed grooves and outer skirt
      float grooveAo = (1.0 - 0.35 * pocketMask - 0.25 * ledBayMask) * smoothstep(-0.9, 0.4, vWorldPos.y);
      vec3 ambient = mix(vec3(0.08, 0.22, 0.12), vec3(0.85, 0.96, 0.90), N.y * 0.5 + 0.5) * 0.42;

      vec3 col = (plasticAlbedo * (ambient + diff1 * 0.68 + diff2) + vec3(spec1 + spec2 + clearcoat)) * grooveAo + emissive;
      fragColor = vec4(col, 1.0);
    }
  `;
  rexRimProg = createProgram(gl, rexRimVS, rexRimFS);

  const rexGeom = buildAmosRexRimGeometry();
  rexRimIndexCount = rexGeom.indices.length;
  rexRimVao = gl.createVertexArray();
  gl.bindVertexArray(rexRimVao);

  const rPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, rPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, rexGeom.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const rNormBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, rNormBuf);
  gl.bufferData(gl.ARRAY_BUFFER, rexGeom.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const rMetaBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, rMetaBuf);
  gl.bufferData(gl.ARRAY_BUFFER, rexGeom.meta, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);

  const rIdxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rIdxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, rexGeom.indices, gl.STATIC_DRAW);

  // SHADER 5: 3D PARLOR DICE (PROCEDURAL PBR + ANTI-ALIASED PIPS)
  const diceVS = `#version 300 es
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNormal;
    layout(location=2) in vec2 aUv;
    layout(location=3) in float aFaceVal;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform mat4 uModel;
    out vec3 vWorldPos;
    out vec3 vNormal;
    out vec2 vUv;
    out float vFaceVal;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(mat3(uModel) * aNormal);
      vUv = aUv;
      vFaceVal = aFaceVal;
      gl_Position = uProj * uView * wp;
    }
  `;
  const diceFS = `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNormal;
    in vec2 vUv;
    in float vFaceVal;
    uniform vec3 uCameraPos;
    out vec4 fragColor;

    float pip(vec2 p, vec2 c, float r) {
      float d = length(p - c);
      return 1.0 - smoothstep(r - 0.035, r + 0.02, d);
    }

    void main() {
      vec2 p = (vUv - 0.5) * 2.0;
      float edgeDist = max(abs(p.x), abs(p.y));
      float bevelShade = 1.0 - 0.14 * smoothstep(0.84, 1.0, edgeDist);

      vec3 bodyCol = vec3(0.98, 0.97, 0.94) * bevelShade;
      float o = 0.48;
      float r = 0.185;
      float mask = 0.0;
      vec3 pipCol = vec3(0.08, 0.09, 0.10);

      int f = int(floor(vFaceVal + 0.5));
      if (f == 1) {
        mask = pip(p, vec2(0.0, 0.0), 0.30);
        pipCol = vec3(0.84, 0.10, 0.15);
      } else if (f == 2) {
        mask = max(pip(p, vec2(-o, -o), r), pip(p, vec2(o, o), r));
      } else if (f == 3) {
        mask = max(pip(p, vec2(-o, -o), r), max(pip(p, vec2(0.0, 0.0), r), pip(p, vec2(o, o), r)));
      } else if (f == 4) {
        mask = max(
          max(pip(p, vec2(-o, -o), r), pip(p, vec2(o, -o), r)),
          max(pip(p, vec2(-o,  o), r), pip(p, vec2(o,  o), r))
        );
      } else if (f == 5) {
        mask = max(
          max(pip(p, vec2(-o, -o), r), pip(p, vec2(o, -o), r)),
          max(max(pip(p, vec2(-o, o), r), pip(p, vec2(o, o), r)), pip(p, vec2(0.0, 0.0), r))
        );
      } else {
        mask = max(
          max(pip(p, vec2(-o, -o), r), pip(p, vec2(-o, 0.0), r)),
          max(
            max(pip(p, vec2(-o, o), r), pip(p, vec2(o, -o), r)),
            max(pip(p, vec2(o, 0.0), r), pip(p, vec2(o, o), r))
          )
        );
      }

      vec3 albedo = mix(bodyCol, pipCol, mask);

      vec3 N = normalize(vNormal);
      vec3 L = normalize(vec3(0.25, 0.86, 0.45));
      vec3 V = normalize(uCameraPos - vWorldPos);
      vec3 H = normalize(L + V);

      float NdotL = max(dot(N, L), 0.0);
      float NdotH = max(dot(N, H), 0.0);

      vec3 skyAmb = vec3(0.98, 0.98, 0.96);
      vec3 groundAmb = vec3(0.12, 0.28, 0.18);
      vec3 ambient = mix(groundAmb, skyAmb, N.y * 0.5 + 0.5) * 0.52;
      float spec = pow(NdotH, 72.0) * mix(0.45, 0.22, mask);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0) * 0.18;

      vec3 color = albedo * (ambient + NdotL * 0.68) + vec3(spec + fresnel);
      fragColor = vec4(color, 1.0);
    }
  `;
  diceProg = createProgram(gl, diceVS, diceFS);

  const dGeom = buildDiceGeometry(DICE_SIZE);
  diceIndexCount = dGeom.indices.length;
  diceVao = gl.createVertexArray();
  gl.bindVertexArray(diceVao);

  const dPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dGeom.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const dNormBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dNormBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dGeom.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const dUvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dUvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dGeom.uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

  const dFaceBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dFaceBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dGeom.faceVals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);

  const dIdxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, dIdxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, dGeom.indices, gl.STATIC_DRAW);

  // SHADER 6: 3D SAPPHIRE-BLUE CRYSTAL RIICHI STICK (GLOWING WHITE CENTER DOT)
  const stickVS = `#version 300 es
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNormal;
    layout(location=2) in vec2 aUv;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform mat4 uModel;
    out vec3 vWorldPos;
    out vec3 vNormal;
    out vec3 vLocalNorm;
    out vec2 vUv;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(mat3(uModel) * aNormal);
      vLocalNorm = aNormal;
      vUv = aUv;
      gl_Position = uProj * uView * wp;
    }
  `;
  const stickFS = `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNormal;
    in vec3 vLocalNorm;
    in vec2 vUv;
    uniform vec3 uCameraPos;
    uniform float uTime;
    out vec4 fragColor;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 L = normalize(vec3(0.28, 0.90, 0.40));
      vec3 V = normalize(uCameraPos - vWorldPos);
      vec3 H = normalize(L + V);

      float NdotL = max(dot(N, L), 0.0);
      float NdotH = max(dot(N, H), 0.0);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

      // Faceted sapphire-blue metallic/crystal core
      float wave = 0.5 + 0.5 * sin(vUv.x * 18.0 - uTime * 0.0028 + vUv.y * 5.0);
      vec3 deepSapphire = vec3(0.03, 0.20, 0.68);
      vec3 brightSapphire = vec3(0.14, 0.56, 0.99);
      vec3 cyanGlint = vec3(0.58, 0.88, 1.0);
      vec3 albedo = mix(deepSapphire, brightSapphire, 0.35 + 0.45 * NdotL + 0.20 * wave);

      // Subtle bevel edge highlight along stick rim
      vec2 dEdge = min(vUv, 1.0 - vUv);
      float edgeGlow = 1.0 - smoothstep(0.0, 0.14, min(dEdge.x * 4.5, dEdge.y));
      albedo = mix(albedo, cyanGlint, edgeGlow * 0.32);

      vec3 col = albedo * (0.58 + 0.58 * NdotL) + vec3(0.75, 0.92, 1.0) * (pow(NdotH, 92.0) * 0.85 + fresnel * 0.58);

      // Glowing white center dot on the top face (stretched uv ratio for STICK_W / STICK_D)
      if (vLocalNorm.y > 0.5) {
        vec2 dp = (vUv - 0.5) * vec2(3.70 / 0.36, 1.0);
        float dist = length(dp);
        float coreDot = 1.0 - smoothstep(0.22, 0.32, dist);
        float halo = (1.0 - smoothstep(0.20, 0.72, dist)) * 0.55;
        col += vec3(0.75, 0.92, 1.0) * halo;
        col = mix(col, vec3(1.0, 1.0, 1.0) * 1.18, coreDot);
      }

      fragColor = vec4(col, 1.0);
    }
  `;
  stickProg = createProgram(gl, stickVS, stickFS);

  const sGeom = buildRiichiStickGeometry(STICK_W, STICK_H, STICK_D);
  stickIndexCount = sGeom.indices.length;
  stickVao = gl.createVertexArray();
  gl.bindVertexArray(stickVao);

  const sPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, sGeom.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const sNormBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sNormBuf);
  gl.bufferData(gl.ARRAY_BUFFER, sGeom.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const sUvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sUvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, sGeom.uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

  const sIdxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sIdxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sGeom.indices, gl.STATIC_DRAW);

  // SHADER 7: SOFT BILLBOARDED 3D DUST CLOUD PUFFS
  const dustVS = `#version 300 es
    layout(location=0) in vec2 aCorner;
    layout(location=1) in vec4 aPosSize;
    layout(location=2) in vec4 aColorAlpha;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform vec3 uCamRight;
    uniform vec3 uCamUp;
    out vec2 vUv;
    out vec4 vColorAlpha;
    void main() {
      vUv = aCorner * 0.5 + 0.5;
      vColorAlpha = aColorAlpha;
      vec3 wp = aPosSize.xyz + (uCamRight * aCorner.x + uCamUp * aCorner.y) * aPosSize.w;
      gl_Position = uProj * uView * vec4(wp, 1.0);
    }
  `;
  const dustFS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in vec4 vColorAlpha;
    out vec4 fragColor;
    void main() {
      vec2 p = vUv * 2.0 - 1.0;
      float d = length(p);
      float lobe = smoothstep(1.0, 0.12, d);
      float swirl = 0.86 + 0.14 * sin(p.x * 5.0 + p.y * 4.0);
      float a = lobe * lobe * swirl * vColorAlpha.a;
      if (a < 0.008) discard;
      fragColor = vec4(vColorAlpha.rgb, a);
    }
  `;
  dustProg = createProgram(gl, dustVS, dustFS);
  dustVao = gl.createVertexArray();
  gl.bindVertexArray(dustVao);

  const dustQuad = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
  const dustQuadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dustQuadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dustQuad, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  dustInstancePosSizeBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dustInstancePosSizeBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dustPosSizeData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(1, 1);

  dustInstanceColorAlphaBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dustInstanceColorAlphaBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dustColorAlphaData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(2, 1);

  // SHADER 8: WALL-ELEVATOR BLACK AIR-DUCT SHAFTS & FLIPPING REAL-FELT HATCH COVERS
  const shaftVS = `#version 300 es
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec2 aMeta; // duct: [u, v] | hatch: [seatIdx, dv]
    layout(location=2) in float aIsFloor;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform int uIsHatch;
    uniform float uHatchFlip;
    out vec3 vWorldPos;
    out vec2 vUv;
    out float vIsFloor;
    vec3 rotSeat(int s, vec3 p) {
      if (s == 1) return vec3(p.z, p.y, -p.x);
      if (s == 2) return vec3(-p.x, p.y, -p.z);
      if (s == 3) return vec3(-p.z, p.y, p.x);
      return p;
    }
    void main() {
      if (uIsHatch == 1) {
        int s = int(floor(aMeta.x + 0.5));
        float dv = aMeta.y;
        float theta = (1.0 - uHatchFlip) * 1.54; // ~88 deg hanging inside duct -> 0 deg flat
        vec3 localP = vec3(aPos.x, dv * sin(theta), aPos.z + dv * cos(theta));
        vec3 wp = rotSeat(s, localP);
        vWorldPos = wp;
        vUv = vec2((aPos.x + 16.575) / 33.15, (dv + 2.60) / 2.60);
        vIsFloor = 0.0;
        gl_Position = uProj * uView * vec4(wp, 1.0);
      } else {
        vWorldPos = aPos;
        vUv = aMeta;
        vIsFloor = aIsFloor;
        gl_Position = uProj * uView * vec4(aPos, 1.0);
      }
    }
  `;
  const shaftFS = `#version 300 es
    precision highp float;
    precision highp int;
    in vec3 vWorldPos;
    in vec2 vUv;
    in float vIsFloor;
    uniform vec3 uFeltColor;
    uniform int uTableStyle;
    uniform int uIsHatch;
    uniform float uHatchFlip;
    out vec4 fragColor;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() {
      if (uIsHatch == 1) {
        vec2 p = vWorldPos.xz;
        float grain = (hash(floor(p * 36.0)) - 0.5) * 0.032;
        vec3 feltTone = (uTableStyle == 1) ? vec3(0.045, 0.44, 0.33) : uFeltColor;
        vec3 base = feltTone + vec3(grain);
        float spotlight = smoothstep(42.0, 3.0, length(p));
        float flipShade = 0.42 + 0.58 * uHatchFlip; // slightly shadowed inside duct, full brightness when flat
        vec3 col = base * (0.64 + 0.44 * spotlight) * flipShade;
        fragColor = vec4(col, 1.0);
      } else if (vIsFloor > 0.5) {
        fragColor = vec4(0.020, 0.024, 0.028, 1.0);
      } else {
        // Smooth dark gray gradient falling quickly into darkness right below the table
        float t = clamp(1.0 + vWorldPos.y / 4.2, 0.0, 1.0);
        float grad = pow(t, 2.2);
        vec3 floorGray = vec3(0.020, 0.024, 0.028);
        vec3 lipGray   = vec3(0.28, 0.31, 0.33);
        vec3 ductCol   = mix(floorGray, lipGray, grad);
        float rimLine  = 1.0 - smoothstep(0.0, 0.14, abs(vWorldPos.y));
        float cornerAo = 0.84 + 0.16 * smoothstep(0.0, 0.06, min(vUv.x, 1.0 - vUv.x));
        ductCol = ductCol * cornerAo + vec3(0.10, 0.12, 0.12) * rimLine;
        fragColor = vec4(ductCol, 1.0);
      }
    }
  `;
  shaftProg = createProgram(gl, shaftVS, shaftFS);

  const dShaft = buildWallElevatorShaftGeometry();
  shaftDuctVertCount = dShaft.vertCount;
  shaftDuctVao = gl.createVertexArray();
  gl.bindVertexArray(shaftDuctVao);

  const sdPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sdPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dShaft.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const sdUvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sdUvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dShaft.uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

  const sdFloorBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sdFloorBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dShaft.isFloor, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);

  const hShaft = buildWallHatchGeometry();
  shaftHatchVertCount = hShaft.vertCount;
  shaftHatchVao = gl.createVertexArray();
  gl.bindVertexArray(shaftHatchVao);

  const shPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, shPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, hShaft.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const shMetaBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, shMetaBuf);
  gl.bufferData(gl.ARRAY_BUFFER, hShaft.meta, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

  gl.disableVertexAttribArray(2);

  // SHADER 9: 3D CONSOLE FIGURINE (BREATHING + RANDOM FRIENDLY WAVE)
  const figurineVS = `#version 300 es
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNormal;
    layout(location=2) in vec3 aColor;
    layout(location=3) in float aPartId;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform vec3 uBasePos;
    uniform float uBreath;
    uniform float uWaveRaise;
    uniform float uWaveSwing;
    uniform float uStandAmt;
    uniform float uCheerAmt;
    uniform float uDanceAmt;
    uniform float uDancePhase;
    out vec3 vWorldPos;
    out vec3 vNormal;
    out vec3 vColor;
    out float vLocalY;

    vec3 rotX(vec3 v, float a) {
      float c = cos(a), s = sin(a);
      return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);
    }
    vec3 rotZ(vec3 v, float a) {
      float c = cos(a), s = sin(a);
      return vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z);
    }

    void main() {
      vec3 p = aPos;
      vec3 n = aNormal;
      float breathLift = uBreath * 0.042;
      float standLift = uStandAmt * 0.73;
      // Fist-pump cycle (~0.7s): 0 = arm low/forward, 1 = arm thrust high overhead
      float pump = 0.5 + 0.5 * sin(uDancePhase * 0.8 - 1.5708);
      float cheerBounce = pump * 0.06 * uCheerAmt;
      float danceBounce = abs(sin(uDancePhase)) * 0.11 * uDanceAmt;
      float danceSway = sin(uDancePhase * 0.5) * 0.10 * uDanceAmt;
      float sideSwing = sin(uDancePhase);
      int pid = int(floor(aPartId + 0.5));

      if (pid == 0 || pid == 5 || pid == 6) {
        // Stand up: straighten knees (shins swing forward in line with thighs), then swing
        // the whole straight leg down from the hip so feet plant flat on the console
        float legA = uStandAmt * 1.5708;
        vec3 hip = vec3(0.0, 0.18, 0.06);
        if (pid == 6) {
          vec3 knee = vec3(p.x, 0.16, 0.47);
          p = knee + rotX(p - knee, -legA);
          n = rotX(n, -legA);
        }
        if (pid == 5 || pid == 6) {
          p = hip + rotX(p - hip, legA);
          n = rotX(n, legA);
        }
        p.y += standLift + danceBounce * 0.35 + cheerBounce * 0.35;
        p.x += danceSway * 0.35;
      } else if (pid == 1) {
        // Torso gently breathes, rises to stand, and sways/bounces during dance
        p.x *= 1.0 + uBreath * 0.028;
        p.z *= 1.0 + uBreath * 0.036;
        p.y = 0.28 + (p.y - 0.28) * (1.0 + uBreath * 0.045);
        p.y += standLift + cheerBounce + danceBounce;
        p.x += danceSway;
      } else if (pid == 2) {
        // Head + nose + hat ride torso breath, tilt on wave/cheer, and bob to the dance
        vec3 neck = vec3(0.0, 0.94, 0.0);
        float tilt = uWaveSwing * 0.07 * uWaveRaise + sin(uDancePhase * 0.5) * 0.11 * uDanceAmt;
        p = neck + rotZ(p - neck, tilt);
        n = rotZ(n, tilt);
        p.y += breathLift + standLift + cheerBounce + danceBounce;
        p.x += danceSway;
      } else if (pid == 3) {
        // Right arm (viewer's left): idle wave, high one-hand cheer, or side-to-side dance forearm swing
        vec3 sh = vec3(-0.42, 0.78, 0.0);
        float waveZ = -(uWaveRaise * 2.35) + uWaveSwing * 0.38 * uWaveRaise;
        // Full-arm fist pump: whole arm swings from shoulder between ~100deg and ~165deg
        float cheerZ = -uCheerAmt * (1.75 + 1.15 * pump);
        float danceZ = -(uDanceAmt * 1.45) + sideSwing * 0.62 * uDanceAmt;
        float az = waveZ + cheerZ + danceZ;
        float ax = -0.22 * uWaveRaise - uCheerAmt * (0.15 + 0.50 * (1.0 - pump)) - 0.55 * uDanceAmt;
        vec3 rel = rotZ(rotX(p - sh, ax), az);
        n = rotZ(rotX(n, ax), az);
        p = sh + rel;
        p.y += breathLift * 0.85 + standLift + cheerBounce + danceBounce;
        p.x += danceSway;
      } else if (pid == 4) {
        // Left arm (viewer's right): rests on idle/cheer, swings side-to-side together with right arm on dance
        if (uDanceAmt > 0.001) {
          vec3 sh = vec3(0.42, 0.76, 0.0);
          float az = (uDanceAmt * 1.45) + sideSwing * 0.62 * uDanceAmt;
          float ax = -0.55 * uDanceAmt;
          vec3 rel = rotZ(rotX(p - sh, ax), az);
          n = rotZ(rotX(n, ax), az);
          p = sh + rel;
        }
        p.y += breathLift * 0.65 + standLift + cheerBounce + danceBounce;
        p.x += danceSway;
      }

      vec3 wp = uBasePos + p * 2.0;
      vWorldPos = wp;
      vNormal = normalize(n);
      vColor = aColor;
      vLocalY = p.y;
      gl_Position = uProj * uView * vec4(wp, 1.0);
    }
  `;
  const figurineFS = `#version 300 es
    precision highp float;
    precision highp int;
    in vec3 vWorldPos;
    in vec3 vNormal;
    in vec3 vColor;
    in float vLocalY;
    uniform vec3 uCameraPos;
    out vec4 fragColor;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 L = normalize(vec3(0.28, 0.88, 0.52));
      vec3 V = normalize(uCameraPos - vWorldPos);
      vec3 H = normalize(L + V);

      float NdotL = max(dot(N, L), 0.0);
      float NdotH = max(dot(N, H), 0.0);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

      // Matte vinyl/resin studio lighting
      vec3 skyAmb = vec3(0.98, 0.98, 0.95);
      vec3 feltAmb = vec3(0.14, 0.24, 0.19);
      vec3 ambient = mix(feltAmb, skyAmb, N.y * 0.5 + 0.5) * 0.58;
      float spec = pow(NdotH, 28.0) * 0.16;
      float rim = fresnel * 0.20;
      float baseAo = smoothstep(0.0, 0.22, vLocalY) * 0.22 + 0.78;

      vec3 col = (vColor * (ambient + NdotL * 0.58) + vec3(spec + rim)) * baseAo;
      fragColor = vec4(col, 1.0);
    }
  `;
  figurineProg = createProgram(gl, figurineVS, figurineFS);

  const figGeom = buildConsoleFigurineGeometry();
  figurineIndexCount = figGeom.indices.length;
  figurineVao = gl.createVertexArray();
  gl.bindVertexArray(figurineVao);

  const fPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, fPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, figGeom.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const fNormBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, fNormBuf);
  gl.bufferData(gl.ARRAY_BUFFER, figGeom.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const fColBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, fColBuf);
  gl.bufferData(gl.ARRAY_BUFFER, figGeom.colors, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);

  const fPartBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, fPartBuf);
  gl.bufferData(gl.ARRAY_BUFFER, figGeom.partIds, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);

  const fIdxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, fIdxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, figGeom.indices, gl.STATIC_DRAW);

  gl.bindVertexArray(null);
  setupCanvasInteractions(canvas);
  window.addEventListener('resize', () => {
    syncCanvasResolution(canvas);
    requestTableRedraw();
  });
}

// SEAT BASIS: every seat is a 90° turn of Seat 0 (South) around +Y. Write layouts once in Seat-0
// local coords (u = left→right, v = toward the owner) and rotate: 0 South, 1 East, 2 North, 3 West.
function seatRot(s, [x, y, z]) {
  return s === 0 ? [x, y, z] : s === 1 ? [z, y, -x] : s === 2 ? [-x, y, -z] : [-z, y, x];
}
// Seat-0 flat tile bases [X, Y, Z]: face-up upright, face-up sideways (called/Riichi), face-down
const FLAT_BASIS = { up: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], side: [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], down: [[1, 0, 0], [0, 0, 1], [0, -1, 0]] };
function seatBasis(s, key) { return FLAT_BASIS[key].map(v => seatRot(s, v)); }

// Shared 3D Transform Helper for Physical Wall Stacks (with Dual-Side Dead Wall Separation!)
function getWallStackWorldTransform(sIdx, isTop = true) {
  const wallDist = 17.88;
  const stackStep = TILE_W;
  const wallRise = (state.wallRiseProgress !== undefined) ? state.wallRiseProgress : 1.0;
  const wallBreak = (state.wallBreakProgress !== undefined) ? state.wallBreakProgress : 1.0;
  const wallYOffset = (1.0 - wallRise) * -8.5;

  const stData = tableStacks[sIdx];
  const wallIdx = Math.floor(sIdx / 17); // 0=South, 1=East, 2=North, 3=West
  const st = sIdx % 17; // 0..16

  const loopIdx = clockwiseLoop.indexOf(sIdx);
  const distFromBreak = (loopIdx - breakInfo.breakIdxInLoop + 68) % 68;
  // distFromBreak:
  // 0..60  = Live Deck Wall (0 is draw head right after break; 60 is live wall tail right before Dead Wall)
  // 61..67 = 7-Stack Dead Wall (王牌: 61 is back-end of Dead Wall; 67 is Rinshan stack adjacent to break)

  let clockwiseShift = 0;
  let radialStep = 0;
  if (wallBreak > 0.001) {
    const isDeadWall = (stData && stData.isKingWall) || (distFromBreak >= 61);
    const headWall = Math.floor(clockwiseLoop[breakInfo.breakIdxInLoop] / 17);
    const tailKingWall = Math.floor(clockwiseLoop[(breakInfo.breakIdxInLoop - 7 + 68) % 68] / 17);

    if (isDeadWall) {
      // Step the 7-stack Dead Wall slightly outward (+0.32u) & center it between its front and back gaps
      radialStep = 0.32 * wallBreak;
      clockwiseShift = 0.0;
    } else {
      // Gap 1 (Front Break): Live Wall stacks on the broken wall after the break shift clockwise (+1.10 * stackStep)
      // Gap 2 (Back Break): Live Wall stacks on the same wall behind the Dead Wall shift counter-clockwise (-1.10 * stackStep)
      if (wallIdx === headWall && distFromBreak < 17) {
        clockwiseShift = 1.10 * stackStep * wallBreak;
      } else if (wallIdx === tailKingWall && distFromBreak >= 44 && distFromBreak <= 60) {
        clockwiseShift = -1.10 * stackStep * wallBreak;
      }
    }
  }

  const effWallDist = wallDist + radialStep;
  let wx = 0, wz = 0;
  let Xaxis = [1, 0, 0];
  let Yaxis = [0, 0, -1];
  let Zaxis = [0, -1, 0];

  if (wallIdx === 0) {
    // Seat 0 Wall (Bottom, Z = +effWallDist): Clockwise is -X (st: 16 -> 0)
    wx = -8.0 * stackStep + st * stackStep - clockwiseShift;
    wz = effWallDist;
    Xaxis = [1, 0, 0]; Yaxis = [0, 0, -1]; Zaxis = [0, -1, 0];
  } else if (wallIdx === 1) {
    // Seat 1 Wall (Right, X = +effWallDist): Clockwise is +Z (st: 0 -> 16)
    wx = effWallDist;
    wz = -8.0 * stackStep + st * stackStep + clockwiseShift;
    Xaxis = [0, 0, -1]; Yaxis = [-1, 0, 0]; Zaxis = [0, -1, 0];
  } else if (wallIdx === 2) {
    // Seat 2 Wall (Top, Z = -effWallDist): Clockwise is +X (st: 0 -> 16)
    wx = -8.0 * stackStep + st * stackStep + clockwiseShift;
    wz = -effWallDist;
    Xaxis = [1, 0, 0]; Yaxis = [0, 0, 1]; Zaxis = [0, -1, 0];
  } else if (wallIdx === 3) {
    // Seat 3 Wall (Left, X = -effWallDist): Clockwise is -Z (st: 16 -> 0)
    wx = -effWallDist;
    wz = -8.0 * stackStep + st * stackStep - clockwiseShift;
    Xaxis = [0, 0, 1]; Yaxis = [1, 0, 0]; Zaxis = [0, -1, 0];
  }

  const wy = (isTop ? TILE_D * 1.5 : TILE_D * 0.5) + wallYOffset;
  return { x: wx, y: wy, z: wz, wallIdx, wallYOffset, Xaxis, Yaxis, Zaxis };
}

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
  const canShowTurnHighlight = state.currentTurn === 0 && (state.hands[0].length % 3 === 2) && !state.discardAnim && !state.drawAnim && !state.roundOver;
  const bestT34 = (state.showSensei && canShowTurnHighlight && analysis.options.length > 0)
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
  const rev0 = (state.handRevealProgress && state.handRevealProgress[0]) || 0;
  const theta0 = rev0 * (Math.PI * 0.5);
  const c0 = Math.cos(theta0), sn0 = Math.sin(theta0);

  for (let i = 0; i < pHand.length; i++) {
    const t = pHand[i];
    const tsumoGap = (i === pHand.length - 1 && pHand.length % 3 === 2) ? 0.65 : 0;
    const x = startX + i * spacing + tsumoGap;
    const lift = (rev0 > 0.01) ? 0 : (state.hoverLiftProgress[i] || 0);
    const y = (TILE_H * 0.5 * c0 + TILE_D * 0.5 * sn0) + lift * 0.45;
    const z = handDist - sn0 * 0.9; // Tips forward slightly toward river when revealed

    playerHandHitBoxes.push({ index: i, x, y, z });
    if (state.drawAnim && state.drawAnim.seat === 0 && state.drawAnim.tile && state.drawAnim.tile.uid === t.uid) continue;

    // Upright (theta=0): Y=[0,1,0], Z=[0,0,1]; Flat revealed (theta=pi/2): Y=[0,0,-1], Z=[0,1,0]
    const Xaxis = [1, 0, 0];
    const Yaxis = [0, c0, -sn0];
    const Zaxis = [0, sn0, c0];
    const tileKey = t.t34 + (t.isAka ? '_a' : '');
    let isBest = 0.0;
    if (state.riichiPending) {
      isBest = viableRiichiKeys.has(tileKey) ? 1.0 : 0.0;
    } else if (state.showSensei && state.currentTurn === 0 && t.t34 === bestT34 && !state.riichiDeclared[0] && rev0 === 0) {
      isBest = 1.0;
    }

    pushInstanceFromBasis(x, y, z, Xaxis, Yaxis, Zaxis, t.t34, t.isAka, isBest);
  }

  // Authentic Japanese Riichi Meld Layout for ALL 4 Seats (s = 0..3):
  // Each seat's melds start at their right-hand corner (u = 21.5) and build leftward (u decreasing)
  const meldDist = handDist - 2.8;
  const meldGap = 0.65;

  function pushMeldTileForSeat(seat, uCenter, vDist, isRotated, isFacedown, t34, isAka, yOffset = 0) {
    const [wx, , wz] = seatRot(seat, [uCenter, 0, vDist]);
    const [Xaxis, Yaxis, Zaxis] = seatBasis(seat, isFacedown ? 'down' : isRotated ? 'side' : 'up');
    pushInstanceFromBasis(wx, TILE_D * 0.5 + yOffset, wz, Xaxis, Yaxis, Zaxis, isFacedown ? 0 : t34, isFacedown ? false : isAka, 0);
  }

  for (let s = 0; s < 4; s++) {
    let currentRight = 21.5;
    const sMelds = state.melds[s] || [];
    for (let mIdx = 0; mIdx < sMelds.length; mIdx++) {
      const m = sMelds[mIdx];
      const slam = state.meldSlamAnims && state.meldSlamAnims[`${s}_${mIdx}`];
      const yOffset = slam ? (slam.yOffset || 0) : 0;
      const mW = (m.type === 'ankan')
        ? (m.tiles.length * TILE_W)
        : (1 * TILE_H + (m.tiles.length - 1) * TILE_W);
      let curU = currentRight - mW;

      if (m.type === 'ankan') {
        for (let k = 0; k < m.tiles.length; k++) {
          const mt = m.tiles[k];
          const isFacedown = (k === 0 || k === 3);
          pushMeldTileForSeat(s, curU + TILE_W * 0.5, meldDist, false, isFacedown, mt.t34, mt.isAka, yOffset);
          curU += TILE_W;
        }
      } else {
        for (let k = 0; k < m.tiles.length; k++) {
          const mt = m.tiles[k];
          const rotated = (k === 0);
          const tw = rotated ? TILE_H : TILE_W;
          pushMeldTileForSeat(s, curU + tw * 0.5, meldDist, rotated, false, mt.t34, mt.isAka, yOffset);
          curU += tw;
        }
      }
      currentRight = (currentRight - mW) - meldGap;
    }
  }

  // -----------------------------------------------------------------------
  // 2. FOUR DISCARD PONDS (河) — 6 TILES WIDE, FLUSH, FACE-UP (layout lives in getDiscardTarget)
  // -----------------------------------------------------------------------
  for (let s = 0; s < 4; s++) {
    const list = state.discards[s];
    for (let dIdx = 0; dIdx < list.length; dIdx++) {
      if (state.discardAnim && state.discardAnim.seat === s && dIdx === list.length - 1) continue;
      const dt = list[dIdx], d = getDiscardTarget(s, dIdx, dt.sideways);
      pushInstanceFromBasis(d.x, d.y, d.z, d.Xaxis, d.Yaxis, d.Zaxis, dt.t34, dt.isAka, 0);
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

  // Parabolic Draw Tween in flight from Wall to Hand (Supported for all 4 players!)
  if (state.drawAnim) {
    const da = state.drawAnim;
    const showFace = (da.seat === 0) || (state.currentPreset !== 'pro' && (state.yawDeg || 0) >= -5);
    pushInstanceFromBasis(
      da.x, da.y, da.z,
      da.Xaxis, da.Yaxis, da.Zaxis,
      showFace ? da.tile.t34 : 0,
      showFace ? da.tile.isAka : false,
      0
    );
  }

  // -----------------------------------------------------------------------
  // 3. OFFICIAL M-LEAGUE PHYSICAL WALLS: 17 STACKS OF 2 PER SIDE (68 STACKS = 136 TILES)
  // Dynamic Dealer Dice Break & Dual-Gap Separated King's Wall (王牌)!
  // -----------------------------------------------------------------------
  const doraRevealed = (state.doraRevealed !== undefined) ? state.doraRevealed : true;
  const uraProg = (state.uraRevealProgress !== undefined) ? state.uraRevealProgress : 0.0;
  const wallRiseCheck = (state.wallRiseProgress !== undefined) ? state.wallRiseProgress : 1.0;

  for (let sIdx = 0; sIdx < 68; sIdx++) {
    if (wallRiseCheck <= 0.02) continue;
    const stData = tableStacks[sIdx];
    if (!stData) continue;

    const tf = getWallStackWorldTransform(sIdx, false);
    const { x: wx, z: wz, wallIdx, wallYOffset, Xaxis, Yaxis, Zaxis } = tf;

    // Face-up orientation for this wall (used by Dora and revealed Ura-Dora indicators)
    const [dX, dY, dZ] = seatBasis(wallIdx, 'up');

    // Outward normal (away from table center) to slide the top Dora over and place the Ura-Dora beside it
    const [outX, , outZ] = seatRot(wallIdx, [0, 0, 1]);
    const isRevealingUra = doraRevealed && stData.isDoraIndicator && uraProg > 0.001;
    const shiftDist = (TILE_H * 0.56) * uraProg;

    // Bottom tile of stack (flips face-up & slides inward when Ura-Dora is revealed on Riichi win!)
    if (!stData.bottomDrawn) {
      if (isRevealingUra && stData.bottomTile) {
        const bx = wx - outX * shiftDist;
        const bz = wz - outZ * shiftDist;
        if (uraProg > 0.45) {
          pushInstanceFromBasis(bx, TILE_D * 0.5 + wallYOffset, bz, dX, dY, dZ, stData.bottomTile.t34, stData.bottomTile.isAka, 0);
        } else {
          pushInstanceFromBasis(bx, TILE_D * 0.5 + wallYOffset, bz, Xaxis, Yaxis, Zaxis, 0, false, 0);
        }
      } else {
        pushInstanceFromBasis(wx, TILE_D * 0.5 + wallYOffset, wz, Xaxis, Yaxis, Zaxis, 0, false, 0);
      }
    }

    // Top tile of stack (slides outward & steps down to table level when Ura-Dora is revealed beneath it!)
    if (!stData.topDrawn) {
      if (doraRevealed && stData.isDoraIndicator && stData.topTile) {
        const tx = wx + outX * shiftDist;
        const tz = wz + outZ * shiftDist;
        const ty = (TILE_D * (1.5 - 1.0 * uraProg)) + wallYOffset;
        pushInstanceFromBasis(tx, ty, tz, dX, dY, dZ, stData.topTile.t34, stData.topTile.isAka, 0);
      } else {
        pushInstanceFromBasis(wx, TILE_D * 1.5 + wallYOffset, wz, Xaxis, Yaxis, Zaxis, 0, false, 0);
      }
    }
  }

  // -----------------------------------------------------------------------
  // 4. OPPONENTS' CLOSED HANDS — STANDING UPRIGHT OR FALLING FORWARD WHEN REVEALED (倒牌)
  // - North (Seat 2, across) & East (Seat 1, right) always render (including in Pro View).
  // - West (Seat 3, left) is hidden in Pro View (since the over-the-shoulder camera is behind West) unless revealed!
  // -----------------------------------------------------------------------
  const oppDist = 24.5;
  for (const s of [2, 3, 1]) {
    const rev = (state.handRevealProgress && state.handRevealProgress[s]) || 0;
    if (s === 3 && (state.currentPreset === 'pro' || (state.yawDeg || 0) < -5) && rev <= 0.01) continue;
    const th = rev * (Math.PI * 0.5), c = Math.cos(th), sn = Math.sin(th);
    const y = TILE_H * 0.5 * c + TILE_D * 0.5 * sn, v = oppDist - sn * 0.9;
    // Seat-0 local basis tipping forward by th, rotated into this seat's frame
    const Xaxis = seatRot(s, [1, 0, 0]), Yaxis = seatRot(s, [0, c, -sn]), Zaxis = seatRot(s, [0, sn, c]);
    const hand = state.hands[s], half = (hand.length - 1) * TILE_W * 0.5, uSign = s === 3 ? -1 : 1;
    for (let i = 0; i < hand.length; i++) {
      const t = hand[i];
      if (state.drawAnim && state.drawAnim.seat === s && state.drawAnim.tile && state.drawAnim.tile.uid === t.uid) continue;
      const [x, , z] = seatRot(s, [uSign * (half - i * TILE_W), 0, v]);
      pushInstanceFromBasis(x, y, z, Xaxis, Yaxis, Zaxis, t.t34, t.isAka, rev > 0.8 ? 0.35 : 0);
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
// 9. TELEPHOTO CAMERA & RENDER LOOP (UNIFORM BOARD SCALE + MOBILE AUTO-FIT)
// -------------------------------------------------------------------------
const REF_VIEWPORT_H = 580;
const MIN_FULL_TABLE_W = 920;

function syncCanvasResolution(canvas) {
  if (!canvas) return;
  const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 2.5);
  const cssW = canvas.clientWidth || 1120;
  const cssH = canvas.clientHeight || REF_VIEWPORT_H;
  const targetW = Math.max(1, Math.round(cssW * dpr));
  const targetH = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
}

function getCameraMatrices() {
  const canvas = document.getElementById('webgl-table-canvas');
  syncCanvasResolution(canvas);
  const cssW = canvas.clientWidth || 1120;
  const cssH = canvas.clientHeight || REF_VIEWPORT_H;
  const aspect = cssW / Math.max(1, cssH);

  // Lock world-to-pixel scale on desktop (>= 920px) so resizing never stretches or changes tile/board size;
  // smoothly scale down on mobile/narrow viewports (< 920px) so the full table and 14-tile hand always fit.
  const mobileFit = Math.min(1.0, cssW / MIN_FULL_TABLE_W);
  const viewScale = (cssH / REF_VIEWPORT_H) / mobileFit;

  const fovRad = (state.fovDeg * Math.PI) / 180;
  const effectiveFovRad = 2.0 * Math.atan(Math.tan(fovRad * 0.5) * viewScale);
  const dPitch = state.isOrtho ? 0 : (state.dragPitchDeg || 0);
  const dYaw = state.isOrtho ? 0 : (state.dragYawDeg || 0);
  const effPitchDeg = Math.max(26, Math.min(78, (state.pitchDeg || 43) + dPitch));
  const pitchRad = (effPitchDeg * Math.PI) / 180;
  const effYawDeg = (state.yawDeg || 0) + dYaw;
  const yawRad = (effYawDeg * Math.PI) / 180;
  const baseDist = state.isOrtho ? 52 : (24.5 / Math.tan(fovRad * 0.5));

  // Smoothly blend between Centered Broadcast (blend=0) and Pro View (blend=1) with no threshold snap
  const blend = Math.min(1, Math.abs(state.yawDeg || 0) / 28);

  const bTarget = [0, 0.2, state.isOrtho ? 1.8 : 6.2];
  const bHorizDist = Math.cos(pitchRad) * baseDist + 3.6;
  const bRelZ = bHorizDist - bTarget[2];
  const bEye = [
    bTarget[0] + bRelZ * Math.sin(yawRad),
    Math.sin(pitchRad) * baseDist,
    bTarget[2] + bRelZ * Math.cos(yawRad)
  ];

  const pTarget = [3.2, 0.4, 12.4];
  const pDist = baseDist * 0.58;
  const pHD = pDist * Math.cos(pitchRad);
  const pEye = [
    pTarget[0] + pHD * Math.sin(yawRad),
    pTarget[1] + pDist * Math.sin(pitchRad),
    pTarget[2] + pHD * Math.cos(yawRad)
  ];

  const target = [
    bTarget[0] + (pTarget[0] - bTarget[0]) * blend,
    bTarget[1] + (pTarget[1] - bTarget[1]) * blend,
    bTarget[2] + (pTarget[2] - bTarget[2]) * blend
  ];
  const eye = [
    bEye[0] + (pEye[0] - bEye[0]) * blend,
    bEye[1] + (pEye[1] - bEye[1]) * blend,
    bEye[2] + (pEye[2] - bEye[2]) * blend
  ];

  // Hard anti-peek geometric clamp: opponent standing hands sit at X=±24.5 (facing outward)
  // and Z=-24.5 (facing -Z). Keeping eye strictly inside X∈[-21.5, 21.5] and Z>=12 guarantees
  // the camera can NEVER angle behind left, right, or across opponents to see their concealed faces.
  if (Math.abs(state.dragYawDeg || 0) > 0.01 || Math.abs(state.dragPitchDeg || 0) > 0.01) {
    eye[0] = Math.max(-21.5, Math.min(21.5, eye[0]));
    eye[2] = Math.max(12.0, eye[2]);
  }

  const view = mat4LookAt(eye, target, [0, 1, 0]);
  const orthoHalfH = 21.5 * viewScale;

  const proj = state.isOrtho
    ? mat4Ortho(-orthoHalfH * aspect, orthoHalfH * aspect, -orthoHalfH, orthoHalfH, 1.0, 260.0)
    : mat4Perspective(effectiveFovRad, aspect, 2.0, 280.0);

  return { proj, view, eye, mobileFit };
}

function renderWebGLScene() {
  if (!gl) return;
  syncCanvasResolution(gl.canvas);
  updateInstancedSceneBuffers();

  gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // Pass 0: Fullscreen Animated GameCube / Vaporwave Background
  if (bgProg && bgVao) {
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(bgProg);
    gl.uniform1f(gl.getUniformLocation(bgProg, "uTime"), performance.now());
    gl.uniform1i(gl.getUniformLocation(bgProg, "uBgStyle"), state.bgStyle === "vapor" ? 1 : 0);
    gl.bindVertexArray(bgVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.enable(gl.DEPTH_TEST);
  }

  const { proj, view, eye } = getCameraMatrices();

  const isRex3 = state.tableStyle === 'rex3' ? 1 : 0;
  const wallRise = (state.wallRiseProgress !== undefined) ? state.wallRiseProgress : 1.0;
  const hatchFlip = (state.hatchFlipProgress !== undefined) ? state.hatchFlipProgress : 1.0;
  const shaftOpen = (wallRise < 0.999 || hatchFlip < 0.999) ? 1 : 0;

  // Pass 1: Emerald Green Felt Mat (cuts 4 rectangular voids during dealing/wall rise)
  gl.useProgram(matProg);
  gl.uniformMatrix4fv(gl.getUniformLocation(matProg, 'uProj'), false, proj);
  gl.uniformMatrix4fv(gl.getUniformLocation(matProg, 'uView'), false, view);
  gl.uniform3fv(gl.getUniformLocation(matProg, 'uFeltColor'), state.feltColor);
  gl.uniform1i(gl.getUniformLocation(matProg, 'uTableStyle'), isRex3);
  gl.uniform1i(gl.getUniformLocation(matProg, 'uShaftOpen'), shaftOpen);
  gl.bindVertexArray(matVao);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  // Pass 1B: Sculpted 3D Green & White Swirl AMOS REX III Outer Frame (when active)
  if (isRex3 && rexRimProg && rexRimVao) {
    gl.useProgram(rexRimProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(rexRimProg, 'uProj'), false, proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(rexRimProg, 'uView'), false, view);
    gl.uniform3fv(gl.getUniformLocation(rexRimProg, 'uCameraPos'), eye);
    gl.bindVertexArray(rexRimVao);
    gl.drawElements(gl.TRIANGLES, rexRimIndexCount, gl.UNSIGNED_SHORT, 0);
  }

  // Pass 1C: Wall-Elevator Black Air Ducts & Flipping Real-Felt Hatches (ONLY during dealing/rise)
  if (shaftOpen && shaftProg && shaftDuctVao && shaftHatchVao) {
    gl.useProgram(shaftProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(shaftProg, 'uProj'), false, proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(shaftProg, 'uView'), false, view);
    gl.uniform3fv(gl.getUniformLocation(shaftProg, 'uFeltColor'), state.feltColor);
    gl.uniform1i(gl.getUniformLocation(shaftProg, 'uTableStyle'), isRex3);
    gl.uniform1f(gl.getUniformLocation(shaftProg, 'uHatchFlip'), hatchFlip);

    // 4 black textured duct shafts pointing to the floor
    gl.uniform1i(gl.getUniformLocation(shaftProg, 'uIsHatch'), 0);
    gl.bindVertexArray(shaftDuctVao);
    gl.drawArrays(gl.TRIANGLES, 0, shaftDuctVertCount);

    // Real felt hatch covers flipping up flat after the walls rise
    if (hatchFlip > 0.001) {
      gl.uniform1i(gl.getUniformLocation(shaftProg, 'uIsHatch'), 1);
      gl.bindVertexArray(shaftHatchVao);
      gl.drawArrays(gl.TRIANGLES, 0, shaftHatchVertCount);
    }
  }

  // Pass 2: Raised 3D Central AMOS Console
  gl.useProgram(centerProg);
  gl.uniformMatrix4fv(gl.getUniformLocation(centerProg, 'uProj'), false, proj);
  gl.uniformMatrix4fv(gl.getUniformLocation(centerProg, 'uView'), false, view);
  gl.uniform1i(gl.getUniformLocation(centerProg, 'uTableStyle'), isRex3);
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

  // Pass 4: 3D Parlor Dice Roll on Central AMOS Console
  if (state.diceAnim && state.diceAnim.dice && diceProg && diceVao) {
    gl.useProgram(diceProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(diceProg, 'uProj'), false, proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(diceProg, 'uView'), false, view);
    gl.uniform3fv(gl.getUniformLocation(diceProg, 'uCameraPos'), eye);
    const modelLoc = gl.getUniformLocation(diceProg, 'uModel');
    gl.bindVertexArray(diceVao);
    for (const d of state.diceAnim.dice) {
      const sc = d.scale !== undefined ? d.scale : 1.0;
      if (sc <= 0.005) continue;
      const X = [d.Xaxis[0] * sc, d.Xaxis[1] * sc, d.Xaxis[2] * sc];
      const Y = [d.Yaxis[0] * sc, d.Yaxis[1] * sc, d.Yaxis[2] * sc];
      const Z = [d.Zaxis[0] * sc, d.Zaxis[1] * sc, d.Zaxis[2] * sc];
      const mat = new Float32Array(composeMatrixFromBasis(d.x, d.y, d.z, X, Y, Z));
      gl.uniformMatrix4fv(modelLoc, false, mat);
      gl.drawElements(gl.TRIANGLES, diceIndexCount, gl.UNSIGNED_SHORT, 0);
    }
  }

  // Pass 5: 3D Sapphire-Blue Crystal Riichi Sticks resting on Center Console
  if (stickProg && stickVao && state.riichiDeclared) {
    const anyRiichi = state.riichiDeclared.some(Boolean);
    if (anyRiichi) {
      gl.useProgram(stickProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(stickProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(stickProg, 'uView'), false, view);
      gl.uniform3fv(gl.getUniformLocation(stickProg, 'uCameraPos'), eye);
      gl.uniform1f(gl.getUniformLocation(stickProg, 'uTime'), performance.now());
      const modelLoc = gl.getUniformLocation(stickProg, 'uModel');
      gl.bindVertexArray(stickVao);

      for (let s = 0; s < 4; s++) {
        if (!state.riichiDeclared[s]) continue;
        const anim = state.riichiStickAnims && state.riichiStickAnims[s];
        const yOff = anim ? (anim.yOffset || 0) : 0;
        const sc = anim && anim.scale !== undefined ? anim.scale : 1.0;
        const pitch = anim ? (anim.pitchRad || 0) : 0;
        const roll = anim ? (anim.rollRad || 0) : 0;
        const [bx, , bz] = seatRot(s, [0, 0, CONSOLE_STICK_R]);
        const restY = CONSOLE_H + STICK_H * 0.5;
        const X = seatRot(s, rotateVec3World([sc, 0, 0], pitch, 0, roll));
        const Y = seatRot(s, rotateVec3World([0, sc, 0], pitch, 0, roll));
        const Z = seatRot(s, rotateVec3World([0, 0, sc], pitch, 0, roll));
        const mat = new Float32Array(composeMatrixFromBasis(bx, restY + yOff, bz, X, Y, Z));
        gl.uniformMatrix4fv(modelLoc, false, mat);
        gl.drawElements(gl.TRIANGLES, stickIndexCount, gl.UNSIGNED_SHORT, 0);
      }
    }
  }

  // Pass 5B: Seated 3D Console Figurine (front-left corner on Seat 0's side, facing +Z)
  if (figurineProg && figurineVao) {
    const fState = evalFigurineState(performance.now());
    gl.useProgram(figurineProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(figurineProg, 'uProj'), false, proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(figurineProg, 'uView'), false, view);
    gl.uniform3f(gl.getUniformLocation(figurineProg, 'uBasePos'), -4.05, CONSOLE_H, 4.88);
    gl.uniform3fv(gl.getUniformLocation(figurineProg, 'uCameraPos'), eye);
    gl.uniform1f(gl.getUniformLocation(figurineProg, 'uBreath'), fState.breath);
    gl.uniform1f(gl.getUniformLocation(figurineProg, 'uWaveRaise'), fState.waveRaise);
    gl.uniform1f(gl.getUniformLocation(figurineProg, 'uWaveSwing'), fState.waveSwing);
    gl.uniform1f(gl.getUniformLocation(figurineProg, 'uStandAmt'), fState.standAmt);
    gl.uniform1f(gl.getUniformLocation(figurineProg, 'uCheerAmt'), fState.cheerAmt);
    gl.uniform1f(gl.getUniformLocation(figurineProg, 'uDanceAmt'), fState.danceAmt);
    gl.uniform1f(gl.getUniformLocation(figurineProg, 'uDancePhase'), fState.dancePhase);
    gl.bindVertexArray(figurineVao);
    gl.drawElements(gl.TRIANGLES, figurineIndexCount, gl.UNSIGNED_SHORT, 0);
  }

  // Pass 6: Soft 3D Dust Cloud Puffs (billboarded alpha quads)
  if (dustProg && dustVao && state.dustParticles && state.dustParticles.length > 0) {
    const pCount = Math.min(MAX_DUST, state.dustParticles.length);
    for (let i = 0; i < pCount; i++) {
      const p = state.dustParticles[i];
      const u = Math.min(1, p.age / Math.max(0.01, p.life));
      const easeOut = 1 - Math.pow(1 - u, 2.2);
      const size = p.startSize + (p.endSize - p.startSize) * easeOut;
      const fade = Math.sin(Math.min(1, u * 4.5) * Math.PI * 0.5) * Math.pow(1 - u, 1.55);
      dustPosSizeData[i * 4 + 0] = p.x;
      dustPosSizeData[i * 4 + 1] = p.y;
      dustPosSizeData[i * 4 + 2] = p.z;
      dustPosSizeData[i * 4 + 3] = size;
      dustColorAlphaData[i * 4 + 0] = p.color[0];
      dustColorAlphaData[i * 4 + 1] = p.color[1];
      dustColorAlphaData[i * 4 + 2] = p.color[2];
      dustColorAlphaData[i * 4 + 3] = p.alpha * fade;
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    gl.useProgram(dustProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(dustProg, 'uProj'), false, proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(dustProg, 'uView'), false, view);
    gl.uniform3f(gl.getUniformLocation(dustProg, 'uCamRight'), view[0], view[4], view[8]);
    gl.uniform3f(gl.getUniformLocation(dustProg, 'uCamUp'), view[1], view[5], view[9]);

    gl.bindVertexArray(dustVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, dustInstancePosSizeBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, dustPosSizeData.subarray(0, pCount * 4));
    gl.bindBuffer(gl.ARRAY_BUFFER, dustInstanceColorAlphaBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, dustColorAlphaData.subarray(0, pCount * 4));
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, pCount);

    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  gl.bindVertexArray(null);
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = lastAnimNow ? Math.min(0.05, Math.max(0.001, (now - lastAnimNow) * 0.001)) : 0.016;
  lastAnimNow = now;
  const activeTweens = tweenGroup.update(now);
  const hasDust = updateDustParticles(dt);
  const isWaving = figurineAnim.waveStart >= 0 && (now - figurineAnim.waveStart) < figurineAnim.waveDuration;
  const isMascotActing = figurineAnim.mode !== 'idle';
  const waveDue = figurineAnim.nextWaveAt > 0 && now >= figurineAnim.nextWaveAt;
  const idleTick = !document.hidden && (now - lastIdleRedraw >= 33);
  if (activeTweens || hasDust || needsRender || isWaving || isMascotActing || waveDue || idleTick) {
    renderWebGLScene();
    lastIdleRedraw = now;
    needsRender = false;
  }
}

// -------------------------------------------------------------------------
// 10. TILE RAYCASTING & INTERACTION
// -------------------------------------------------------------------------
function setupCanvasInteractions(canvas) {
  let isDraggingCam = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragMoved = false;

  function snapBackCamera() {
    if (!isDraggingCam && state.dragYawDeg === 0 && state.dragPitchDeg === 0) return;
    isDraggingCam = false;
    canvas.style.cursor = '';
    state.dragYawDeg = 0;
    state.dragPitchDeg = 0;
    requestTableRedraw();
  }

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || state.isOrtho) return;
    isDraggingCam = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
  });

  window.addEventListener('mouseup', () => {
    snapBackCamera();
  });

  window.addEventListener('blur', () => {
    snapBackCamera();
  });

  canvas.addEventListener('mousemove', (e) => {
    if (isDraggingCam) {
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (!dragMoved && Math.hypot(dx, dy) > 5) {
        dragMoved = true;
        canvas.style.cursor = 'grabbing';
        if (state.hoveredHandIdx >= 0) {
          state.hoveredHandIdx = -1;
          state.hoverLiftProgress.fill(0);
          canvas.classList.remove('hovering-tile');
          hideRiichiWaitPopup();
        }
      }
      if (dragMoved) {
        // Clamped peek angles: ±14° horizontal, ±18° vertical (also hard-clamped in getCameraMatrices)
        state.dragYawDeg = Math.max(-14, Math.min(14, -dx * 0.08));
        state.dragPitchDeg = Math.max(-16, Math.min(24, dy * 0.09));
        requestTableRedraw();
        return;
      }
    }
    if (state.roundOver || state.callEffectLock) {
      if (state.hoveredHandIdx >= 0) {
        state.hoveredHandIdx = -1;
        state.hoverLiftProgress.fill(0);
        canvas.classList.remove('hovering-tile');
        hideRiichiWaitPopup();
        requestTableRedraw();
      }
      return;
    }
    const hitIdx = raycastHandTile(e, canvas);
    if (hitIdx !== state.hoveredHandIdx) {
      state.hoveredHandIdx = hitIdx;
      canvas.classList.toggle('hovering-tile', hitIdx >= 0);

      tweenGroup.list = tweenGroup.list.filter(tw => !tw.isHoverTween);
      const startLifts = state.hoverLiftProgress.slice();
      tweenGroup.add({
        isHoverTween: true,
        duration: 140,
        onUpdate: (s, raw) => {
          const t = 1 - Math.pow(1 - raw, 3);
          for (let i = 0; i < state.hoverLiftProgress.length; i++) {
            const target = (i === state.hoveredHandIdx) ? 1 : 0;
            state.hoverLiftProgress[i] = startLifts[i] + (target - startLifts[i]) * t;
          }
        }
      });

      if (hitIdx >= 0) {
        audioEngine.play('clack', 0.22);
        updateHoverHud(hitIdx);
      } else {
        hideRiichiWaitPopup();
      }
      requestTableRedraw();
    }
  });

  canvas.addEventListener('mouseleave', () => {
    state.hoveredHandIdx = -1;
    canvas.classList.remove('hovering-tile');
    tweenGroup.list = tweenGroup.list.filter(tw => !tw.isHoverTween);
    const startLifts = state.hoverLiftProgress.slice();
    tweenGroup.add({
      isHoverTween: true,
      duration: 140,
      onUpdate: (s, raw) => {
        const t = 1 - Math.pow(1 - raw, 3);
        for (let i = 0; i < state.hoverLiftProgress.length; i++) {
          state.hoverLiftProgress[i] = startLifts[i] * (1 - t);
        }
      }
    });
    hideRiichiWaitPopup();
    requestTableRedraw();
  });

  canvas.addEventListener('click', (e) => {
    if (dragMoved) {
      dragMoved = false;
      return;
    }
    if (state.callEffectLock) return;
    const hitIdx = raycastHandTile(e, canvas);
    if (hitIdx >= 0 && state.currentTurn === 0 && !state.roundOver) {
      // If already in Riichi, hand is locked and automatic tsumogiri runs!
      if (state.riichiDeclared[0]) {
        audioEngine.play('felt', 0.35);
        return;
      }
      onPlayerDiscard(hitIdx);
    } else if (hitIdx < 0 && raycastFigurine(e, canvas)) {
      triggerFigurineRandomMove();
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
  const { proj, view, mobileFit = 1.0 } = getCameraMatrices();
  const hitW = 26 * mobileFit;
  const hitH = 44 * mobileFit;

  let bestIdx = -1;
  let bestDist = 9999;

  for (const box of playerHandHitBoxes) {
    const p = projectPointToScreen(box.x, box.y, box.z, proj, view, rect.width, rect.height);
    if (!p) continue;
    const dx = Math.abs(mx - p.x);
    const dy = Math.abs(my - p.y);
    if (dx < hitW && dy < hitH && dx + dy < bestDist) {
      bestDist = dx + dy;
      bestIdx = box.index;
    }
  }
  return bestIdx;
}

function raycastFigurine(e, canvas) {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const { proj, view, mobileFit = 1.0 } = getCameraMatrices();
  const p = projectPointToScreen(-4.05, CONSOLE_H + 1.5, 4.88, proj, view, rect.width, rect.height);
  if (!p) return false;
  const dx = Math.abs(mx - p.x);
  const dy = Math.abs(my - p.y);
  return dx < 46 * mobileFit && dy < 64 * mobileFit;
}

function hideRiichiWaitPopup() {
  const popup = document.getElementById('riichi-wait-popup');
  if (popup) popup.classList.add('hidden');
}

function countVisibleCopiesOnTable(t34) {
  let vis = 0;
  for (let s = 0; s < 4; s++) {
    for (const d of (state.discards[s] || [])) if (d.t34 === t34) vis++;
    for (const m of (state.melds[s] || [])) {
      for (const mt of (m.tiles || [])) if (mt.t34 === t34) vis++;
    }
  }
  for (const ind of (state.kanDoraIndicators || [])) {
    if (ind && ind.t34 === t34) vis++;
  }
  return vis;
}

function updateHoverHud(idx) {
  const tile = state.hands[0][idx];
  if (!tile) return;

  if (state.riichiPending) {
    const popup = document.getElementById('riichi-wait-popup');
    const viable = getViableRiichiDiscards(state.hands[0], state.melds[0].length);
    const vMatch = viable.find(v => v.tile.t34 === tile.t34 && v.tile.isAka === tile.isAka)
                || viable.find(v => v.tile.t34 === tile.t34);
    if (popup) {
      if (vMatch && vMatch.waitTiles && vMatch.waitTiles.length > 0) {
        const playerHistorySet = new Set([...(state.allDiscardedHistory && state.allDiscardedHistory[0] ? state.allDiscardedHistory[0] : []), ...(state.discards[0] || []).map(d => d.t34)]);
        const isFuriten = !!(state.riichiFuriten && state.riichiFuriten[0]) || !!(state.tempFuriten && state.tempFuriten[0]) || vMatch.waitTiles.some(w => playerHistorySet.has(w.t34));
        const remaining13 = state.hands[0].filter((_, hIdx) => hIdx !== idx);
        const openTiles = (state.melds[0] || []).flatMap(m => m.tiles || []);
        const roundWind34 = (state.roundWind === '南') ? 28 : 27;
        const seatWind34 = 27 + ((0 - (state.dealerSeat || 0) + 4) % 4);
        const honbaBonus = (state.honbaCount || 0) * 300;

        let totalLiveLeft = 0;
        const origHand0 = state.hands[0];
        const tilesHtml = vMatch.waitTiles.map(w => {
          const inHand = remaining13.filter(ht => ht.t34 === w.t34).length;
          const onTable = countVisibleCopiesOnTable(w.t34);
          const left = Math.max(0, 4 - inHand - onTable);
          totalLiveLeft += left;

          const winTileObj = { t34: w.t34, isAka: false, id: w.t34, ...w.meta };
          const test14 = [...remaining13, winTileObj];
          const allTiles = [...test14, ...openTiles];
          state.hands[0] = test14;
          const tsumoEval = evaluateWinningHand(allTiles, true, true, winTileObj, roundWind34, seatWind34, 0, {});
          const ronEval = evaluateWinningHand(allTiles, false, true, winTileObj, roundWind34, seatWind34, 0, {});
          state.hands[0] = origHand0;

          const tsumoPts = (tsumoEval.totalPoints + honbaBonus).toLocaleString();
          const ronPts = (ronEval.totalPoints + honbaBonus).toLocaleString();
          const hanTag = tsumoEval.han >= 13 ? '役満' : `${tsumoEval.han}翻`;

          return `
            <div class="flex flex-col items-center gap-0.5 bg-black/60 border border-amber-400/40 rounded-[2px] px-1.5 py-1 shadow shrink-0 min-w-[66px]">
              <div class="flex items-center gap-1">
                ${renderPhotoTile2D({ t34: w.t34, isAka: false, ...w.meta }, 'sm')}
              </div>
              <div class="text-[10px] font-bold text-amber-300 leading-tight">${w.meta.kanji} <span class="text-zinc-400 font-mono">${w.meta.code}</span></div>
              <div class="text-[9px] font-mono font-extrabold ${left > 0 ? 'text-emerald-400' : 'text-rose-400'} leading-tight">${left} left • ${hanTag}</div>
              <div class="w-full border-t border-white/10 mt-0.5 pt-0.5 text-[9px] font-mono leading-tight text-center">
                <div class="text-emerald-300 font-bold" title="Potential Tsumo Points">ツモ ${tsumoPts}</div>
                <div class="${isFuriten ? 'text-rose-400 line-through' : 'text-amber-200 font-bold'}" title="Potential Ron Points">ロン ${ronPts}</div>
              </div>
            </div>
          `;
        }).join('');
        state.hands[0] = origHand0;

        popup.innerHTML = `
          <div class="inline-flex flex-col items-end gap-1.5">
            <div class="flex flex-wrap items-center justify-end gap-1.5 border-b border-white/10 pb-1 w-full">
              <span class="px-1.5 py-0.5 rounded-[2px] bg-rose-600 text-white text-[9px] font-extrabold uppercase leading-none">立直 Wait</span>
              <span class="text-[11px] font-bold text-white whitespace-nowrap">Cut <strong class="text-amber-300">${tile.kanji}</strong></span>
              <span class="text-[10px] font-mono font-bold text-emerald-400 whitespace-nowrap">(${totalLiveLeft} left)</span>
              ${isFuriten ? '<span class="px-1 py-0.5 rounded-[2px] bg-rose-950 border border-rose-500 text-rose-300 text-[9px] font-bold leading-none">⚠️ 振聴</span>' : ''}
            </div>
            <div class="flex flex-wrap items-center justify-end gap-1.5">
              ${tilesHtml}
            </div>
          </div>
        `;
        popup.classList.remove('hidden');
      } else {
        popup.innerHTML = `
          <div class="flex items-center gap-2 text-xs text-rose-300 font-semibold">
            <span class="px-1.5 py-0.5 rounded-[2px] bg-rose-900 text-rose-200 text-[10px] font-bold">⚠️ Invalid Cut</span>
            <span>Discarding <strong>${tile.kanji} (${tile.code})</strong> breaks Tenpai — choose a highlighted tile!</span>
          </div>
        `;
        popup.classList.remove('hidden');
      }
    }
  } else {
    hideRiichiWaitPopup();
  }

  const el = document.getElementById('hud-hover-raycast');
  if (!el) return;

  if (state.riichiDeclared[0]) {
    el.innerHTML = `🔒 <strong>立直 RIICHI LOCKED:</strong> Hand cannot be modified (Auto-Tsumogiri active)`;
    return;
  }

  const analysis = analyzeUkeire(state.hands[0], state.melds[0].length);
  const opt = analysis.options.find(o => o.tile.t34 === tile.t34);
  if (opt) {
    const gen = getTileGenbutsuInfo(tile.t34);
    const genBadge = gen.allSafe.length > 0
      ? ` • <span class="text-emerald-300 font-semibold">現物 Genbutsu vs ${gen.allSafe.join(', ')}</span>`
      : '';
    const waitsStr = opt.breaksShape
      ? `<span class="text-rose-400">Breaks shape (+1向聴)</span> — ${opt.outsList.slice(0, 4).join(', ') || 'No waits'}`
      : (opt.outsList.slice(0, 5).join(', ') || 'No immediate waits');
    el.innerHTML = `🎯 <strong>${tile.kanji} (${tile.code})</strong> → <strong>${opt.outs} Ukeire Outs</strong> (${waitsStr})${genBadge}`;
  }
}
