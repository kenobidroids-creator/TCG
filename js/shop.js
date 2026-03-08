'use strict';

function openShop() {
  if (G.shopOpen) return;
  const qty = shelfQty('pack_set1');
  if (qty === 0) {
    showToast('Shelf is empty! Restock before opening.', '📦');
    return;
  }
  G.shopOpen = true;
  G.shopElapsed = 0;
  G.nextSpawnIn = 3000;
  document.getElementById('btn-toggle-shop').textContent = '🔒 Close Shop';
  document.getElementById('btn-toggle-shop').classList.add('open');
  document.getElementById('hud-status').textContent = '🟢 OPEN';
  showToast('Shop is open! Customers incoming…', '🎉');
  fireTutorial('shop_opened');
}

function closeShop() {
  if (!G.shopOpen) return;
  G.shopOpen = false;
  // Clear remaining patrons politely
  G.patrons.forEach(p => {
    if (p.state !== PS.PAYING && p.state !== PS.GONE) {
      leavePatron(p);
    }
  });
  document.getElementById('btn-toggle-shop').textContent = '🔓 Open Shop';
  document.getElementById('btn-toggle-shop').classList.remove('open');
  document.getElementById('hud-status').textContent = '🔴 CLOSED';
  // Show summary after a beat
  setTimeout(() => showDaySummary(), 1200);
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
  slot.qty += prod.boxSize;
  if (slot.qty > MAX_SHELF_QTY) slot.qty = MAX_SHELF_QTY; // cap at max

  showToast(`Stocked ${prod.boxSize} packs on the shelf!`, '📦');
  fireTutorial('first_restock');
  refreshHUD();
  UI.closeAll();
}

// Buy individual packs for player to open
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
    const interval = SPAWN_MIN_MS + Math.random() * (SPAWN_MAX_MS - SPAWN_MIN_MS);
    G.nextSpawnIn = interval;
  }

  if (G.shopElapsed >= SHOP_DURATION_MS) {
    closeShop();
  }
}

// Advance to the next day
function nextDay() {
  G.day++;
  G.totalDays++;
  resetDay();
  refreshHUD();
  saveGame();
  UI.closeAll();
  showToast(`Day ${G.day} — good luck!`, '☀️');
  // Tutorial prompts on day 2
  if (G.day === 2 && G.dayStats.packsOpened === 0) {
    setTimeout(() => fireTutorial('open_a_pack'), 3000);
  }
}
