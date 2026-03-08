'use strict';

let canvas, ctx;

function initRender() {
  canvas = document.getElementById('game-canvas');
  canvas.width  = CW;
  canvas.height = CH;
  ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
}

// Main render — called every frame
function render(dt) {
  ctx.clearRect(0, 0, CW, CH);

  drawRoom();
  drawShelfInventory();
  drawPatrons();
  drawDayProgress();
  drawVignette();
}

// ── Room ───────────────────────────────────────────────────
function drawRoom() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const px = col * TILE, py = row * TILE;
      const tileType = ROOM_MAP[row][col];
      switch (tileType) {
        case T.FLOOR:    drawFloorTile(ctx, px, py); break;
        case T.WALL:     drawWallTile(ctx, px, py, row, col); break;
        case T.DOOR:     drawFloorTile(ctx, px, py); drawDoorTile(ctx, px, py); break;
        case T.SHELF:    drawFloorTile(ctx, px, py); drawShelfUnit(ctx, px, py); break;
        case T.COUNTER:  drawFloorTile(ctx, px, py); drawCounterTile(ctx, px, py, false); break;
        case T.REGISTER: drawFloorTile(ctx, px, py); drawCounterTile(ctx, px, py, true); break;
      }
    }
  }

  // Shop sign above door
  ctx.fillStyle = '#1a1020';
  ctx.fillRect(6*TILE, 0, 8*TILE, 14);
  ctx.fillStyle = '#e8aa20';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('✦ CARD CORNER ✦', CW/2, 11);
  ctx.textAlign = 'left';

  // Shelf label
  const qty = shelfQty('pack_set1');
  if (qty > 0) {
    drawShelfStock(ctx, qty, MAX_SHELF_QTY);
  } else {
    drawSoldOut(ctx);
  }

  // Counter label
  ctx.fillStyle = '#886644';
  ctx.font = '8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('REGISTER', 7.5*TILE, 11*TILE + 24);
  ctx.textAlign = 'left';

  // "Click shelf to open a pack" hint
  if (G.playerPacks > 0 && !G.shopOpen) {
    ctx.fillStyle = 'rgba(255,220,50,0.85)';
    ctx.font = '8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`▲ ${G.playerPacks} pack${G.playerPacks>1?'s':''} — click shelf to open!`, CW/2, SHELF_ROW*TILE - 4);
    ctx.textAlign = 'left';
  }
}

// ── Shelf inventory count label ────────────────────────────
function drawShelfInventory() {
  const qty = shelfQty('pack_set1');
  const py = SHELF_ROW * TILE - 14;
  ctx.fillStyle = qty > 0 ? '#aaffaa' : '#ff6666';
  ctx.font = '8px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(qty > 0 ? `${qty} packs` : 'OUT', (SHELF_COLS[1]+1)*TILE - 4, py);
  ctx.textAlign = 'left';
}

// ── Patrons ────────────────────────────────────────────────
function drawPatrons() {
  // Sort by y so closer patrons render on top
  const sorted = [...G.patrons].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    if (p.state === 'GONE') continue;
    drawCustomer(ctx, p);
  }
}

// ── Day progress bar ───────────────────────────────────────
function drawDayProgress() {
  if (!G.shopOpen) return;
  const ratio = Math.min(1, G.shopElapsed / SHOP_DURATION_MS);
  const bw = CW - 20, bh = 5;
  const bx = 10, by = CH - 8;

  ctx.fillStyle = '#111';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = ratio > 0.8 ? '#ff6644' : '#44aaff';
  ctx.fillRect(bx, by, bw * ratio, bh);
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, bw, bh);

  // Time label
  const minutesLeft = Math.round((1 - ratio) * 60);
  ctx.fillStyle = '#668';
  ctx.font = '7px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${minutesLeft}min left`, CW - 12, by - 2);
  ctx.textAlign = 'left';
}

// ── Vignette overlay ───────────────────────────────────────
function drawVignette() {
  const vg = ctx.createRadialGradient(CW/2, CH/2, CW*0.35, CW/2, CH/2, CW*0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, CW, CH);
}
