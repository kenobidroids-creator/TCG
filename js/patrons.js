'use strict';

const PS = {
  ENTERING:  'ENTERING',
  BROWSING:  'BROWSING',
  DECIDING:  'DECIDING',
  QUEUING:   'QUEUING',   // walking to queue slot
  WAITING:   'WAITING',   // standing in line behind someone
  PAYING:    'PAYING',    // at the till, transaction in progress
  LEAVING:   'LEAVING',
  GONE:      'GONE',
};

const PATRON_SPEED = 90; // px/s

// Browse position — in front of the shelf (one tile to the left)
const BROWSE_POS  = { x: 15.5 * TILE, y: 3.5 * TILE };
const SPAWN_POS   = { x: 3.5 * TILE,  y: -28 };
const ENTRY_POS   = { x: 3.5 * TILE,  y: 1.4 * TILE };
const EXIT_POS    = { x: 3.5 * TILE,  y: -28 };
// Queue forms in col 3-4 in front of the counter (rows 7 downward)
const QUEUE_BASE  = { col: 3, row: 7 };

function getQueuePos(index) {
  return {
    x: (QUEUE_BASE.col + 0.5) * TILE,
    y: (QUEUE_BASE.row + index + 0.5) * TILE,
  };
}

// ── Spawn ──────────────────────────────────────────────────
function spawnPatron() {
  if (shelfQty('pack_set1') === 0)     return;
  if (G.patrons.length >= 8)           return;
  // Don't spawn if queue is already full
  if (G.counterQueue.length >= 5)      return;

  const hairColors = ['#111','#3a2200','#8b4513','#cc9900','#dd3333','#334499','#666'];
  const p = {
    id:         G.nextPid++,
    x:          SPAWN_POS.x,
    y:          SPAWN_POS.y,
    color:      CUST_PALETTE[Math.floor(Math.random() * CUST_PALETTE.length)],
    hairColor:  hairColors[Math.floor(Math.random() * hairColors.length)],
    name:       CUST_NAMES[Math.floor(Math.random() * CUST_NAMES.length)],
    state:      PS.ENTERING,
    stateTimer: 0,
    browseTime: 2800 + Math.random() * 5000,
    browseDt:   0,
    product:    null,
    holding:    false,
    queueIndex: -1,
    // Path: enter → walk to browse area
    waypoints:  buildWaypoints(SPAWN_POS.x, SPAWN_POS.y, BROWSE_POS.x, BROWSE_POS.y),
  };
  G.patrons.push(p);
  showToast(`${p.name} enters the shop`, '👤');
  fireTutorial('first_customer');
}

// ── Update loop ────────────────────────────────────────────
function updatePatrons(dt) {
  for (const p of G.patrons) updatePatron(p, dt);
  G.patrons = G.patrons.filter(p => p.state !== PS.GONE);
}

function updatePatron(p, dt) {
  // Move along waypoint list
  if (p.waypoints.length > 0) {
    const wp = p.waypoints[0];
    const dx = wp.x - p.x, dy = wp.y - p.y;
    const d  = Math.sqrt(dx * dx + dy * dy);
    if (d < 3) {
      p.waypoints.shift();
    } else {
      const spd = PATRON_SPEED * (dt / 1000);
      const f   = Math.min(1, spd / d);
      p.x += dx * f;
      p.y += dy * f;
    }
  }

  const arrived = p.waypoints.length === 0;

  switch (p.state) {

    case PS.ENTERING:
      if (arrived) setState(p, PS.BROWSING);
      break;

    case PS.BROWSING:
      p.browseDt += dt;
      if (G.shopClosing) { leavePatron(p); break; }
      if (p.browseDt >= p.browseTime) setState(p, PS.DECIDING);
      break;

    case PS.DECIDING:
      p.stateTimer += dt;
      if (p.stateTimer < 600) break;
      {
        const qty  = shelfQty('pack_set1');
        const full = G.counterQueue.length >= 5;
        if (!G.shopClosing && qty > 0 && !full && Math.random() < 0.82) {
          shelfSlot('pack_set1').qty--;
          p.product = 'pack_set1';
          p.holding = true;
          joinQueue(p);
        } else {
          leavePatron(p);
        }
      }
      break;

    case PS.QUEUING:
      if (arrived) {
        setState(p, PS.WAITING);
        // Immediately promote if already at front
        if (G.counterQueue[0] === p.id) setState(p, PS.PAYING);
      }
      break;

    case PS.WAITING:
      if (G.counterQueue[0] === p.id) setState(p, PS.PAYING);
      break;

    case PS.PAYING:
      p.stateTimer += dt;
      if (p.stateTimer >= 900) {
        const prod = PRODUCTS[p.product];
        addMoney(prod.sellPrice);
        G.dayStats.packsSold++;
        p.holding = false;
        showToast(`${p.name} bought a pack  +$${prod.sellPrice}`, '💰');
        fireTutorial('first_sale');
        removeFromQueue(p);
        leavePatron(p);
      }
      break;

    case PS.LEAVING:
      if (arrived || p.y < SPAWN_POS.y + 12) {
        p.state = PS.GONE;
        onPatronGone();
      }
      break;
  }
}

// ── Queue helpers ──────────────────────────────────────────
function joinQueue(p) {
  const idx = G.counterQueue.length;
  G.counterQueue.push(p.id);
  p.queueIndex = idx;
  const qp = getQueuePos(idx);
  p.waypoints = buildWaypoints(p.x, p.y, qp.x, qp.y);
  setState(p, PS.QUEUING);
}

function removeFromQueue(p) {
  const idx = G.counterQueue.indexOf(p.id);
  if (idx !== -1) G.counterQueue.splice(idx, 1);
  p.queueIndex = -1;
  // Advance remaining queue members
  G.counterQueue.forEach((pid, i) => {
    const patron = G.patrons.find(pa => pa.id === pid);
    if (!patron) return;
    patron.queueIndex = i;
    if (patron.state === PS.WAITING || patron.state === PS.QUEUING) {
      const qp = getQueuePos(i);
      // Slide them forward smoothly
      if (patron.state === PS.WAITING) patron.waypoints = [qp];
      if (i === 0) setState(patron, PS.PAYING);
    }
  });
}

function setState(p, s) { p.state = s; p.stateTimer = 0; }

function leavePatron(p) {
  // Return held pack to shelf
  if (p.holding && p.product) {
    const slot = shelfSlot(p.product);
    if (slot) slot.qty++;
    p.holding = false;
  }
  // Remove from queue if needed
  const qi = G.counterQueue.indexOf(p.id);
  if (qi !== -1) {
    G.counterQueue.splice(qi, 1);
    // Slide others forward
    G.counterQueue.forEach((pid, i) => {
      const patron = G.patrons.find(pa => pa.id === pid);
      if (!patron) return;
      patron.queueIndex = i;
      if (patron.state === PS.WAITING) {
        patron.waypoints = [getQueuePos(i)];
        if (i === 0) setState(patron, PS.PAYING);
      }
    });
  }
  setState(p, PS.LEAVING);
  p.waypoints = buildWaypoints(p.x, p.y, EXIT_POS.x, EXIT_POS.y);
}

function onPatronGone() {
  if (!G.shopClosing) return;
  // Check if floor is now empty (all GONE or about to be)
  const stillHere = G.patrons.filter(p =>
    p.state !== PS.GONE && p.state !== PS.LEAVING
  ).length;
  // Also check LEAVING count — if everyone is leaving, wait until last one exits
  if (stillHere === 0) {
    // Give the last LEAVING patron time to clear the door
    const anyLeaving = G.patrons.some(p => p.state === PS.LEAVING);
    if (!anyLeaving) finalizeDayClose();
    // Otherwise this will fire again on the next patron's GONE transition
  }
}

function checkStockWarning() {
  const qty = shelfQty('pack_set1');
  if (qty > 0 && qty <= 5) fireTutorial('low_stock');
}

// ── Simple two-segment waypoint builder ───────────────────
// Routes around the counter/shelf using a safe horizontal highway (row 1)
// Strategy: if clear path exists in current row → L-route; else via row-1 highway
function buildWaypoints(fromX, fromY, toX, toY) {
  const pts    = [];
  const safeY  = 1.6 * TILE;  // highway row just below top wall
  const fromR  = Math.floor(fromY / TILE);
  const fromC  = Math.floor(fromX / TILE);
  const toR    = Math.floor(toY   / TILE);
  const toC    = Math.floor(toX   / TILE);

  // Already at destination
  if (Math.abs(fromX - toX) < 4 && Math.abs(fromY - toY) < 4) return pts;

  // Same column — go straight
  if (Math.abs(fromC - toC) <= 0 && colClear(fromC, fromR, toR)) {
    pts.push({ x: toX, y: toY });
    return pts;
  }

  // Try L-route: horizontal first, then vertical
  if (rowClear(fromR, fromC, toC) && colClear(toC, fromR, toR)) {
    if (Math.abs(fromX - toX) > 6) pts.push({ x: toX, y: fromY });
    pts.push({ x: toX, y: toY });
    return pts;
  }

  // Fallback: highway via row 1
  if (Math.abs(fromY - safeY) > 12) pts.push({ x: fromX, y: safeY });
  if (Math.abs(fromX - toX)   > 6)  pts.push({ x: toX,   y: safeY });
  pts.push({ x: toX, y: toY });
  return pts;
}

function rowClear(row, c0, c1) {
  const lo = Math.min(c0, c1), hi = Math.max(c0, c1);
  for (let c = lo; c <= hi; c++) {
    const t = ROOM_MAP[row]?.[c];
    if (t === T.WALL || t === T.COUNTER || t === T.REGISTER || t === T.SHELF) return false;
  }
  return true;
}
function colClear(col, r0, r1) {
  const lo = Math.min(r0, r1), hi = Math.max(r0, r1);
  for (let r = lo; r <= hi; r++) {
    const t = ROOM_MAP[r]?.[col];
    if (t === T.WALL || t === T.COUNTER || t === T.REGISTER || t === T.SHELF) return false;
  }
  return true;
}
