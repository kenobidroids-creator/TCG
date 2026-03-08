'use strict';

let canvas, ctx;

function initRender() {
  canvas = document.getElementById('game-canvas');
  canvas.width  = CW;
  canvas.height = CH;
  ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
}

function render(dt) {
  ctx.clearRect(0, 0, CW, CH);
  drawRoom();
  drawQueueMarkers();
  drawShopkeeper();
  drawPatrons();
  drawDayProgress();
  drawVignette();
}

// ── Room ───────────────────────────────────────────────────
function drawRoom() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const px = col * TILE, py = row * TILE;
      switch (ROOM_MAP[row][col]) {
        case T.FLOOR:    drawFloorTile(ctx, px, py); break;
        case T.WALL:     drawWallTile(ctx, px, py, row, col); break;
        case T.DOOR:     drawFloorTile(ctx, px, py); drawDoorTile(ctx, px, py); break;
        case T.SHELF:    drawFloorTile(ctx, px, py); drawShelfUnit(ctx, px, py); break;
        case T.COUNTER:  drawFloorTile(ctx, px, py); drawCounterTile(ctx, px, py, false); break;
        case T.REGISTER: drawFloorTile(ctx, px, py); drawCounterTile(ctx, px, py, true); break;
      }
    }
  }

  // Pack display on shelf tiles
  const qty = shelfQty('pack_set1');
  drawShelfStock(ctx, qty);

  // Shop sign
  ctx.fillStyle = '#1a1020';
  ctx.fillRect(5 * TILE, 0, 10 * TILE, 15);
  ctx.fillStyle = '#e8aa20';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('✦ CARD CORNER ✦', CW / 2, 11);
  ctx.textAlign = 'left';

  // "click shelf" hint when player has packs
  if (G.playerPacks > 0 && !G.shopOpen && !G.shopClosing) {
    ctx.fillStyle = 'rgba(255,220,50,0.9)';
    ctx.font = '8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `▲ ${G.playerPacks} pack${G.playerPacks > 1 ? 's' : ''} — click shelf to open!`,
      CW / 2, SHELF_ROWS[0] * TILE - 4
    );
    ctx.textAlign = 'left';
  }
}

// ── Queue slot markers ─────────────────────────────────────
function drawQueueMarkers() {
  if (!G.shopOpen && !G.shopClosing) return;
  const MAX_Q = 5;
  for (let i = 0; i < MAX_Q; i++) {
    const qp = { x: (3 + 0.5) * TILE, y: (7 + i + 0.5) * TILE };
    const occupied = i < G.counterQueue.length;
    ctx.fillStyle   = occupied ? 'rgba(255,210,60,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = occupied ? 'rgba(255,210,60,0.3)'  : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.fillRect(qp.x - 11, qp.y - 11, 22, 22);
    ctx.strokeRect(qp.x - 11, qp.y - 11, 22, 22);
    if (i === 0 && !occupied) {
      ctx.fillStyle = 'rgba(255,220,80,0.5)';
      ctx.font = '6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAY', qp.x, qp.y + 2);
      ctx.textAlign = 'left';
    }
  }
}

// ── Shopkeeper (static NPC behind counter) ─────────────────
function drawShopkeeper() {
  const cx = 1.5 * TILE;       // col 1 — gap between wall and counter
  const cy = REGISTER_ROW * TILE + TILE * 0.45;

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 17, 8, 3, 0, 0, Math.PI * 2); ctx.fill();

  // Body (green apron)
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(cx - 8, cy - 4, 16, 18);
  ctx.fillRect(cx - 10, cy - 2, 4, 8);
  ctx.fillRect(cx + 6,  cy - 2, 4, 8);
  // Apron highlight
  ctx.fillStyle = '#a5d6a7';
  ctx.fillRect(cx - 4, cy + 1, 8, 10);
  // Head
  ctx.fillStyle = '#f5c9a0';
  ctx.beginPath(); ctx.arc(cx, cy - 14, 9, 0, Math.PI * 2); ctx.fill();
  // Hair
  ctx.fillStyle = '#3a2200';
  ctx.fillRect(cx - 9, cy - 23, 18, 8);
  ctx.beginPath(); ctx.arc(cx, cy - 23, 9, Math.PI, 0); ctx.fill();
  // Eyes
  ctx.fillStyle = '#222';
  ctx.fillRect(cx - 5, cy - 15, 3, 3);
  ctx.fillRect(cx + 2,  cy - 15, 3, 3);
  // Smile
  ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy - 11, 3, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
}

// ── Shelf stock overlay ────────────────────────────────────
function drawShelfStock(ctx, qty) {
  // Draw mini packs on the shelf tiles
  SHELF_ROWS.forEach((row, ti) => {
    const px    = SHELF_COL * TILE;
    const py    = row * TILE;
    const chunk = Math.ceil(MAX_SHELF_QTY / SHELF_ROWS.length);
    const tiQty = Math.max(0, Math.min(qty - ti * chunk, chunk));
    const show  = Math.round((tiQty / chunk) * 4);
    for (let i = 0; i < show; i++) {
      const ox = 6 + i * 9, oy = py + 9;
      ctx.fillStyle = '#12295e'; ctx.fillRect(px + ox, oy, 7, 14);
      ctx.fillStyle = '#1a45aa'; ctx.fillRect(px + ox + 1, oy + 2, 5, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(px + ox + 1, oy + 1, 2, 12);
      ctx.fillStyle = '#e040fb'; ctx.fillRect(px + ox + 1, oy + 8, 5, 2);
    }
  });

  if (qty <= 0) {
    const px = SHELF_COL * TILE, py = SHELF_ROWS[1] * TILE;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(px + 4, py + 6, TILE - 4, 20);
    ctx.fillStyle = '#ff4444';
    ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
    ctx.fillText('SOLD', px + TILE / 2 + 2, py + 16);
    ctx.fillText('OUT',  px + TILE / 2 + 2, py + 24);
    ctx.textAlign = 'left';
  } else {
    // Qty badge
    ctx.fillStyle = qty <= 6 ? '#ff8844' : '#aaffaa';
    ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${qty}`, SHELF_COL * TILE + TILE / 2, SHELF_ROWS[0] * TILE - 3);
    ctx.textAlign = 'left';
  }
}

// ── Patrons ────────────────────────────────────────────────
function drawPatrons() {
  [...G.patrons]
    .filter(p => p.state !== PS.GONE)
    .sort((a, b) => a.y - b.y)
    .forEach(p => drawCustomer(ctx, p));
}

// ── Day progress bar + in-game clock ──────────────────────
function drawDayProgress() {
  if (!G.shopOpen && !G.shopClosing) return;
  const ratio = Math.min(1, G.shopElapsed / SHOP_DURATION_MS);
  const bw = CW - 20, bh = 5, bx = 10, by = CH - 8;

  ctx.fillStyle = '#111'; ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = G.shopClosing ? '#ff8844' : (ratio > 0.8 ? '#ff6644' : '#44aaff');
  ctx.fillRect(bx, by, bw * ratio, bh);
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, bw, bh);

  // 9am–6pm clock
  const totalMins = 9 * 60;
  const elapsedMin = Math.round(ratio * totalMins);
  const h24  = 9 + Math.floor(elapsedMin / 60);
  const min  = elapsedMin % 60;
  const h12  = h24 > 12 ? h24 - 12 : h24;
  const ampm = h24 < 12 ? 'am' : 'pm';
  const timeStr = `${h12}:${String(min).padStart(2, '0')}${ampm}`;

  ctx.fillStyle = G.shopClosing ? '#ff8844' : '#668';
  ctx.font = '7px monospace'; ctx.textAlign = 'right';
  ctx.fillText(G.shopClosing ? 'CLOSING…' : timeStr, CW - 12, by - 2);
  ctx.textAlign = 'left';
}

// ── Vignette ───────────────────────────────────────────────
function drawVignette() {
  const vg = ctx.createRadialGradient(CW/2, CH/2, CW*0.35, CW/2, CH/2, CW*0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, CW, CH);
}
