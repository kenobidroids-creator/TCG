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
  drawShopkeeper(ctx);
  drawPatrons();
  drawDayProgress();
  drawVignette();
}

// ── Room ───────────────────────────────────────────────────
function drawRoom() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const px = col * TILE, py = row * TILE;
      const t  = ROOM_MAP[row][col];
      switch (t) {
        case T.FLOOR:
          drawFloorTile(ctx, px, py); break;
        case T.WALL:
          drawWallTile(ctx, px, py, row, col); break;
        case T.DOOR:
          drawFloorTile(ctx, px, py); drawDoorTile(ctx, px, py); break;
        case T.SHELF:
          drawFloorTile(ctx, px, py); drawShelfUnit(ctx, px, py); break;
        case T.COUNTER:
          drawFloorTile(ctx, px, py); drawCounterTile(ctx, px, py, false); break;
        case T.REGISTER:
          drawFloorTile(ctx, px, py); drawCounterTile(ctx, px, py, true); break;
      }
    }
  }

  // Shelf stock overlay
  const qty = shelfQty('pack_set1');
  if (qty > 0) drawShelfPacks(ctx, qty);
  else         drawSoldOutShelf(ctx);

  // Shop sign on back wall
  ctx.fillStyle = '#1a1020';
  ctx.fillRect(5 * TILE, 0, 10 * TILE, 16);
  ctx.fillStyle = '#e8aa20';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('✦ CARD CORNER ✦', CW / 2, 11);
  ctx.textAlign = 'left';

  // Labels
  // Shelf label
  ctx.fillStyle = '#998866';
  ctx.font = '8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SHELF', SHELF_COL * TILE + TILE / 2, SHELF_ROWS[SHELF_ROWS.length - 1] * TILE + TILE + 10);

  // Counter / register label
  ctx.fillStyle = '#886644';
  ctx.fillText('COUNTER', COUNTER_COL * TILE + TILE / 2, COUNTER_ROWS[COUNTER_ROWS.length - 1] * TILE + TILE + 10);
  ctx.textAlign = 'left';

  // Pack hint (when player has personal packs and shop is closed)
  if (G.playerPacks > 0 && !G.shopOpen && !G.shopClosing) {
    ctx.fillStyle = 'rgba(255,220,50,0.90)';
    ctx.font = '8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `▲ ${G.playerPacks} pack${G.playerPacks > 1 ? 's' : ''} ready — click shelf!`,
      CW / 2, SHELF_ROWS[0] * TILE - 4
    );
    ctx.textAlign = 'left';
  }
}

// ── Queue position markers ─────────────────────────────────
function drawQueueMarkers() {
  if (!G.shopOpen && !G.shopClosing) return;
  for (let i = 0; i < MAX_QUEUE; i++) {
    const qp = getQueuePos(i);
    const occupied = G.counterQueue.length > i;
    ctx.fillStyle = occupied ? 'rgba(255,220,80,0.18)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(qp.x - 10, qp.y - 10, 20, 20);
    ctx.strokeStyle = occupied ? 'rgba(255,220,80,0.35)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(qp.x - 10, qp.y - 10, 20, 20);
    if (!occupied && i === 0) {
      ctx.fillStyle = 'rgba(255,220,80,0.4)';
      ctx.font = '6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAY', qp.x, qp.y + 2);
      ctx.textAlign = 'left';
    }
  }
}

// ── Patrons ────────────────────────────────────────────────
function drawPatrons() {
  const sorted = [...G.patrons]
    .filter(p => p.state !== PS.GONE)
    .sort((a, b) => a.y - b.y);
  for (const p of sorted) drawCustomer(ctx, p);
}

// ── Day progress bar with in-game clock ───────────────────
function drawDayProgress() {
  if (!G.shopOpen && !G.shopClosing) return;
  const ratio = Math.min(1, G.shopElapsed / SHOP_DURATION_MS);
  const bw = CW - 20, bh = 5;
  const bx = 10, by = CH - 8;

  // Track
  ctx.fillStyle = '#111';
  ctx.fillRect(bx, by, bw, bh);
  // Fill
  ctx.fillStyle = ratio > 0.8 ? '#ff6644' : '#44aaff';
  ctx.fillRect(bx, by, bw * ratio, bh);
  // Border
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, bw, bh);

  // In-game clock: 9am → 6pm = 9 hours mapped to ratio
  const totalMinutes = 9 * 60;
  const elapsedMin   = Math.round(ratio * totalMinutes);
  const hour24       = 9 + Math.floor(elapsedMin / 60);
  const min          = elapsedMin % 60;
  const ampm         = hour24 < 12 ? 'am' : 'pm';
  const hour12       = hour24 > 12 ? hour24 - 12 : hour24;
  const timeStr      = `${hour12}:${String(min).padStart(2, '0')}${ampm}`;

  ctx.fillStyle = '#668';
  ctx.font = '7px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(timeStr, CW - 12, by - 2);
  ctx.textAlign = 'left';

  if (G.shopClosing) {
    ctx.fillStyle = '#ff8844';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CLOSING…', CW / 2, by - 2);
    ctx.textAlign = 'left';
  }
}

// ── Vignette ───────────────────────────────────────────────
function drawVignette() {
  const vg = ctx.createRadialGradient(CW/2, CH/2, CW*0.35, CW/2, CH/2, CW*0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, CW, CH);
}
