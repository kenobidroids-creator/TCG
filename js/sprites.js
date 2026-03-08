'use strict';

// ═══════════════════════════════════════════════════════════
// TILE DRAW FUNCTIONS
// ═══════════════════════════════════════════════════════════

function drawFloorTile(ctx, px, py) {
  ctx.fillStyle = '#23232e';
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = '#1e1e28';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE-1, TILE-1);
}

function drawWallTile(ctx, px, py, row, col) {
  ctx.fillStyle = '#141420';
  ctx.fillRect(px, py, TILE, TILE);
  const bh = TILE / 3;
  const offX = (row % 2 === 0) ? 0 : TILE / 2;
  ctx.fillStyle = '#1c1c2a';
  for (let bi = 0; bi < 3; bi++) {
    const bx = ((bi * TILE / 2) + offX) % TILE;
    ctx.fillRect(px + bx, py + bi * bh, TILE/2 - 1, bh - 1);
    if (bx > 0) ctx.fillRect(px, py + bi * bh, bx - 1, bh - 1);
  }
  if (row === 0 || ROOM_MAP[row-1]?.[col] === T.FLOOR) {
    ctx.fillStyle = '#2a2a3a';
    ctx.fillRect(px, py + TILE - 4, TILE, 4);
  }
}

function drawDoorTile(ctx, px, py) {
  ctx.fillStyle = '#2a2010';
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = '#5c3d15';
  ctx.fillRect(px+4, py, TILE-8, TILE);
  ctx.fillStyle = '#7a5520';
  ctx.fillRect(px+6, py, TILE-12, TILE);
  ctx.fillStyle = '#8b6a2e';
  ctx.fillRect(px+2, py, 3, TILE);
  ctx.fillRect(px+TILE-5, py, 3, TILE);
  // Neon threshold glow
  ctx.fillStyle = 'rgba(255, 200, 80, 0.25)';
  ctx.fillRect(px, py + TILE - 4, TILE, 4);
}

// Single-tile counter — right edge is customer-facing
function drawCounterTile(ctx, px, py, isRegister) {
  const S = TILE;
  // Main body (dark wood)
  ctx.fillStyle = '#2e1f0a';
  ctx.fillRect(px, py, S, S);
  // Surface — lighter top
  ctx.fillStyle = '#4a3010';
  ctx.fillRect(px, py, S, 9);
  ctx.fillStyle = '#5a3c18';
  ctx.fillRect(px, py, S, 3);
  // Right-facing edge (customer side) — bright wood lip
  ctx.fillStyle = '#6b4c28';
  ctx.fillRect(px + S - 5, py, 5, S);
  ctx.fillStyle = '#7d5c34';
  ctx.fillRect(px + S - 5, py, 2, S);
  // Under-surface shadow
  ctx.fillStyle = '#1e1208';
  ctx.fillRect(px, py + 9, S - 5, 4);

  if (isRegister) drawRegister(ctx, px, py);
}

function drawRegister(ctx, px, py) {
  // Monitor screen on top surface
  ctx.fillStyle = '#0f0f0f';
  ctx.fillRect(px + 4, py + 2, 18, 13);
  ctx.fillStyle = '#0a2a1a';
  ctx.fillRect(px + 5, py + 3, 16, 8);
  // Green glow text
  ctx.fillStyle = '#00ff88';
  ctx.font = '5px monospace';
  ctx.fillText('$$$', px + 7, py + 9);
  // Keypad row
  ctx.fillStyle = '#333';
  for (let c = 0; c < 3; c++) {
    ctx.fillStyle = '#444';
    ctx.fillRect(px + 5 + c * 5, py + 18, 4, 4);
  }
  // Small receipt strip
  ctx.fillStyle = '#fff';
  ctx.fillRect(px + 10, py + 22, 6, 8);
  ctx.fillStyle = '#aaa';
  for (let i = 0; i < 3; i++) ctx.fillRect(px + 11, py + 24 + i * 2, 4, 1);
}

// Compact shelf unit — single tile, packs drawn by render.js overlay
function drawShelfUnit(ctx, px, py) {
  const S = TILE;
  // Back panel
  ctx.fillStyle = '#3d2810';
  ctx.fillRect(px, py, S, S);
  // Left edge bracket
  ctx.fillStyle = '#6b4c28';
  ctx.fillRect(px, py, 4, S);
  ctx.fillStyle = '#7d5c34';
  ctx.fillRect(px, py, 2, S);
  // Shelf surface strip
  ctx.fillStyle = '#5c3d18';
  ctx.fillRect(px + 4, py + S - 8, S - 4, 8);
  ctx.fillStyle = '#6b4c22';
  ctx.fillRect(px + 4, py + S - 8, S - 4, 3);
  // Top lip
  ctx.fillStyle = '#6b4c28';
  ctx.fillRect(px + 4, py, S - 4, 4);
}

// Draw packs overlaid on shelf tiles — called after tile pass
function drawShelfPacks(ctx, qty) {
  if (qty <= 0) return;
  const packsPerTile = Math.ceil(qty / SHELF_ROWS.length);
  const showPerTile  = Math.min(packsPerTile, 4);

  SHELF_ROWS.forEach((row, ti) => {
    const px = SHELF_COL * TILE;
    const py = row * TILE;
    const tiStart = ti * Math.ceil(MAX_SHELF_QTY / SHELF_ROWS.length);
    const tiEnd   = tiStart + Math.ceil(MAX_SHELF_QTY / SHELF_ROWS.length);
    const tiQty   = Math.max(0, Math.min(qty - tiStart, tiEnd - tiStart));
    const show    = Math.round((tiQty / (MAX_SHELF_QTY / SHELF_ROWS.length)) * 4);
    for (let i = 0; i < show; i++) {
      const pw = 7, ph = 14;
      const ox = 6 + i * (pw + 2);
      const oy = py + 9;
      ctx.fillStyle = '#12295e'; ctx.fillRect(px + ox, oy, pw, ph);
      ctx.fillStyle = '#1a45aa'; ctx.fillRect(px + ox + 1, oy + 2, pw - 2, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(px + ox + 1, oy + 1, 2, ph - 2);
      ctx.fillStyle = '#e040fb'; ctx.fillRect(px + ox + 1, oy + 8, pw - 2, 2);
    }
  });

  // Qty label above shelf
  const topY = SHELF_ROWS[0] * TILE - 3;
  ctx.fillStyle = qty <= 6 ? '#ff8844' : '#aaffaa';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${qty}`, SHELF_COL * TILE + TILE / 2, topY);
  ctx.textAlign = 'left';
}

function drawSoldOutShelf(ctx) {
  const px = SHELF_COL * TILE;
  const py = SHELF_ROWS[1] * TILE;
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(px + 4, py + 6, TILE - 4, 20);
  ctx.fillStyle = '#ff4444';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SOLD', px + TILE / 2 + 2, py + 16);
  ctx.fillText('OUT',  px + TILE / 2 + 2, py + 24);
  ctx.textAlign = 'left';
}

// ═══════════════════════════════════════════════════════════
// SHOPKEEPER (static NPC behind counter)
// ═══════════════════════════════════════════════════════════
function drawShopkeeper(ctx) {
  const cx = TILE + 16;                     // col 1 centre
  const cy = REGISTER_ROW * TILE + TILE / 2; // register row
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 16, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
  // Body (apron green)
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(cx - 8, cy - 4, 16, 16);
  ctx.fillRect(cx - 10, cy - 2, 4, 8);
  ctx.fillRect(cx + 6,  cy - 2, 4, 8);
  // Apron front
  ctx.fillStyle = '#a5d6a7';
  ctx.fillRect(cx - 4, cy, 8, 10);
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
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy - 11, 3, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
}

// ═══════════════════════════════════════════════════════════
// CUSTOMER DRAW
// ═══════════════════════════════════════════════════════════
function drawCustomer(ctx, patron) {
  const { x, y, color, state, browseDt, holding } = patron;
  const cx = Math.round(x), cy = Math.round(y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = color;
  ctx.fillRect(cx - 8, cy - 6, 16, 18);
  ctx.fillRect(cx - 10, cy - 4, 4, 8);
  ctx.fillRect(cx + 6,  cy - 4, 4, 8);

  // Head
  ctx.fillStyle = '#f5c9a0';
  ctx.beginPath();
  ctx.arc(cx, cy - 14, 9, 0, Math.PI * 2);
  ctx.fill();
  // Hair
  ctx.fillStyle = patron.hairColor;
  ctx.fillRect(cx - 9, cy - 23, 18, 8);
  ctx.beginPath(); ctx.arc(cx, cy - 23, 9, Math.PI, 0); ctx.fill();

  // Eyes
  ctx.fillStyle = '#222';
  ctx.fillRect(cx - 5, cy - 15, 3, 3);
  ctx.fillRect(cx + 2,  cy - 15, 3, 3);

  // Held pack (raised when carrying)
  if (holding) {
    ctx.fillStyle = '#12295e'; ctx.fillRect(cx + 5, cy - 14, 9, 13);
    ctx.fillStyle = '#1a45aa'; ctx.fillRect(cx + 6, cy - 12, 7, 4);
    ctx.fillStyle = '#e040fb'; ctx.fillRect(cx + 7, cy - 7,  5, 2);
  }

  // State bubbles
  if (state === PS.BROWSING) {
    const bounce = Math.sin(patron.browseDt / 280) * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(cx + 13, cy - 24 + bounce, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#333';
    ctx.font = '6px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('...', cx + 13, cy - 22 + bounce);
    ctx.textAlign = 'left';
  }

  if (state === PS.PAYING) {
    ctx.fillStyle = 'rgba(80,220,80,0.9)';
    ctx.beginPath(); ctx.arc(cx + 13, cy - 24, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('$', cx + 13, cy - 21);
    ctx.textAlign = 'left';
  }

  if (state === PS.WAITING) {
    ctx.fillStyle = 'rgba(200,200,200,0.7)';
    ctx.beginPath(); ctx.arc(cx + 13, cy - 24, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#444';
    ctx.font = '6px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('…', cx + 13, cy - 21);
    ctx.textAlign = 'left';
  }
}

// ═══════════════════════════════════════════════════════════
// CARD CREATURE ART
// ═══════════════════════════════════════════════════════════

function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = Math.imul(s ^ s>>>16, 0x45d9f3b);
    s ^= s>>>11;
    s = Math.imul(s ^ s>>>5, 0x1b873593);
    return ((s ^ s>>>16) >>> 0) / 0xFFFFFFFF;
  };
}

function drawCreature(ctx, cardId, x, y) {
  const card    = CARDS[cardId];
  const baseCol = TYPE_COLORS[card.type];
  const seed    = cardId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const rng     = seededRng(seed);
  const S       = 90;
  const cx      = x + S / 2;
  const cy      = y + S / 2;
  drawGenericCreature(ctx, cx, cy, baseCol, card, cardId, rng);
}

function drawGenericCreature(ctx, cx, cy, col, card, cardId, rng) {
  const S   = 34 + (card.power / 180) * 20;
  const col2 = shiftHue(col, 40);

  // Body
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, S * 0.55, S * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = col2;
  ctx.beginPath();
  ctx.ellipse(cx, cy - S * 0.3, S * 0.38, S * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears / horns based on type
  drawTypeFeatures(ctx, cx, cy, S, col, card.type, rng);

  // Eyes
  ctx.fillStyle = '#fff';
  ctx.fillRect(cx - S * 0.22, cy - S * 0.38, S * 0.14, S * 0.14);
  ctx.fillRect(cx + S * 0.08, cy - S * 0.38, S * 0.14, S * 0.14);
  ctx.fillStyle = '#111';
  ctx.fillRect(cx - S * 0.18, cy - S * 0.36, S * 0.08, S * 0.08);
  ctx.fillRect(cx + S * 0.10, cy - S * 0.36, S * 0.08, S * 0.08);

  // Legs
  ctx.fillStyle = col;
  ctx.fillRect(cx - S * 0.35, cy + S * 0.38, S * 0.18, S * 0.25);
  ctx.fillRect(cx + S * 0.17, cy + S * 0.38, S * 0.18, S * 0.25);

  // Type effect overlay
  const effectFns = {
    fire: drawFlames, water: drawWaterDrops, electric: drawBolts,
    dark: drawDarkAura, ice: drawIceCrystals, nature: drawLeaves,
    earth: drawRocks, air: drawWindSwirls,
  };
  (effectFns[card.type] || drawRocks)(ctx, cx, cy, S, col);
}

function shiftHue(hex, deg) {
  const r = parseInt(hex.slice(1,3), 16) / 255;
  const g = parseInt(hex.slice(3,5), 16) / 255;
  const b = parseInt(hex.slice(5,7), 16) / 255;
  const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max - min;
  let h = 0;
  if (d) {
    if (max===r) h = ((g-b)/d)%6;
    else if (max===g) h = (b-r)/d+2;
    else h = (r-g)/d+4;
    h = (h*60+deg) % 360; if(h<0) h+=360;
  }
  const l = (max+min)/2, s = d ? d/(1-Math.abs(2*l-1)) : 0;
  const c2 = (1-Math.abs(2*l-1))*s, x2 = c2*(1-Math.abs((h/60)%2-1)), m = l-c2/2;
  let [r2,g2,b2] = h<60?[c2,x2,0]:h<120?[x2,c2,0]:h<180?[0,c2,x2]:h<240?[0,x2,c2]:h<300?[x2,0,c2]:[c2,0,x2];
  return '#'+[r2+m,g2+m,b2+m].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
}

function drawTypeFeatures(ctx, cx, cy, S, col, type, rng) {
  ctx.fillStyle = col;
  if (type==='fire' || type==='electric') {
    ctx.fillRect(cx-S*.15,cy-S*.64,S*.1,S*.24);
    ctx.fillRect(cx+S*.06,cy-S*.64,S*.1,S*.24);
  } else if (type==='water' || type==='ice') {
    ctx.beginPath();
    ctx.ellipse(cx-S*.18,cy-S*.62,S*.1,S*.16,-.4,0,Math.PI*2); ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx+S*.18,cy-S*.62,S*.1,S*.16,.4,0,Math.PI*2); ctx.fill();
  } else if (type==='nature' || type==='earth') {
    ctx.fillRect(cx-S*.35,cy-S*.46,S*.3,S*.1);
    ctx.fillRect(cx+S*.05,cy-S*.46,S*.3,S*.1);
  } else {
    ctx.fillRect(cx-S*.18,cy-S*.62,S*.1,S*.22);
    ctx.fillRect(cx+S*.08,cy-S*.62,S*.1,S*.22);
  }
}

function drawFlames(ctx, cx, cy, S, col) {
  ctx.fillStyle = '#ff8c00';
  for (let i=-1;i<=1;i++) {
    ctx.fillRect(cx+i*S*.18-3,cy-S*.58,6,S*.18);
    ctx.fillRect(cx+i*S*.18-2,cy-S*.68,4,S*.14);
  }
  ctx.fillStyle = '#ffee00';
  for (let i=-1;i<=1;i++) ctx.fillRect(cx+i*S*.18-1,cy-S*.62,2,S*.10);
}

function drawWaterDrops(ctx, cx, cy, S) {
  ctx.fillStyle = 'rgba(100,200,255,0.6)';
  [[0,-1],[-.3,-.5],[.3,-.5]].forEach(([ox,oy])=>{
    ctx.beginPath();
    ctx.arc(cx+ox*S*.5,cy+oy*S*.5,3,0,Math.PI*2);
    ctx.fill();
  });
}

function drawBolts(ctx, cx, cy, S) {
  ctx.fillStyle = '#ffee00';
  ctx.beginPath();
  ctx.moveTo(cx-4,cy-S*.6); ctx.lineTo(cx+2,cy-S*.38);
  ctx.lineTo(cx-2,cy-S*.38); ctx.lineTo(cx+4,cy-S*.18);
  ctx.lineTo(cx-6,cy-S*.38); ctx.lineTo(cx,cy-S*.38);
  ctx.closePath(); ctx.fill();
}

function drawDarkAura(ctx, cx, cy, S) {
  ctx.fillStyle = 'rgba(100,0,180,0.3)';
  for(let i=0;i<6;i++){
    const a=i/6*Math.PI*2;
    ctx.beginPath();
    ctx.arc(cx+Math.cos(a)*S*.5,cy+Math.sin(a)*S*.5,4,0,Math.PI*2);
    ctx.fill();
  }
}

function drawIceCrystals(ctx, cx, cy, S) {
  ctx.fillStyle = 'rgba(180,240,255,0.7)';
  [[-1,-1],[1,-1],[0,1]].forEach(([ox,oy])=>{
    const x2=cx+ox*S*.42, y2=cy+oy*S*.42;
    ctx.fillRect(x2-1,y2-5,2,10);
    ctx.fillRect(x2-5,y2-1,10,2);
  });
}

function drawLeaves(ctx, cx, cy, S) {
  ctx.fillStyle = '#4caf50';
  [[-1,-.7],[1,-.7],[0,.9]].forEach(([ox,oy])=>{
    ctx.beginPath();
    ctx.ellipse(cx+ox*S*.38,cy+oy*S*.38,6,10,ox*.5,0,Math.PI*2);
    ctx.fill();
  });
}

function drawRocks(ctx, cx, cy, S) {
  ctx.fillStyle = '#8d6e63';
  [[-.4,-.5],[.4,-.5],[0,.7]].forEach(([ox,oy])=>{
    ctx.beginPath();
    ctx.ellipse(cx+ox*S*.5,cy+oy*S*.4,7,6,ox,0,Math.PI*2);
    ctx.fill();
  });
}

function drawWindSwirls(ctx, cx, cy, S) {
  ctx.strokeStyle = 'rgba(200,240,255,0.5)';
  ctx.lineWidth = 2;
  for(let i=0;i<3;i++){
    ctx.beginPath();
    ctx.arc(cx+(i-.9)*S*.3, cy-S*.1, S*.12+i*3, 0, Math.PI*1.4);
    ctx.stroke();
  }
}
