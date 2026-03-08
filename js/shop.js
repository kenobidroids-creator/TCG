'use strict';

// ── Open ───────────────────────────────────────────────────
function openShop() {
  if (G.shopOpen || G.shopClosing) return;
  if (shelfQty('pack_set1') === 0) {
    showToast('Shelf is empty! Restock before opening.', '📦');
    return;
  }
  G.shopOpen      = true;
  G.shopClosing   = false;
  G.tradedToday   = true;
  G.nextSpawnIn   = 2500;
  updateShopButtons();
  document.getElementById('hud-status').textContent = '🟢 OPEN';
  showToast('Shop is open! Customers incoming…', '🎉');
  fireTutorial('shop_opened');
}

// ── Close (manual = pause, not end of day) ─────────────────
function closeShop(isEndOfDay = false) {
  if (!G.shopOpen && !G.shopClosing) return;
  G.shopOpen      = false;
  G.shopClosing   = true;
  G._endOfDayClose = isEndOfDay;

  updateShopButtons();
  document.getElementById('hud-status').textContent = '🔴 CLOSING…';

  // Browsing / undecided patrons leave now
  G.patrons.forEach(p => {
    if ([PS.ENTERING, PS.BROWSING, PS.DECIDING].includes(p.state)) {
      leavePatron(p);
    }
  });

  const stillActive = G.patrons.filter(p =>
    ![PS.GONE, PS.LEAVING].includes(p.state)
  ).length;

  if (stillActive === 0) {
    const leaving = G.patrons.filter(p => p.state === PS.LEAVING).length;
    if (leaving === 0) finalizeDayClose();
    else showToast('Letting customers finish up…', '🔒');
  } else {
    showToast(
      isEndOfDay
        ? 'End of day — letting the last customers check out!'
        : 'Closed! Customers will finish paying, then you can reopen.',
      '🔒'
    );
  }
}

// Called once the floor is empty after closing
function finalizeDayClose() {
  G.shopClosing   = false;
  G.counterQueue  = [];
  document.getElementById('hud-status').textContent = '🔴 CLOSED';
  updateShopButtons();

  if (G._endOfDayClose) {
    setTimeout(() => showDaySummary(), 900);
  } else {
    // Manual pause — nothing more to do, player can reopen or end day
    showToast('All clear. Reopen or hit \'End Day\' when ready.', '✅');
  }
}

function endDay() {
  if (G.shopOpen || G.shopClosing) {
    // Close first, then end day once floor is clear
    closeShop(true);
  } else {
    // Already closed — go straight to summary
    G.tradedToday = false;
    setTimeout(() => showDaySummary(), 400);
  }
}

function toggleShop() {
  if (G.shopOpen) closeShop(false);   // manual pause
  else            openShop();
}

// ── HUD button state ───────────────────────────────────────
function updateShopButtons() {
  const btn    = document.getElementById('btn-toggle-shop');
  const endBtn = document.getElementById('btn-end-day');

  if (G.shopOpen) {
    btn.textContent = '🔒 Close';
    btn.classList.add('open');
    btn.classList.remove('primary');
    if (endBtn) endBtn.style.display = 'none';
  } else if (G.shopClosing) {
    btn.textContent = '…closing';
    btn.disabled = true;
    if (endBtn) endBtn.style.display = 'none';
  } else {
    btn.textContent = '🔓 Open Shop';
    btn.disabled = false;
    btn.classList.remove('open');
    btn.classList.add('primary');
    if (endBtn) endBtn.style.display = G.tradedToday ? 'inline-block' : 'none';
  }
}

// ── Buy box (shelf) ────────────────────────────────────────
function buyBox(productId) {
  const prod = PRODUCTS[productId];
  if (!prod) return;
  if (G.money < prod.boxCost) {
    showToast(`Not enough money! Need $${prod.boxCost}`, '❌'); return;
  }
  const slot = shelfSlot(productId);
  if (!slot) return;
  addMoney(-prod.boxCost);
  slot.qty = Math.min(slot.qty + prod.boxSize, MAX_SHELF_QTY);
  showToast(`Stocked ${prod.boxSize} packs on the shelf!`, '📦');
  fireTutorial('first_restock');
  refreshHUD();
  UI.closeAll();
}

// ── Buy personal packs ─────────────────────────────────────
function buyPlayerPacks(productId, count) {
  const prod = PRODUCTS[productId];
  if (!prod) return;
  const cost = prod.buyPrice * count;
  if (G.money < cost) {
    showToast(`Need $${cost.toFixed(2)} to buy ${count} pack(s)`, '❌'); return;
  }
  addMoney(-cost);
  G.playerPacks += count;
  refreshHUD();
  showToast(`Added ${count} pack(s) to your stash!`, '🃏');
  UI.closeAll();
}

// ── Shop tick (spawn rhythm) ───────────────────────────────
function tickShop(dt) {
  if (!G.shopOpen) return;
  G.shopElapsed += dt;
  G.nextSpawnIn -= dt;

  if (G.nextSpawnIn <= 0) {
    spawnPatron();
    checkStockWarning();
    G.nextSpawnIn = getSpawnInterval(G.shopElapsed, SHOP_DURATION_MS);

    // Occasional double-arrival: second customer 1–3s behind the first
    if (Math.random() < 0.22) {
      const burstDelay = 1000 + Math.random() * 2000;
      setTimeout(() => {
        if (G.shopOpen) spawnPatron();
      }, burstDelay);
    }
  }

  if (G.shopElapsed >= SHOP_DURATION_MS) closeShop(true);  // timer = end of day
}

// Spawn interval varies through the day like a real shop
// t=0 (9am) → t=1 (6pm)
function getSpawnInterval(elapsed, duration) {
  const t = elapsed / duration;
  let base;
  if      (t < 0.08) base = lerp(13000, 7000, t / 0.08);          // just opened — trickle builds
  else if (t < 0.30) base = lerp(7000,  4000, (t - 0.08) / 0.22); // morning rush
  else if (t < 0.50) base = lerp(4000,  7500, (t - 0.30) / 0.20); // midday lull
  else if (t < 0.72) base = lerp(7500,  4200, (t - 0.50) / 0.22); // afternoon pick-up
  else               base = lerp(4200, 13000, (t - 0.72) / 0.28); // end of day wind-down
  return base * (0.72 + Math.random() * 0.56);  // ±28% jitter
}

function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }

// ── Next day ───────────────────────────────────────────────
function nextDay() {
  G.day++;
  G.totalDays++;
  G.tradedToday = false;
  resetDay();
  refreshHUD();
  saveGame();
  UI.closeAll();
  updateShopButtons();
  showToast(`Day ${G.day} — good luck!`, '☀️');
  if (G.day === 2 && G.playerPacks === 0) {
    setTimeout(() => fireTutorial('open_a_pack'), 3000);
  }
}
