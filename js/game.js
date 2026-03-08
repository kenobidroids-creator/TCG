'use strict';

let lastTime = null;

function gameLoop(ts) {
  if (lastTime === null) lastTime = ts;
  const dt = ts - lastTime;
  lastTime = ts;

  // tickShop only while open; updatePatrons runs while open OR closing
  // (patrons finishing their queue/transactions must keep moving)
  if (G.shopOpen)                  tickShop(dt);
  if (G.shopOpen || G.shopClosing) updatePatrons(dt);

  render(dt);
  requestAnimationFrame(gameLoop);
}

function init() {
  const loaded = loadGame();

  initRender();
  initInput();
  refreshHUD();
  updateShopButtons();

  if (!loaded) {
    // First time — show welcome
    setTimeout(() => fireTutorial('welcome'), 800);
  } else {
    refreshHUD();
    showToast(`Welcome back! Day ${G.day}`, '☀️');
  }

  // Update shop status indicator
  document.getElementById('hud-status').textContent = '🔴 CLOSED';

  requestAnimationFrame(gameLoop);

  // Auto-save every 30s
  setInterval(saveGame, 30_000);
}

// ── Toast notifications ────────────────────────────────────
const _toastQueue = [];
let   _toastBusy  = false;

function showToast(msg, icon = '') {
  _toastQueue.push({ msg, icon });
  if (!_toastBusy) _flushToast();
}

function _flushToast() {
  if (_toastQueue.length === 0) { _toastBusy = false; return; }
  _toastBusy = true;
  const { msg, icon } = _toastQueue.shift();

  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-msg">${msg}</span>`;

  const container = document.getElementById('toast-container');
  container.appendChild(el);

  requestAnimationFrame(() => el.classList.add('show'));

  setTimeout(() => {
    el.classList.remove('show');
    el.classList.add('hide');
    setTimeout(() => {
      el.remove();
      setTimeout(_flushToast, 80);
    }, 400);
  }, 2600);
}

// Kick off when DOM ready
document.addEventListener('DOMContentLoaded', init);
