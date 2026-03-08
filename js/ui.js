'use strict';

const UI = {

  // ── Restock Panel ─────────────────────────────────────────
  showRestock() {
    const el = document.getElementById('panel-restock');
    const itemsEl = document.getElementById('restock-items');
    itemsEl.innerHTML = '';

    Object.values(PRODUCTS).forEach(prod => {
      const playerQty  = shelfQty(prod.id);
      const canAffordBox = G.money >= prod.boxCost;
      const canAffordPack = G.money >= prod.buyPrice;
      const div = document.createElement('div');
      div.className = 'restock-item';
      div.innerHTML = `
        <div class="restock-header">
          <span class="restock-icon">${prod.icon}</span>
          <div class="restock-info">
            <div class="restock-name">${prod.fullName}</div>
            <div class="restock-detail">Set 1  ·  ${prod.cardsPerPack} cards/pack</div>
          </div>
          <div class="restock-shelf">
            <span class="shelf-num" style="color:${playerQty===0?'#ff5555':'#aaffaa'}">${playerQty}</span>
            <span class="shelf-label">on shelf</span>
          </div>
        </div>
        <div class="restock-actions">
          <div class="restock-option ${canAffordBox?'':'disabled'}">
            <div class="option-title">📦 Buy a Box</div>
            <div class="option-detail">${prod.boxSize} packs → shelf</div>
            <div class="option-cost">$${prod.boxCost.toFixed(2)}</div>
            <button class="btn-buy-box" onclick="buyBox('${prod.id}')" ${canAffordBox?'':'disabled'}>
              Stock Shelf
            </button>
          </div>
          <div class="restock-divider">or</div>
          <div class="restock-option personal ${canAffordPack?'':'disabled'}">
            <div class="option-title">🃏 Personal Packs</div>
            <div class="option-detail">Open yourself · collect cards</div>
            <div class="option-cost">$${prod.buyPrice.toFixed(2)} each</div>
            <div class="pack-qty-row">
              <button class="btn-qty" onclick="UI.changePackQty(-1)">−</button>
              <span id="pack-qty-val">1</span>
              <button class="btn-qty" onclick="UI.changePackQty(1)">+</button>
              <button class="btn-buy-personal" onclick="UI.buyPersonalPacks('${prod.id}')">
                Buy (<span id="personal-cost">$${prod.buyPrice.toFixed(2)}</span>)
              </button>
            </div>
          </div>
        </div>`;
      itemsEl.appendChild(div);
    });

    el.classList.remove('hidden');
    el.classList.add('visible');
    this._packQty = 1;
  },

  _packQty: 1,

  changePackQty(delta) {
    this._packQty = Math.max(1, Math.min(12, this._packQty + delta));
    const qtyEl  = document.getElementById('pack-qty-val');
    const costEl = document.getElementById('personal-cost');
    if (qtyEl) qtyEl.textContent = this._packQty;
    if (costEl) {
      const cost = PRODUCTS.pack_set1.buyPrice * this._packQty;
      costEl.textContent = `$${cost.toFixed(2)}`;
    }
  },

  buyPersonalPacks(productId) {
    buyPlayerPacks(productId, this._packQty);
    fireTutorial('pack_bought');
  },

  // ── Pack Reveal Panel ─────────────────────────────────────
  showPackReveal(cards) {
    const panel = document.getElementById('panel-pack-reveal');
    const area  = document.getElementById('card-reveal-area');
    area.innerHTML = '';
    document.getElementById('reveal-controls').classList.add('hidden');
    panel.classList.remove('hidden');
    panel.classList.add('visible');

    const fragments = cards.map((id, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'card-flip';
      wrap.dataset.idx = i;
      wrap.innerHTML = `
        <div class="card-flip-inner">
          <div class="card-back">
            <div class="card-back-logo">✦<br>ELEMENTALS<br>✦</div>
          </div>
          ${buildCardFaceHTML(id)}
        </div>`;
      area.appendChild(wrap);
      return { wrap, id };
    });

    // Flip cards one by one
    fragments.forEach(({ wrap, id }, i) => {
      setTimeout(() => {
        wrap.classList.add('revealed');
        // Draw creature art onto the canvas after flip
        setTimeout(() => {
          const artCanvas = wrap.querySelector('.card-art-canvas');
          if (artCanvas) {
            const artCtx = artCanvas.getContext('2d');
            drawCreature(artCtx, id, 0, 0);
          }
          // Shake screen on hit
          if (isHit(id)) {
            shakeCanvas();
            showToast(`✨ ${CARDS[id].name} — ${RARITY_META[CARDS[id].rarity].label}!`, '🌟');
          }
        }, 340);
      }, 400 + i * 500);
    });

    // Show controls after all cards flipped
    setTimeout(() => {
      document.getElementById('reveal-controls').classList.remove('hidden');
    }, 400 + cards.length * 500 + 600);
  },

  // ── Day Summary ───────────────────────────────────────────
  showDaySummary() {
    const panel = document.getElementById('panel-day-summary');
    const content = document.getElementById('summary-content');
    const s = G.dayStats;
    const net = s.moneyIn - s.moneyOut;

    content.innerHTML = `
      <div class="summary-title">Day ${G.day} Summary</div>
      <div class="summary-divider">━━━━━━━━━━━━━━━━</div>
      <div class="summary-row">
        <span class="sum-label">Revenue</span>
        <span class="sum-val positive">+$${s.moneyIn.toFixed(2)}</span>
      </div>
      <div class="summary-row">
        <span class="sum-label">Restocking</span>
        <span class="sum-val negative">−$${s.moneyOut.toFixed(2)}</span>
      </div>
      <div class="summary-divider">────────────────</div>
      <div class="summary-row net">
        <span class="sum-label">Net</span>
        <span class="sum-val ${net>=0?'positive':'negative'}">${net>=0?'+':''}$${net.toFixed(2)}</span>
      </div>
      <div class="summary-spacer"></div>
      <div class="summary-row small">
        <span class="sum-label">Packs sold</span><span class="sum-val">${s.packsSold}</span>
      </div>
      <div class="summary-row small">
        <span class="sum-label">Packs opened (you)</span><span class="sum-val">${s.packsOpened}</span>
      </div>
      <div class="summary-row small">
        <span class="sum-label">Cards collected</span><span class="sum-val">${collectionCount()}</span>
      </div>
      <div class="summary-divider">━━━━━━━━━━━━━━━━</div>
      <div class="summary-row balance">
        <span class="sum-label">Balance</span>
        <span class="sum-val">${'$' + G.money.toFixed(2)}</span>
      </div>`;

    const openPackBtn = document.getElementById('btn-open-pack-summary');
    openPackBtn.style.display = G.playerPacks > 0 ? 'inline-block' : 'none';
    openPackBtn.textContent = `🃏 Open Packs (${G.playerPacks})`;

    panel.classList.remove('hidden');
    panel.classList.add('visible');
  },

  // ── Collection Panel ──────────────────────────────────────
  showCollection() {
    const panel = document.getElementById('panel-collection');
    const grid  = document.getElementById('collection-grid');
    grid.innerHTML = '';

    if (G.collection.length === 0) {
      grid.innerHTML = '<div class="empty-state">No cards yet!<br>Open some packs to start collecting.</div>';
    } else {
      // Sort by rarity order then card id
      const sorted = [...G.collection].sort((a, b) => {
        const ra = RARITY_META[CARDS[a.cardId].rarity].order;
        const rb = RARITY_META[CARDS[b.cardId].rarity].order;
        return rb - ra || a.cardId.localeCompare(b.cardId);
      });

      sorted.forEach(({ cardId, qty }) => {
        const card  = CARDS[cardId];
        const rmeta = RARITY_META[card.rarity];
        const item  = document.createElement('div');
        item.className = `coll-card rarity-${card.rarity}`;
        item.style.borderColor = rmeta.color;
        item.innerHTML = `
          <canvas class="coll-art" width="60" height="60" data-id="${cardId}"></canvas>
          <div class="coll-name" style="color:${rmeta.color}">${card.name}</div>
          <div class="coll-qty">×${qty}</div>`;
        grid.appendChild(item);
      });

      // Draw art on each mini canvas
      requestAnimationFrame(() => {
        grid.querySelectorAll('.coll-art').forEach(c => {
          const artCtx = c.getContext('2d');
          artCtx.save();
          artCtx.scale(0.6, 0.6);
          drawCreature(artCtx, c.dataset.id, 0, 0);
          artCtx.restore();
        });
      });
    }

    panel.classList.remove('hidden');
    panel.classList.add('visible');
  },

  closeAll() {
    document.querySelectorAll('.panel').forEach(p => {
      p.classList.add('hidden');
      p.classList.remove('visible');
    });
  },
};

// Proxy for shop.js → UI bridge
function showDaySummary() { UI.showDaySummary(); }

// ── Tutorial ───────────────────────────────────────────────
const TUTORIALS = {
  welcome: {
    msg: "Welcome to Card Corner! You've got $500 to start. Tap 📦 Restock to order your first box of packs.",
    trigger: 'welcome',
  },
  first_restock: {
    msg: "Your shelf is stocked! Now tap 🔓 Open Shop to let customers in.",
    trigger: 'first_restock',
  },
  shop_opened: {
    msg: "Shop's open! Customers will walk in, browse the shelf, and head to the counter. Sit back and watch!",
    trigger: 'shop_opened',
  },
  first_customer: {
    msg: "Your first customer! They'll browse and decide whether to buy.",
    trigger: 'first_customer',
  },
  first_sale: {
    msg: "Cha-ching! 💰 First sale done. Keep an eye on stock — restock before you run out.",
    trigger: 'first_sale',
  },
  low_stock: {
    msg: "Running low on packs! Consider ordering another box before customers are turned away.",
    trigger: 'low_stock',
  },
  open_a_pack: {
    msg: "Psst — you can open packs yourself! Buy some in 📦 Restock → Personal Packs, then click the shelf.",
    trigger: 'open_a_pack',
  },
  first_pack_opened: {
    msg: "Nice pulls! Cards go straight into your collection. Check it with the 🗃️ button below.",
    trigger: 'first_pack_opened',
  },
  pack_bought: {
    msg: 'Packs added to your stash! Close the shop, then click the shelf to open them.',
    trigger: 'pack_bought',
  },
};

function fireTutorial(key) {
  if (G.tutorialSeen.has(key)) return;
  const tut = TUTORIALS[key];
  if (!tut) return;
  G.tutorialSeen.add(key);
  showTutorialTooltip(tut.msg);
}

function showTutorialTooltip(msg) {
  const el   = document.getElementById('tutorial-tooltip');
  const text = document.getElementById('tutorial-text');
  text.textContent = msg;
  el.classList.remove('hidden');
  el.classList.add('show');
}

function dismissTutorial() {
  const el = document.getElementById('tutorial-tooltip');
  el.classList.remove('show');
  setTimeout(() => el.classList.add('hidden'), 400);
}
