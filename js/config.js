'use strict';

// ── Rendering ──────────────────────────────────────────────
const TILE = 32;
const COLS = 20;
const ROWS = 15;
const CW   = COLS * TILE;   // 640
const CH   = ROWS * TILE;   // 480

// Tile IDs
const T = { FLOOR:0, WALL:1, DOOR:2, SHELF:3, COUNTER:4, REGISTER:5 };

// Tiles that block patron movement
const BLOCKED_TILES = new Set([T.WALL, T.COUNTER, T.REGISTER, T.SHELF]);

// ── Room layout ────────────────────────────────────────────
//  Door top-left (col 3)  ·  Counter left wall col 2 rows 4-6
//  Shelf right wall col 17 rows 2-4  ·  col 1 = keeper gap
const ROOM_MAP = [
// 0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19
  [1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],  // 0 top wall + door col 3
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 1 floor
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 1],  // 2 shelf
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 1],  // 3 shelf
  [1, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 1],  // 4 counter + shelf
  [1, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 5 register
  [1, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 6 counter
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 7
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 8
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 9
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 10
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 11
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 12
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  // 13
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],  // 14 bottom wall
];

// ── Layout constants ───────────────────────────────────────
const COUNTER_COL   = 2;
const COUNTER_ROWS  = [4, 5, 6];
const REGISTER_ROW  = 5;
const SHELF_COL     = 17;
const SHELF_ROWS    = [2, 3, 4];
const MAX_SHELF_QTY = 36;
const DOOR_COL      = 3;

// ── World waypoints ────────────────────────────────────────
const WP = {
  SPAWN:         { x: 3.5 * TILE, y: -24 },
  ENTRY:         { x: 3.5 * TILE, y: 1.5 * TILE },
  BROWSE:        { x: 15.5 * TILE, y: 3.5 * TILE },  // left of shelf
  EXIT:          { x: 3.5 * TILE, y: -24 },
  SAFE_Y:        1.5 * TILE,                           // highway row
  QUEUE_X:       3.5 * TILE,                           // in front of counter
  QUEUE_BASE_ROW: 5,                                   // register level
};

function getQueuePos(index) {
  return {
    x: WP.QUEUE_X,
    y: (WP.QUEUE_BASE_ROW + index) * TILE + TILE * 0.5,
  };
}

const MAX_QUEUE     = 5;
const MAX_PATRONS   = 7;

// ── Pathfinding helpers ────────────────────────────────────
function isRowClear(row, colA, colB) {
  const lo = Math.min(colA, colB), hi = Math.max(colA, colB);
  for (let c = lo; c <= hi; c++) {
    if (BLOCKED_TILES.has(ROOM_MAP[row]?.[c])) return false;
  }
  return true;
}

function isColClear(col, rowA, rowB) {
  const lo = Math.min(rowA, rowB), hi = Math.max(rowA, rowB);
  for (let r = lo; r <= hi; r++) {
    if (BLOCKED_TILES.has(ROOM_MAP[r]?.[col])) return false;
  }
  return true;
}

// Build a simple L-shaped (or direct) waypoint path between two world positions.
// Prefers horizontal-first routing; falls back to safe top-row highway.
function buildPath(fromX, fromY, toX, toY) {
  const safeY  = WP.SAFE_Y;
  const fromRow = Math.floor(fromY / TILE);
  const fromCol = Math.floor(fromX / TILE);
  const toRow   = Math.floor(toY   / TILE);
  const toCol   = Math.floor(toX   / TILE);
  const pts     = [];

  // Same approximate row — go direct
  if (Math.abs(fromRow - toRow) <= 0 &&
      isRowClear(fromRow, Math.min(fromCol, toCol), Math.max(fromCol, toCol))) {
    pts.push({ x: toX, y: toY });
    return pts;
  }

  // Can we go horizontal in current row then vertical to destination?
  if (isRowClear(fromRow, Math.min(fromCol, toCol), Math.max(fromCol, toCol)) &&
      isColClear(toCol,   Math.min(fromRow, toRow),  Math.max(fromRow, toRow))) {
    if (Math.abs(fromX - toX) > 4) pts.push({ x: toX, y: fromY });
    pts.push({ x: toX, y: toY });
    return pts;
  }

  // Fallback — route via safe top-row highway
  if (Math.abs(fromY - safeY) > TILE * 0.4) pts.push({ x: fromX, y: safeY });
  if (Math.abs(fromX - toX)   > TILE * 0.4) pts.push({ x: toX,   y: safeY });
  pts.push({ x: toX, y: toY });
  return pts;
}

// ── Timing ─────────────────────────────────────────────────
const SPAWN_MIN_MS    = 6000;
const SPAWN_MAX_MS    = 14000;
const SHOP_DURATION_MS = 120_000;   // 2 real min = one trade day (9am–6pm)

// ── Products ───────────────────────────────────────────────
const PRODUCTS = {
  pack_set1: {
    id: 'pack_set1',
    name: 'Set 1 Booster',
    fullName: 'Elementals Set 1 Booster Pack',
    icon: '🃏',
    sellPrice: 5,
    buyPrice: 2.50,
    cardsPerPack: 5,
    boxSize: 36,
    boxCost: 72,
    set: 'set1',
  }
};

// ── Cards ──────────────────────────────────────────────────
const CARDS = {
  'set1-001': { name: 'Ember Fox',        rarity:'common',   type:'fire',     power: 40 },
  'set1-002': { name: 'Tide Crab',        rarity:'common',   type:'water',    power: 35 },
  'set1-003': { name: 'Stone Turtle',     rarity:'common',   type:'earth',    power: 50 },
  'set1-004': { name: 'Leaf Sprite',      rarity:'common',   type:'nature',   power: 30 },
  'set1-005': { name: 'Thunder Pup',      rarity:'common',   type:'electric', power: 45 },
  'set1-006': { name: 'Wind Drake',       rarity:'common',   type:'air',      power: 38 },
  'set1-007': { name: 'Mud Toad',         rarity:'common',   type:'earth',    power: 42 },
  'set1-008': { name: 'Cave Bat',         rarity:'common',   type:'dark',     power: 33 },
  'set1-009': { name: 'Ice Cub',          rarity:'common',   type:'ice',      power: 37 },
  'set1-010': { name: 'Spark Mouse',      rarity:'common',   type:'electric', power: 32 },
  'set1-011': { name: 'Briar Wolf',       rarity:'common',   type:'nature',   power: 48 },
  'set1-012': { name: 'Coral Fish',       rarity:'common',   type:'water',    power: 36 },
  'set1-013': { name: 'Flame Hawk',       rarity:'uncommon', type:'fire',     power: 65 },
  'set1-014': { name: 'Tide Serpent',     rarity:'uncommon', type:'water',    power: 70 },
  'set1-015': { name: 'Iron Golem',       rarity:'uncommon', type:'earth',    power: 80 },
  'set1-016': { name: 'Thorn Knight',     rarity:'uncommon', type:'nature',   power: 72 },
  'set1-017': { name: 'Storm Jay',        rarity:'uncommon', type:'air',      power: 68 },
  'set1-018': { name: 'Glacier Bear',     rarity:'uncommon', type:'ice',      power: 75 },
  'set1-019': { name: 'Magma Titan',      rarity:'rare',     type:'fire',     power: 95 },
  'set1-020': { name: 'Abyssal Eel',      rarity:'rare',     type:'water',    power: 90 },
  'set1-021': { name: 'Tempest Griffin',  rarity:'rare',     type:'air',      power: 98 },
  'set1-022': { name: 'Verdant Dragon',   rarity:'rare',     type:'nature',   power:100 },
  'set1-023': { name: 'Solaris Phoenix',  rarity:'holo',     type:'fire',     power:130 },
  'set1-024': { name: 'Void Leviathan',   rarity:'holo',     type:'dark',     power:140 },
};

const CARD_POOL = {
  common:   Object.keys(CARDS).filter(k => CARDS[k].rarity==='common'),
  uncommon: Object.keys(CARDS).filter(k => CARDS[k].rarity==='uncommon'),
  rare:     Object.keys(CARDS).filter(k => CARDS[k].rarity==='rare'),
  holo:     Object.keys(CARDS).filter(k => CARDS[k].rarity==='holo'),
};

const PULL_TABLE = [
  [1.00, 0.00, 0.00, 0.00],
  [1.00, 0.00, 0.00, 0.00],
  [1.00, 0.00, 0.00, 0.00],
  [0.85, 0.12, 0.03, 0.00],
  [0.00, 0.60, 0.30, 0.10],
];

// ── Visual meta ────────────────────────────────────────────
const TYPE_COLORS = {
  fire:'#ff6b35', water:'#3ab4d4', earth:'#9b7c35',
  nature:'#56c44e', electric:'#f5d000', air:'#8ecfff',
  ice:'#7cd8bd', dark:'#9b6dd0',
};
const TYPE_BG = {
  fire:'#3d1500', water:'#00232f', earth:'#221900',
  nature:'#0d2900', electric:'#2a2000', air:'#00192f',
  ice:'#00201a', dark:'#15003a',
};
const TYPE_EMOJI = {
  fire:'🔥', water:'💧', earth:'🪨', nature:'🌿',
  electric:'⚡', air:'💨', ice:'❄️', dark:'🌑',
};
const RARITY_META = {
  common:   { color:'#888',    glow:null,       label:'Common',   stars:'●',    order:0 },
  uncommon: { color:'#4a9eff', glow:'#4a9eff',  label:'Uncommon', stars:'● ●',  order:1 },
  rare:     { color:'#ff9800', glow:'#ff9800',  label:'Rare',     stars:'★★★', order:2 },
  holo:     { color:'#ff4da6', glow:'#ff4da6',  label:'HOLO ✨',  stars:'✦✦✦✦',order:3 },
};

const CUST_PALETTE = [
  '#e74c3c','#3498db','#2ecc71','#f39c12','#9b59b6',
  '#1abc9c','#e67e22','#e91e63','#00bcd4','#8bc34a',
];
const CUST_NAMES = [
  'Alex','Sam','Jordan','Casey','Morgan','Riley',
  'Quinn','Taylor','Skyler','Drew','Reese','Avery',
];
