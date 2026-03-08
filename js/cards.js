'use strict';

// Generate 5 cards using the pull table
function generatePack(setId = 'set1') {
  const cards = [];
  for (let slot = 0; slot < 5; slot++) {
    const rates = PULL_TABLE[slot];
    const roll  = Math.random();
    let rarity;
    if      (roll < rates[0])                               rarity = 'common';
    else if (roll < rates[0] + rates[1])                    rarity = 'uncommon';
    else if (roll < rates[0] + rates[1] + rates[2])         rarity = 'rare';
    else                                                     rarity = 'holo';

    const pool   = CARD_POOL[rarity];
    const cardId = pool[Math.floor(Math.random() * pool.length)];
    cards.push(cardId);
  }
  return cards;
}

// Open a pack from player's personal reserve
function openPlayerPack() {
  if (G.playerPacks <= 0) return null;
  G.playerPacks--;
  G.dayStats.packsOpened++;
  const cards = generatePack();
  cards.forEach(id => addToCollection(id));
  refreshHUD();
  fireTutorial('first_pack_opened');
  return cards;
}

// Is this card considered "special" (highlight on reveal)?
function isHit(cardId) {
  const rarity = CARDS[cardId].rarity;
  return rarity === 'rare' || rarity === 'holo';
}

// Build display HTML for a single card face (rendered into pack reveal)
function buildCardFaceHTML(cardId) {
  const card    = CARDS[cardId];
  const rmeta   = RARITY_META[card.rarity];
  const typeCol = TYPE_COLORS[card.type];
  const bgCol   = TYPE_BG[card.type];
  const hit     = isHit(cardId);
  return `
    <div class="card-face type-${card.type} rarity-${card.rarity}" data-id="${cardId}" style="background:${bgCol}; border-color:${rmeta.color}${hit?';box-shadow:0 0 18px '+rmeta.glow:''}">
      <div class="card-number">#${cardId.split('-')[1]}</div>
      <canvas class="card-art-canvas" width="100" height="100"></canvas>
      <div class="card-name" style="color:${rmeta.color}">${card.name}</div>
      <div class="card-type-row">
        <span class="card-type-icon">${TYPE_EMOJI[card.type]}</span>
        <span class="card-type-name" style="color:${typeCol}">${card.type.toUpperCase()}</span>
      </div>
      <div class="card-stats">
        <span class="card-power">PWR ${card.power}</span>
        <span class="card-stars" style="color:${rmeta.color}">${rmeta.stars}</span>
      </div>
      <div class="card-rarity-label" style="color:${rmeta.color}">${rmeta.label}</div>
      ${card.rarity === 'holo' ? '<div class="holo-shine"></div>' : ''}
    </div>`;
}
