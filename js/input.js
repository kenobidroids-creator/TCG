'use strict';

function initInput() {
  const canvas = document.getElementById('game-canvas');
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('mousemove', onCanvasHover);

  document.getElementById('btn-toggle-shop').addEventListener('click', toggleShop);
  document.getElementById('btn-restock').addEventListener('click', () => UI.showRestock());
  document.getElementById('btn-end-day').addEventListener('click', endDay);
  document.getElementById('btn-collection').addEventListener('click', () => UI.showCollection());
  document.getElementById('btn-open-pack').addEventListener('click', handleOpenPackClick);
  document.getElementById('btn-next-day').addEventListener('click', nextDay);
  document.getElementById('btn-open-pack-summary').addEventListener('click', () => {
    UI.closeAll();
    handleOpenPackClick();
  });
  document.getElementById('btn-keep-all').addEventListener('click', () => {
    UI.closeAll();
    refreshHUD();
  });
  document.getElementById('tutorial-dismiss').addEventListener('click', dismissTutorial);

  // Close panels on backdrop click
  document.querySelectorAll('.panel').forEach(panel => {
    panel.addEventListener('click', (e) => {
      if (e.target === panel) UI.closeAll();
    });
  });
}

function handleOpenPackClick() {
  if (G.playerPacks <= 0) {
    showToast('No packs to open! Buy some in Restock.', '📦');
    return;
  }
  if (G.shopOpen) {
    showToast('Close the shop first to open packs.', '⚠️');
    return;
  }
  const cards = openPlayerPack();
  if (cards) UI.showPackReveal(cards);
}

function onCanvasClick(e) {
  const rect  = e.target.getBoundingClientRect();
  const scaleX = CW / rect.width;
  const scaleY = CH / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top)  * scaleY;

  const col = Math.floor(mx / TILE);
  const row = Math.floor(my / TILE);

  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
  const tile = ROOM_MAP[row][col];

  // Click on shelf → open pack or prompt restock
  if (tile === T.SHELF) {
    if (G.playerPacks > 0 && !G.shopOpen) {
      handleOpenPackClick();
    } else if (!G.shopOpen) {
      UI.showRestock();
    } else {
      showToast('Close the shop to open packs yourself.', '💡');
    }
  }

  // Click on register / counter → show day summary if closed
  if ((tile === T.COUNTER || tile === T.REGISTER) && !G.shopOpen && G.totalDays > 0) {
    showToast('Check the day summary from the end of a trading day.', '💡');
  }
}

let _hoverTile = null;
function onCanvasHover(e) {
  const rect  = e.target.getBoundingClientRect();
  const scaleX = CW / rect.width;
  const scaleY = CH / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top)  * scaleY;
  const col = Math.floor(mx / TILE);
  const row = Math.floor(my / TILE);
  const tile = ROOM_MAP[row]?.[col];

  if (tile === T.SHELF) {
    e.target.style.cursor = 'pointer';
  } else {
    e.target.style.cursor = 'default';
  }
}

// Canvas shake on holo pull
function shakeCanvas() {
  const c = document.getElementById('canvas-container');
  c.classList.remove('shake');
  void c.offsetWidth;
  c.classList.add('shake');
  setTimeout(() => c.classList.remove('shake'), 600);
}
