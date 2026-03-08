'use strict';

function openShop() {
  if (G.shopOpen) return;
  if (shelfQty('pack_set1') === 0) {
    showToast('Shelf is empty! Restock before opening.', '📦');
    return;
  }
  G.shopOpen    = true;
  G.shopClosing = false;
  G.shopElapsed = 0;
  G.nextSpawnIn = 3000;
  document.getElementById('btn-toggle-shop').textContent = '🔒 Close Shop';
  document.getElementById('btn-toggle-shop').classList.add('open');
  document.getElementById('hud-status').textContent = '🟢 OPEN';
  showToast('Shop is open! Customers incoming…', '🎉');
  fireTutorial('shop_opened');
}

function closeShop() {
  if (!G.shopOpen && !G.shopClosing) return;
  G.shopOpen    = false;
  G.shopClosing = true;

  document.getElementById('btn-toggle-shop').textContent = '🔓 Open Shop';
  document.getElementById('btn-toggle-shop').classList.remove('open');
  document.getElementById('hud-status').textContent = '🔴 CLOSING…';

  // Patrons still browsing / entering / deciding → send them out now
  G.patrons.forEach(p => {
    if ([PS.ENTERING, PS.BROWSING, PS.DECIDING].includes(p.state)) {
      leavePatron(p);
    }
  });

  // Customers in QUEUING / WAITING / PAYING finish their transactions naturally.
  // Day summary fires via onPatronGone() once the floor is empty.
  const stillActive = G.patrons.filter(p =>
    ![PS.GONE, PS.LEAVING].includes(p.state)
  ).length;

  if (stillActive === 0) {
    // Nobody left mid-transaction
    const leaving = G.patrons.filter(p => p.state === PS.LEAVING).length;
    if (leaving === 0) finalizeDayClose();
    else showToast('Letting customers finish up…', '🔒');
  } else {
    showToast('Closing time — letting customers check out first!', '🔒');
  }
}

function finalizeDayClose() {
  G.shopClosing  = false;
  G.counterQueue = [];
  document.getElementById('hud-status').textContent = '🔴 CLOSED';
  setTimeout(() => showDaySummary(), 900);
}

function toggleShop() {
  if (G.shopOpen) closeShop();
  else            openShop();
}

// Buy a box of packs from supplier
function buyBox(productId) {
  const prod = PRODUCTS[productId];
  if (!prod) return;
  if (G.money < prod.boxCost) {
    showToast(`Not enough money! Need $${prod.boxCost}`, '❌');
    return;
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

// Buy individual packs for personal opening
function buyPlayerPacks(productId, count) {
  const prod = PRODUCTS[productId];
  if (!prod) return;
  const cost = prod.buyPrice * count;
  if (G.money < cost) {
    showToast(`Need $${cost.toFixed(2)} to buy ${count} pack(s)`, '❌');
    return;
  }
  addMoney(-cost);
  G.playerPacks += count;
  refreshHUD();
  showToast(`Added ${count} pack(s) to your stash!`, '🃏');
  UI.closeAll();
}

// Tick — called every frame while shop is open
function tickShop(dt) {
  if (!G.shopOpen) return;
  G.shopElapsed += dt;
  G.nextSpawnIn -= dt;

  if (G.nextSpawnIn <= 0) {
    spawnPatron();
    checkStockWarning();
    G.nextSpawnIn = SPAWN_MIN_MS + Math.random() * (SPAWN_MAX_MS - SPAWN_MIN_MS);
  }

  if (G.shopElapsed >= SHOP_DURATION_MS) closeShop();
}

function nextDay() {
  G.day++;
  G.totalDays++;
  resetDay();
  refreshHUD();
  saveGame();
  UI.closeAll();
  showToast(`Day ${G.day} — good luck!`, '☀️');
  if (G.day === 2 && G.playerPacks === 0) {
    setTimeout(() => fireTutorial('open_a_pack'), 3000);
  }
}
