'use strict';

// Patron states
const PS = {
  ENTERING:  'ENTERING',
  BROWSING:  'BROWSING',
  DECIDING:  'DECIDING',
  QUEUING:   'QUEUING',   // walking to queue slot
  WAITING:   'WAITING',   // standing in queue (not at front)
  PAYING:    'PAYING',    // at counter, transaction in progress
  LEAVING:   'LEAVING',
  GONE:      'GONE',
};

const PATRON_SPEED = 90;  // px/s

// ── Spawn ──────────────────────────────────────────────────
function spawnPatron() {
  if (shelfQty('pack_set1') === 0)    return;
  if (G.patrons.length >= MAX_PATRONS) return;

  const hairColors = ['#111','#3a2200','#8b4513','#cc9900','#cc3333','#334499','#666'];
  const colorIdx   = Math.floor(Math.random() * CUST_PALETTE.length);

  const p = {
    id:         G.nextPid++,
    x:          WP.SPAWN.x,
    y:          WP.SPAWN.y,
    color:      CUST_PALETTE[colorIdx],
    hairColor:  hairColors[Math.floor(Math.random() * hairColors.length)],
    name:       CUST_NAMES[Math.floor(Math.random() * CUST_NAMES.length)],
    state:      PS.ENTERING,
    stateTimer: 0,
    browseTime: 3000 + Math.random() * 4000,
    browseDt:   0,
    product:    null,
    holding:    false,
    waypoints:  buildPath(WP.SPAWN.x, WP.SPAWN.y, WP.BROWSE.x, WP.BROWSE.y),
    queueIndex: -1,
  };

  G.patrons.push(p);
  showToast(`${p.name} enters the shop`, '👤');
  fireTutorial('first_customer');
}

// ── Main update loop ───────────────────────────────────────
function updatePatrons(dt) {
  for (const p of G.patrons) updatePatron(p, dt);
  G.patrons = G.patrons.filter(p => p.state !== PS.GONE);
}

function updatePatron(p, dt) {
  // Move along waypoints
  if (p.waypoints.length > 0) {
    const wp  = p.waypoints[0];
    const dx  = wp.x - p.x;
    const dy  = wp.y - p.y;
    const d   = Math.sqrt(dx * dx + dy * dy);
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
      // Shop closing → leave immediately
      if (G.shopClosing) { leavePatron(p); break; }
      if (p.browseDt >= p.browseTime) setState(p, PS.DECIDING);
      break;

    case PS.DECIDING:
      p.stateTimer += dt;
      if (p.stateTimer < 600) break;
      {
        const qty = shelfQty('pack_set1');
        const wantsToQueue = G.counterQueue.length < MAX_QUEUE;
        if (!G.shopClosing && qty > 0 && Math.random() < 0.82 && wantsToQueue) {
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
        tryAdvanceToPayment(p);
      }
      break;

    case PS.WAITING:
      // Promoted to PAYING when they reach front of queue
      if (G.counterQueue[0] === p.id) {
        setState(p, PS.PAYING);
      }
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
      if (arrived || p.y < WP.SPAWN.y + 10) {
        p.state = PS.GONE;
        onPatronGone();
      }
      break;
  }
}

// ── Queue management ───────────────────────────────────────
function joinQueue(p) {
  const idx = G.counterQueue.length;
  G.counterQueue.push(p.id);
  p.queueIndex = idx;
  const qp = getQueuePos(idx);
  p.waypoints = buildPath(p.x, p.y, qp.x, qp.y);
  setState(p, PS.QUEUING);
}

function tryAdvanceToPayment(p) {
  if (G.counterQueue[0] === p.id) setState(p, PS.PAYING);
}

function removeFromQueue(p) {
  const idx = G.counterQueue.indexOf(p.id);
  if (idx !== -1) G.counterQueue.splice(idx, 1);
  p.queueIndex = -1;
  // Slide remaining queue members forward one slot
  G.counterQueue.forEach((pid, i) => {
    const patron = G.patrons.find(pa => pa.id === pid);
    if (!patron) return;
    patron.queueIndex = i;
    if (patron.state === PS.WAITING) {
      // Smoothly walk to new closer position
      const qp = getQueuePos(i);
      patron.waypoints = [qp];
      // Promote front of queue
      if (i === 0) setState(patron, PS.PAYING);
    }
  });
}

function leavePatron(p) {
  // Remove from queue if queued
  const qi = G.counterQueue.indexOf(p.id);
  if (qi !== -1) {
    G.counterQueue.splice(qi, 1);
    // Slide remaining forward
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
  // Drop held pack back on shelf
  if (p.holding && p.product) {
    shelfSlot(p.product).qty++;
    p.holding = false;
  }
  setState(p, PS.LEAVING);
  p.waypoints = buildPath(p.x, p.y, WP.EXIT.x, WP.EXIT.y);
}

function setState(p, s) { p.state = s; p.stateTimer = 0; }

// Called when a patron finishes leaving
function onPatronGone() {
  if (G.shopClosing) {
    const active = G.patrons.filter(p => p.state !== PS.GONE).length;
    if (active === 0) finalizeDayClose();
  }
}

function checkStockWarning() {
  const qty = shelfQty('pack_set1');
  if (qty > 0 && qty <= 5) fireTutorial('low_stock');
}
