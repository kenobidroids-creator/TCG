'use strict';

const G = {
  money: 500,
  day: 1,
  shopOpen: false,
  shopClosing: false,
  shopElapsed: 0,
  tradedToday: false,
  _endOfDayClose: false,

  shelf: [{ productId: 'pack_set1', qty: 0, price: 5 }],
  playerPacks: 0,      // packs player can personally open

  collection: [],
  patrons: [],
  counterQueue: [],   // ordered array of patron ids at the till

  dayStats: { moneyIn:0, moneyOut:0, packsSold:0, packsOpened:0 },

  nextSpawnIn: 5000,
  tutorialSeen: new Set(),
  nextPid: 1,
  totalDays: 0,

  // Animated cash counter for HUD
  _displayMoney: 500,
};

// ── Money ──────────────────────────────────────────────────
function addMoney(amount) {
  G.money += amount;
  if (amount > 0) G.dayStats.moneyIn  += amount;
  else            G.dayStats.moneyOut += Math.abs(amount);
  refreshHUD();
}

// ── Shelf ──────────────────────────────────────────────────
function shelfSlot(productId) {
  return G.shelf.find(s => s.productId === productId);
}
function shelfQty(productId) {
  const s = shelfSlot(productId);
  return s ? s.qty : 0;
}

// ── Collection ─────────────────────────────────────────────
function addToCollection(cardId) {
  const ex = G.collection.find(c => c.cardId === cardId);
  if (ex) ex.qty++;
  else G.collection.push({ cardId, qty:1 });
}
function collectionCount() {
  return G.collection.reduce((a, c) => a + c.qty, 0);
}

// ── HUD refresh ────────────────────────────────────────────
function refreshHUD() {
  document.getElementById('hud-money').textContent = '$' + G.money.toFixed(2);
  document.getElementById('hud-day').textContent   = 'Day ' + G.day;

  const packBadge = document.getElementById('pack-badge');
  if (packBadge) {
    packBadge.textContent = G.playerPacks > 0 ? G.playerPacks : '';
    packBadge.style.display = G.playerPacks > 0 ? 'flex' : 'none';
  }

  const shelfQtyEl = document.getElementById('shelf-qty-display');
  if (shelfQtyEl) {
    const qty = shelfQty('pack_set1');
    shelfQtyEl.textContent = qty > 0 ? `${qty} packs` : 'SOLD OUT';
    shelfQtyEl.style.color = qty === 0 ? '#ff4444' : '#aaffaa';
  }
}

// ── Persist ────────────────────────────────────────────────
function saveGame() {
  const data = {
    money: G.money, day: G.day,
    shelf: G.shelf, playerPacks: G.playerPacks,
    collection: G.collection, totalDays: G.totalDays,
    tutorialSeen: [...G.tutorialSeen],
  };
  try { localStorage.setItem('tcg_shop_v1', JSON.stringify(data)); } catch(e) {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem('tcg_shop_v1');
    if (!raw) return false;
    const d = JSON.parse(raw);
    G.money        = d.money        ?? 500;
    G.day          = d.day          ?? 1;
    G.shelf        = d.shelf        ?? G.shelf;
    G.playerPacks  = d.playerPacks  ?? 0;
    G.collection   = d.collection   ?? [];
    G.totalDays    = d.totalDays    ?? 0;
    G.tutorialSeen = new Set(d.tutorialSeen ?? []);
    G._displayMoney = G.money;
    return true;
  } catch(e) { return false; }
}

function resetDay() {
  G.dayStats = { moneyIn:0, moneyOut:0, packsSold:0, packsOpened:0 };
  G.shopElapsed  = 0;
  G.counterQueue = [];
  G.patrons      = [];
  G.shopClosing  = false;
}
