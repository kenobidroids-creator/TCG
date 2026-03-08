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
  // top edge highlight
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
  // frame
  ctx.fillStyle = '#8b6a2e';
  ctx.fillRect(px+2, py, 3, TILE);
  ctx.fillRect(px+TILE-5, py, 3, TILE);
}

function drawShelfUnit(ctx, px, py, slotIndex, totalSlots) {
  // Back panel
  ctx.fillStyle = '#3d2810';
  ctx.fillRect(px, py, TILE, TILE);
  // Top rail
  ctx.fillStyle = '#6b4c28';
  ctx.fillRect(px, py, TILE, 5);
  ctx.fillStyle = '#7d5c34';
  ctx.fillRect(px, py, TILE, 2);
  // Bottom plank
  ctx.fillStyle = '#5c3d18';
  ctx.fillRect(px, py + TILE - 7, TILE, 7);
  ctx.fillStyle = '#6b4c22';
  ctx.fillRect(px, py + TILE - 7, TILE, 2);
}

function drawShelfStock(ctx, qty, maxQty) {
  // Drawn over the shelf row at call site — ctx already positioned
  const ratio = qty / maxQty;
  const numPacks = Math.round(ratio * 16); // 0–16 visible packs across shelf
  if (numPacks === 0) return;

  const startX = SHELF_COLS[0] * TILE + 4;
  const totalW = (SHELF_COLS[1] - SHELF_COLS[0]) * TILE - 8;
  const packW  = Math.min(14, Math.floor(totalW / numPacks) - 1);

  for (let i = 0; i < numPacks; i++) {
    const px = startX + i * (packW + 2);
    const py = SHELF_ROW * TILE + 6;
    // Pack body
    ctx.fillStyle = '#12295e';
    ctx.fillRect(px, py, packW, 20);
    // Pack art stripe
    ctx.fillStyle = '#1a45aa';
    ctx.fillRect(px+1, py+2, packW-2, 5);
    // Foil shine
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(px+1, py+1, 3, 18);
    // Accent
    ctx.fillStyle = '#e040fb';
    ctx.fillRect(px+2, py+9, packW-4, 2);
  }
}

function drawSoldOut(ctx) {
  const cx = ((SHELF_COLS[0]+SHELF_COLS[1])/2) * TILE;
  const cy = SHELF_ROW * TILE + 14;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(cx - 38, cy - 10, 76, 18);
  ctx.fillStyle = '#ff4444';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SOLD OUT', cx, cy + 4);
  ctx.textAlign = 'left';
}

function drawCounterTile(ctx, px, py, isRegister) {
  ctx.fillStyle = '#2e1f0a';
  ctx.fillRect(px, py, TILE, TILE);
  // Top surface
  ctx.fillStyle = '#4a3010';
  ctx.fillRect(px, py, TILE, 10);
  ctx.fillStyle = '#5a3c18';
  ctx.fillRect(px, py, TILE, 3);
  // Side panel shadow
  ctx.fillStyle = '#1e1208';
  ctx.fillRect(px, py + 10, TILE, 4);

  if (isRegister) drawRegister(ctx, px, py);
}

function drawRegister(ctx, px, py) {
  // Screen
  ctx.fillStyle = '#0f0f0f';
  ctx.fillRect(px+6, py-18, 20, 16);
  ctx.fillStyle = '#0a2a1a';
  ctx.fillRect(px+8, py-16, 16, 9);
  // Screen glow
  ctx.fillStyle = '#00ff88';
  ctx.font = '5px monospace';
  ctx.fillText('$$$', px+10, py-10);
  // Keypad
  ctx.fillStyle = '#333';
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#444';
      ctx.fillRect(px+7+c*5, py-1+r*4, 4, 3);
    }
}

// ═══════════════════════════════════════════════════════════
// CUSTOMER DRAW
// ═══════════════════════════════════════════════════════════

function drawCustomer(ctx, patron) {
  const { x, y, color, state, browseDt } = patron;
  const cx = Math.round(x), cy = Math.round(y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, cy+16, 8, 4, 0, 0, Math.PI*2);
  ctx.fill();

  // Body
  ctx.fillStyle = color;
  ctx.fillRect(cx-8, cy-6, 16, 18);
  // Shoulders
  ctx.fillRect(cx-10, cy-4, 4, 8);
  ctx.fillRect(cx+6, cy-4, 4, 8);

  // Head
  ctx.fillStyle = '#f5c9a0';
  ctx.beginPath();
  ctx.arc(cx, cy-14, 9, 0, Math.PI*2);
  ctx.fill();
  // Hair
  ctx.fillStyle = patron.hairColor;
  ctx.fillRect(cx-9, cy-23, 18, 8);
  ctx.beginPath(); ctx.arc(cx, cy-23, 9, Math.PI, 0); ctx.fill();

  // Eyes
  ctx.fillStyle = '#222';
  ctx.fillRect(cx-5, cy-15, 3, 3);
  ctx.fillRect(cx+2, cy-15, 3, 3);

  // Browse bubble (thinking dots)
  if (state === 'BROWSING') {
    const t = browseDt / 1000;
    const bounce = Math.sin(t * 5) * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(cx+12, cy-24+bounce, 5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#333';
    ctx.font = '6px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('...', cx+12, cy-22+bounce);
    ctx.textAlign = 'left';
  }

  // Carrying pack
  if (state === 'WALKING_TO_COUNTER' || state === 'PAYING') {
    ctx.fillStyle = '#12295e';
    ctx.fillRect(cx-6, cy-6, 12, 16);
    ctx.fillStyle = '#1a45aa';
    ctx.fillRect(cx-5, cy-4, 10, 4);
    ctx.fillStyle = '#e040fb';
    ctx.fillRect(cx-3, cy+2, 6, 2);
  }
}

// ═══════════════════════════════════════════════════════════
// CARD CREATURE ART
// ═══════════════════════════════════════════════════════════

// Seeded RNG for consistent procedural art
function seededRng(seed) {
  let s = seed >>> 0;
  return () => { s = Math.imul(s ^ s>>>16, 0x45d9f3b); s ^= s>>>11; s = Math.imul(s ^ s>>>5, 0x1b873593); return ((s ^ s>>>16) >>> 0) / 0xFFFFFFFF; };
}

// Draw creature art onto a canvas context.
// x,y = top-left of 100×100 drawing region
function drawCreature(ctx, cardId, x, y) {
  const card = CARDS[cardId];
  const baseCol = TYPE_COLORS[card.type];
  const bgCol   = TYPE_BG[card.type];
  const W = 100, H = 100;
  const cx = x + W/2, cy = y + H/2;

  // Background gradient
  const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 54);
  bg.addColorStop(0, bgCol + 'ff');
  bg.addColorStop(1, '#00000000');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(cx, cy, 50, 0, Math.PI*2); ctx.fill();

  // Delegate to per-creature functions
  const drawFn = CREATURE_ART[cardId];
  if (drawFn) {
    drawFn(ctx, cx, cy, baseCol, card);
  } else {
    drawGenericCreature(ctx, cx, cy, baseCol, card, cardId);
  }
}

// Generic fallback — type-flavoured shapes
function drawGenericCreature(ctx, cx, cy, col, card, cardId) {
  const seed = cardId.split('').reduce((a,c) => a*31 + c.charCodeAt(0), 7);
  const rng  = seededRng(seed);
  const r    = card.rarity;
  const scale = r==='holo'?1.3 : r==='rare'?1.15 : r==='uncommon'?1.05 : 1;
  const S = 28 * scale;

  // Aura ring
  ctx.strokeStyle = col + '44';
  ctx.lineWidth = 6 * scale;
  ctx.beginPath(); ctx.arc(cx, cy-2, S+12, 0, Math.PI*2); ctx.stroke();

  // Body
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(cx, cy-2, S, 0, Math.PI*2); ctx.fill();

  // Belly
  ctx.fillStyle = lighten(col, 0.3);
  ctx.beginPath(); ctx.ellipse(cx, cy+4, S*0.55, S*0.45, 0, 0, Math.PI*2); ctx.fill();

  // Eyes based on type
  const eyeCol = card.type === 'dark' ? '#aa00ff' : card.type === 'electric' ? '#fff' : '#ffdd00';
  const eyeW = 5 * scale, eyeH = 6 * scale;
  ctx.fillStyle = eyeCol;
  ctx.fillRect(cx-12*scale-eyeW/2, cy-6*scale, eyeW, eyeH);
  ctx.fillRect(cx+12*scale-eyeW/2, cy-6*scale, eyeW, eyeH);
  ctx.fillStyle = '#111';
  ctx.fillRect(cx-12*scale, cy-5*scale, 2, eyeH-2);
  ctx.fillRect(cx+12*scale, cy-5*scale, 2, eyeH-2);

  // Type-specific accent
  switch(card.type) {
    case 'fire':
      drawFlames(ctx, cx, cy, S, col); break;
    case 'water':
      drawWaterDrops(ctx, cx, cy, S, col); break;
    case 'electric':
      drawBolts(ctx, cx, cy, S, col); break;
    case 'dark':
      drawDarkAura(ctx, cx, cy, S, col); break;
    case 'ice':
      drawIceCrystals(ctx, cx, cy, S, col); break;
    case 'nature':
      drawLeaves(ctx, cx, cy, S, col); break;
    case 'earth':
      drawRocks(ctx, cx, cy, S, col); break;
    case 'air':
      drawWindSwirls(ctx, cx, cy, S, col); break;
  }
}

// Type accent helpers
function drawFlames(ctx, cx, cy, S, col) {
  ctx.fillStyle = '#ff8c00';
  for(let i=0;i<3;i++){const ox=(-1+i)*14,h=8+i*3; ctx.beginPath(); ctx.moveTo(cx+ox-4,cy-S+2); ctx.lineTo(cx+ox,cy-S-h); ctx.lineTo(cx+ox+4,cy-S+2); ctx.closePath(); ctx.fill();}
}
function drawWaterDrops(ctx, cx, cy, S, col) {
  ctx.fillStyle = '#aaf0ff';
  [[cx-S-6,cy-4],[cx+S+6,cy-4],[cx,cy-S-6]].forEach(([dx,dy])=>{
    ctx.beginPath(); ctx.arc(dx,dy,5,0,Math.PI*2); ctx.fill();
  });
}
function drawBolts(ctx, cx, cy, S, col) {
  ctx.strokeStyle='#fff700'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(cx-4,cy-S-6); ctx.lineTo(cx+2,cy-S+4); ctx.lineTo(cx-2,cy-S+4); ctx.lineTo(cx+4,cy-S+14); ctx.stroke();
}
function drawDarkAura(ctx, cx, cy, S, col) {
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2; ctx.fillStyle='#5500aa44'; ctx.beginPath(); ctx.arc(cx+Math.cos(a)*(S+8),cy+Math.sin(a)*(S+8),6,0,Math.PI*2); ctx.fill();}
}
function drawIceCrystals(ctx, cx, cy, S, col) {
  ctx.strokeStyle='#aff0ff'; ctx.lineWidth=2;
  for(let i=0;i<3;i++){const a=i*Math.PI/3; const dx=Math.cos(a)*(S+10),dy=Math.sin(a)*(S+10); ctx.beginPath(); ctx.moveTo(cx-dx*.4,cy-dy*.4); ctx.lineTo(cx+dx,cy+dy); ctx.stroke();}
}
function drawLeaves(ctx, cx, cy, S, col) {
  ctx.fillStyle='#44ee44';
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3; ctx.beginPath(); ctx.ellipse(cx+Math.cos(a)*(S+6),cy+Math.sin(a)*(S+6),7,4,a,0,Math.PI*2); ctx.fill();}
}
function drawRocks(ctx, cx, cy, S, col) {
  ctx.fillStyle='#776644';
  [[cx-S-6,cy+6,8,6],[cx+S+2,cy+6,8,6],[cx-4,cy+S+4,10,5]].forEach(([rx,ry,rw,rh])=>{
    ctx.fillRect(rx,ry,rw,rh);
  });
}
function drawWindSwirls(ctx, cx, cy, S, col) {
  ctx.strokeStyle='#c8e8ff88'; ctx.lineWidth=2;
  for(let i=0;i<2;i++){
    ctx.beginPath(); ctx.arc(cx+(-1+i*2)*(S+4), cy-4, 7, 0.5, Math.PI*2-0.5); ctx.stroke();
  }
}

// Colour helper
function lighten(hex, amt) {
  const r=parseInt(hex.slice(1,3),16), g=parseInt(hex.slice(3,5),16), b=parseInt(hex.slice(5,7),16);
  const li = v => Math.min(255, Math.round(v + (255-v)*amt));
  return `rgb(${li(r)},${li(g)},${li(b)})`;
}

// ── Hand-crafted creature art ───────────────────────────────

const CREATURE_ART = {

  // ── EMBER FOX ─────────────────────────────────────────────
  'set1-001': (ctx, cx, cy) => {
    // Tail
    ctx.fillStyle='#ff8040';
    ctx.beginPath(); ctx.moveTo(cx-18,cy+10); ctx.quadraticCurveTo(cx-30,cy+26,cx-22,cy+36); ctx.lineTo(cx-14,cy+30); ctx.quadraticCurveTo(cx-20,cy+22,cx-10,cy+12); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(cx-20,cy+34,5,0,Math.PI*2); ctx.fill();
    // Body
    ctx.fillStyle='#ff6020'; ctx.beginPath(); ctx.ellipse(cx+4,cy+10,18,13,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#ff8040'; ctx.beginPath(); ctx.ellipse(cx+4,cy+14,10,7,0,0,Math.PI*2); ctx.fill();
    // Head
    ctx.fillStyle='#ff6020'; ctx.beginPath(); ctx.arc(cx+4,cy-8,16,0,Math.PI*2); ctx.fill();
    // Ears
    ctx.fillStyle='#cc3000';
    ctx.beginPath(); ctx.moveTo(cx-8,cy-20); ctx.lineTo(cx-16,cy-34); ctx.lineTo(cx-1,cy-22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx+16,cy-20); ctx.lineTo(cx+24,cy-34); ctx.lineTo(cx+10,cy-22); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#ff9977';
    ctx.beginPath(); ctx.moveTo(cx-8,cy-22); ctx.lineTo(cx-13,cy-30); ctx.lineTo(cx-2,cy-22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx+14,cy-22); ctx.lineTo(cx+20,cy-30); ctx.lineTo(cx+8,cy-22); ctx.closePath(); ctx.fill();
    // Eyes
    ctx.fillStyle='#ffdd00'; ctx.beginPath(); ctx.ellipse(cx-4,cy-10,5,5,0,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx+12,cy-10,5,5,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#111'; ctx.beginPath(); ctx.arc(cx-3,cy-10,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+12,cy-10,3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(cx-4,cy-12,1.5,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+11,cy-12,1.5,0,Math.PI*2); ctx.fill();
    // Nose
    ctx.fillStyle='#ff8888'; ctx.beginPath(); ctx.arc(cx+4,cy-3,3,0,Math.PI*2); ctx.fill();
    // Legs
    ctx.fillStyle='#cc3000';
    ctx.fillRect(cx-4,cy+20,8,16); ctx.fillRect(cx+12,cy+20,8,16);
  },

  // ── TIDE CRAB ─────────────────────────────────────────────
  'set1-002': (ctx, cx, cy) => {
    const col='#3ab4d4', dark='#1a7090';
    // Claws
    ctx.fillStyle=dark;
    ctx.beginPath(); ctx.ellipse(cx-30,cy,12,8,Math.PI*0.3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx+30,cy,12,8,-Math.PI*0.3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.ellipse(cx-26,cy-2,9,6,Math.PI*0.3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx+26,cy-2,9,6,-Math.PI*0.3,0,Math.PI*2); ctx.fill();
    // Arms
    ctx.fillStyle=dark; ctx.fillRect(cx-24,cy+2,10,6); ctx.fillRect(cx+14,cy+2,10,6);
    // Shell body
    ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(cx,cy+8,26,18,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=dark; ctx.beginPath(); ctx.ellipse(cx,cy+6,22,14,0,0,Math.PI*2); ctx.fill();
    // Shell pattern
    ctx.strokeStyle=col+'88'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(cx,cy+6,18,Math.PI*0.8,Math.PI*0.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx,cy+6,11,Math.PI*0.8,Math.PI*0.2); ctx.stroke();
    // Eyestalks
    ctx.fillStyle=dark; ctx.fillRect(cx-8,cy-10,4,12); ctx.fillRect(cx+4,cy-10,4,12);
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(cx-6,cy-14,6,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+6,cy-14,6,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#111'; ctx.beginPath(); ctx.arc(cx-6,cy-13,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+6,cy-13,3,0,Math.PI*2); ctx.fill();
    // Legs
    ctx.strokeStyle=dark; ctx.lineWidth=3;
    for(let i=0;i<3;i++){
      const lx=cx-12+i*8, dir=i%2===0?1:-1;
      ctx.beginPath(); ctx.moveTo(lx,cy+20); ctx.lineTo(lx+dir*10,cy+34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx+12-i*8,cy+20); ctx.lineTo(cx+12-i*8+dir*(-10),cy+34); ctx.stroke();
    }
  },

  // ── STONE TURTLE ─────────────────────────────────────────
  'set1-003': (ctx, cx, cy) => {
    const shell='#7a6a3a', dark='#4a3a1a', skin='#8a9a6a';
    // Shell dome
    ctx.fillStyle=dark; ctx.beginPath(); ctx.ellipse(cx,cy,30,22,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=shell; ctx.beginPath(); ctx.ellipse(cx,cy-2,26,20,0,0,Math.PI*2); ctx.fill();
    // Shell plates
    ctx.strokeStyle=dark; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(cx,cy-22); ctx.lineTo(cx,cy+16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-20,cy-8); ctx.lineTo(cx+20,cy-8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-16,cy+6); ctx.lineTo(cx+16,cy+6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-24,cy-2); ctx.lineTo(cx-14,cy-18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx+24,cy-2); ctx.lineTo(cx+14,cy-18); ctx.stroke();
    // Head
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(cx,cy-28,12,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=dark; ctx.beginPath(); ctx.arc(cx-4,cy-30,4,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+4,cy-30,4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#ffff88'; ctx.beginPath(); ctx.arc(cx-4,cy-30,2,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+4,cy-30,2,0,Math.PI*2); ctx.fill();
    // Legs
    ctx.fillStyle=skin;
    ctx.beginPath(); ctx.ellipse(cx-32,cy+8,10,7,Math.PI*0.4,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx+32,cy+8,10,7,-Math.PI*0.4,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx-26,cy+24,10,7,Math.PI*0.2,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx+26,cy+24,10,7,-Math.PI*0.2,0,Math.PI*2); ctx.fill();
    // Tail
    ctx.beginPath(); ctx.arc(cx,cy+30,6,0,Math.PI*2); ctx.fill();
  },

  // ── SOLARIS PHOENIX (HOLO) ────────────────────────────────
  'set1-023': (ctx, cx, cy) => {
    // Outer glow rings
    for(let i=3;i>0;i--){
      ctx.strokeStyle=`rgba(255,${160+i*20},0,${0.15*i})`;
      ctx.lineWidth=8;
      ctx.beginPath(); ctx.arc(cx,cy-4,30+i*8,0,Math.PI*2); ctx.stroke();
    }
    // Tail feathers
    const tailCols=['#ff6000','#ff9000','#ffcc00','#ff3000'];
    const tails=[[-30,28,Math.PI*0.8],[-18,34,Math.PI*0.65],[0,38,Math.PI*0.5],[18,34,Math.PI*0.35],[30,28,Math.PI*0.2]];
    tails.forEach(([tx,ty,ang],i)=>{
      ctx.fillStyle=tailCols[i%tailCols.length];
      ctx.beginPath();
      ctx.moveTo(cx+tx*0.4,cy+ty*0.3);
      ctx.quadraticCurveTo(cx+tx*0.8,cy+ty*0.7,cx+tx,cy+ty);
      ctx.lineTo(cx+tx*1.05,cy+ty+4);
      ctx.quadraticCurveTo(cx+tx*0.7,cy+ty*0.8,cx+tx*0.35,cy+ty*0.35);
      ctx.closePath(); ctx.fill();
    });
    // Wings
    ctx.fillStyle='#ff8000';
    ctx.beginPath(); ctx.moveTo(cx-4,cy-4); ctx.bezierCurveTo(cx-50,cy-30,cx-46,cy+10,cx-10,cy+4); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#ff6000';
    ctx.beginPath(); ctx.moveTo(cx+4,cy-4); ctx.bezierCurveTo(cx+50,cy-30,cx+46,cy+10,cx+10,cy+4); ctx.closePath(); ctx.fill();
    // Wing highlights
    ctx.fillStyle='#ffcc00';
    ctx.beginPath(); ctx.moveTo(cx-4,cy-4); ctx.bezierCurveTo(cx-40,cy-25,cx-38,cy+4,cx-10,cy+2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx+4,cy-4); ctx.bezierCurveTo(cx+40,cy-25,cx+38,cy+4,cx+10,cy+2); ctx.closePath(); ctx.fill();
    // Body
    const bodyGrad=ctx.createRadialGradient(cx,cy-6,4,cx,cy-6,22);
    bodyGrad.addColorStop(0,'#fff5aa');
    bodyGrad.addColorStop(0.5,'#ffa500');
    bodyGrad.addColorStop(1,'#cc4400');
    ctx.fillStyle=bodyGrad;
    ctx.beginPath(); ctx.arc(cx,cy-6,22,0,Math.PI*2); ctx.fill();
    // Head crest
    ctx.fillStyle='#ffff00';
    for(let i=0;i<5;i++){const a=-Math.PI/2+(-2+i)*0.25; ctx.beginPath(); ctx.moveTo(cx,cy-22); ctx.lineTo(cx+Math.cos(a)*18,cy-22+Math.sin(a)*18); ctx.lineTo(cx+Math.cos(a+0.15)*10,cy-22+Math.sin(a+0.15)*10); ctx.closePath(); ctx.fill();}
    // Head
    ctx.fillStyle='#ff8800'; ctx.beginPath(); ctx.arc(cx,cy-26,14,0,Math.PI*2); ctx.fill();
    // Eyes (golden)
    ctx.fillStyle='#ffff00'; ctx.beginPath(); ctx.arc(cx-5,cy-28,5,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+5,cy-28,5,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#111'; ctx.beginPath(); ctx.arc(cx-5,cy-28,2.5,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+5,cy-28,2.5,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(cx-6,cy-29,1,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+4,cy-29,1,0,Math.PI*2); ctx.fill();
    // Beak
    ctx.fillStyle='#ff6600';
    ctx.beginPath(); ctx.moveTo(cx-3,cy-22); ctx.lineTo(cx+3,cy-22); ctx.lineTo(cx,cy-18); ctx.closePath(); ctx.fill();
    // Sparkles
    ctx.fillStyle='#ffffaa';
    [[cx-38,cy-20],[cx+40,cy-16],[cx-34,cy+14],[cx+36,cy+10],[cx,cy-44]].forEach(([sx,sy])=>{
      ctx.beginPath(); ctx.moveTo(sx,sy-5); ctx.lineTo(sx+1.5,sy-1.5); ctx.lineTo(sx+5,sy); ctx.lineTo(sx+1.5,sy+1.5); ctx.lineTo(sx,sy+5); ctx.lineTo(sx-1.5,sy+1.5); ctx.lineTo(sx-5,sy); ctx.lineTo(sx-1.5,sy-1.5); ctx.closePath(); ctx.fill();
    });
  },

  // ── VOID LEVIATHAN (HOLO) ─────────────────────────────────
  'set1-024': (ctx, cx, cy) => {
    // Deep void aura
    for(let i=3;i>0;i--){
      ctx.fillStyle=`rgba(80,0,160,${0.12*i})`;
      ctx.beginPath(); ctx.arc(cx,cy,38+i*6,0,Math.PI*2); ctx.fill();
    }
    // Body segments (serpentine)
    const segs=[[cx+14,cy-18],[cx+6,cy-4],[cx-4,cy+8],[cx-10,cy+22],[cx-2,cy+36]];
    segs.forEach(([sx,sy],i)=>{
      const r=20-i*2;
      const g=ctx.createRadialGradient(sx,sy,2,sx,sy,r);
      g.addColorStop(0,'#8800ff');
      g.addColorStop(0.5,'#4400aa');
      g.addColorStop(1,'#11003a');
      ctx.fillStyle=g;
      ctx.beginPath(); ctx.arc(sx,sy,r,0,Math.PI*2); ctx.fill();
    });
    // Fins
    ctx.fillStyle='#6600cc44';
    [[-16,cy-10,-24,cy-26],[cx+24,cy-14,cx+36,cy-28],[cx-20,cy+16,cx-32,cy+8]].forEach(([fx1,fy1,fx2,fy2])=>{
      ctx.beginPath(); ctx.moveTo(cx+fx1*0.1+cx*0.9,fy1); ctx.lineTo(fx2,fy2); ctx.lineTo(cx+fx1*0.1+cx*0.9+8,fy1+6); ctx.closePath(); ctx.fill();
    });
    // Head glow
    const hg=ctx.createRadialGradient(cx+14,cy-24,2,cx+14,cy-24,22);
    hg.addColorStop(0,'#aa44ff'); hg.addColorStop(1,'#330077');
    ctx.fillStyle=hg;
    ctx.beginPath(); ctx.arc(cx+14,cy-24,22,0,Math.PI*2); ctx.fill();
    // Eyes
    ctx.fillStyle='#ff00ff'; ctx.beginPath(); ctx.arc(cx+8,cy-28,6,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+20,cy-28,6,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#111'; ctx.beginPath(); ctx.arc(cx+8,cy-28,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+20,cy-28,3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(cx+7,cy-30,1.5,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+19,cy-30,1.5,0,Math.PI*2); ctx.fill();
    // Void particles
    ctx.fillStyle='#cc88ff';
    [[cx-30,cy-30],[cx+40,cy-10],[cx-36,cy+20],[cx+30,cy+30],[cx+20,cy-44]].forEach(([px,py])=>{
      ctx.beginPath(); ctx.arc(px,py,3,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='#8800ff44'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(px,py,8,0,Math.PI*2); ctx.stroke();
    });
    // Tentacles at tail
    ctx.strokeStyle='#7700bb'; ctx.lineWidth=3;
    [[-8,cy+34],[0,cy+36],[8,cy+34]].forEach(([tx,ty])=>{
      ctx.beginPath(); ctx.moveTo(cx-2,ty); ctx.quadraticCurveTo(cx+tx*2,ty+10,cx+tx*3,ty+20); ctx.stroke();
    });
  },
};
