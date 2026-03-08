'use strict';

// Patron states
const PS = {
  ENTERING:          'ENTERING',
  BROWSING:          'BROWSING',
  DECIDING:          'DECIDING',
  WALKING_TO_COUNTER:'WALKING_TO_COUNTER',
  PAYING:            'PAYING',
  LEAVING:           'LEAVING',
  GONE:              'GONE',
};

const PATRON_SPEED = 80;  // pixels per second

function spawnPatron() {
  const qty = shelfQty('pack_set1');
  if (qty === 0) return;  // no stock → no new customers

  const colorIdx = Math.floor(Math.random() * CUST_PALETTE.length);
  const hairColors = ['#111','#3a2200','#8b4513','#cc9900','#cc3333','#334499'];

  const p = {
    id: G.nextPid++,
    x: WP.SPAWN.x + (Math.random() - 0.5) * 20,
    y: WP.SPAWN.y,
    color: CUST_PALETTE[colorIdx],
    hairColor: hairColors[Math.floor(Math.random() * hairColors.length)],
    name: CUST_NAMES[Math.floor(Math.random() * CUST_NAMES.length)],
    state: PS.ENTERING,
    stateTimer: 0,
    browseTime: 3000 + Math.random() * 5000,
    browseDt: 0,
    product: null,
    waypoints: [],
    tx: WP.ENTRY.x + (Math.random() - 0.5) * 32,
    ty: WP.ENTRY.y,
  };
  G.patrons.push(p);
  showToast(`${p.name} enters the shop`, '👤');
  fireTutorial('first_customer');
}

function updatePatrons(dt) {
  const toRemove = [];
  for (const p of G.patrons) {
    updatePatron(p, dt);
    if (p.state === PS.GONE) toRemove.push(p.id);
  }
  // Clean up gone patrons after a delay so the animation finishes
  G.patrons = G.patrons.filter(p => p.state !== PS.GONE);
}

function updatePatron(p, dt) {
  const dtMs = dt;

  // Move towards target
  const dx = p.tx - p.x;
  const dy = p.ty - p.y;
  const dist = Math.sqrt(dx*dx + dy*dy);
  const arrived = dist < 3;

  if (!arrived) {
    const speed = PATRON_SPEED * (dt / 1000);
    const frac = Math.min(1, speed / dist);
    p.x += dx * frac;
    p.y += dy * frac;
  }

  // State machine
  switch (p.state) {

    case PS.ENTERING:
      if (arrived) {
        setState(p, PS.BROWSING);
        p.tx = WP.BROWSE.x + (Math.random() - 0.5) * 48;
        p.ty = WP.BROWSE.y + (Math.random() - 0.5) * 16;
      }
      break;

    case PS.BROWSING:
      p.browseDt += dtMs;
      if (p.browseDt >= p.browseTime) {
        // Decide
        const qty = shelfQty('pack_set1');
        if (qty > 0) {
          setState(p, PS.DECIDING);
        } else {
          // Nothing to buy → leave disappointed
          leavePatron(p);
        }
      }
      break;

    case PS.DECIDING:
      p.stateTimer += dtMs;
      if (p.stateTimer >= 800) {
        if (Math.random() < 0.82) {
          // Pick up pack
          const slot = shelfSlot('pack_set1');
          if (slot && slot.qty > 0) {
            slot.qty--;
            p.product = 'pack_set1';
            setState(p, PS.WALKING_TO_COUNTER);
            p.tx = WP.PAY.x + (Math.random() - 0.5) * 20;
            p.ty = WP.PAY.y + (Math.random() - 0.5) * 8;
            fireTutorial('first_sale_potential');
          } else {
            leavePatron(p);
          }
        } else {
          leavePatron(p);
        }
      }
      break;

    case PS.WALKING_TO_COUNTER:
      if (arrived) {
        setState(p, PS.PAYING);
      }
      break;

    case PS.PAYING:
      p.stateTimer += dtMs;
      if (p.stateTimer >= 600) {
        // Complete sale
        if (p.product) {
          const prod = PRODUCTS[p.product];
          addMoney(prod.sellPrice);
          G.dayStats.packsSold++;
          showToast(`${p.name} bought a pack  +$${prod.sellPrice}`, '💰');
          fireTutorial('first_sale');
        }
        leavePatron(p);
      }
      break;

    case PS.LEAVING:
      if (arrived || p.y < WP.SPAWN.y + 20) {
        p.state = PS.GONE;
      }
      break;
  }
}

function setState(p, newState) {
  p.state = newState;
  p.stateTimer = 0;
}

function leavePatron(p) {
  setState(p, PS.LEAVING);
  p.tx = WP.EXIT.x + (Math.random() - 0.5) * 20;
  p.ty = WP.EXIT.y;
}

// Check if shelf is running low
function checkStockWarning() {
  const qty = shelfQty('pack_set1');
  if (qty > 0 && qty <= 5) {
    fireTutorial('low_stock');
  }
}
