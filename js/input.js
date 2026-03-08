'use strict';

function initInput() {
  const canvas = document.getElementById('game-canvas');
  canvas.addEventListener('click',     onCanvasClick);
  canvas.addEventListener('mousemove', onCanvasHover);
  canvas.addEventListener('touchstart', onCanvasTouch, { passive: true });

  document.getElementById('btn-toggle-shop').addEventListener('click', toggleShop);
  document.getElementById('btn-restock').addEventListener('click', () => UI.showRestock());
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

  document.querySelectorAll('.panel').forEach(panel => {
    panel.addEventListener('click', e => { if (e.target === panel) UI.closeAll(); });
  });
}

function handleOpenPackClick() {
  if (G.playerPacks <= 0) { showToast('No packs to open! Buy some in Restock.', '📦'); return; }
  if (G.shopOpen)          { showToast('Close the shop first to open packs.', '⚠️'); return; }
  const cards = openPlayerPack();
  if (cards) UI.showPackReveal(cards);
}

// Convert canvas click → tile coords, accounting for CSS scaling
function getTileFromEvent(e) {
  const canvas = document.getElementById('game-canvas');
  const rect   = canvas.getBoundingClientRect();
  // canvas.width / rect.width = logical→display scale
  const scaleX = CW / rect.width;
  const scaleY = CH / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top)  * scaleY;
  return {
    col: Math.floor(mx / TILE),
    row: Math.floor(my / TILE),
    mx, my,
  };
}

function onCanvasClick(e) {
  const { col, row } = getTileFromEvent(e);
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
  const tile = ROOM_MAP[row]?.[col];

  if (tile === T.SHELF) {
    if (G.shopOpen || G.shopClosing) {
      showToast('Close the shop to open packs yourself.', '💡');
    } else if (G.playerPacks > 0) {
      handleOpenPackClick();
    } else {
      UI.showRestock();
    }
  }

  if ((tile === T.COUNTER || tile === T.REGISTER) && !G.shopOpen && !G.shopClosing) {
    if (G.totalDays > 0) showToast('Day summary shows after closing the shop.', '💡');
  }
}

function onCanvasTouch(e) {
  if (e.touches.length !== 1) return;
  const touch = e.touches[0];
  onCanvasClick({ clientX: touch.clientX, clientY: touch.clientY });
}

function onCanvasHover(e) {
  const { col, row } = getTileFromEvent(e);
  const tile = ROOM_MAP[row]?.[col];
  e.target.style.cursor = (tile === T.SHELF) ? 'pointer' : 'default';
}

// Canvas shake on holo pull
function shakeCanvas() {
  const c = document.getElementById('canvas-container');
  c.classList.remove('shake');
  void c.offsetWidth;
  c.classList.add('shake');
  setTimeout(() => c.classList.remove('shake'), 600);
}
