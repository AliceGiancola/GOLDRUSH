// Gold Rush: game rules, state and drawing.
// Every number here comes from RULES.md. Change it in both places.

const CONFIG = {
  boardSize: 8,
  actionPoints: 3,
  startCash: 150,
  winCash: 1000,
  maxRounds: 30,
  wagePerMiner: 10,
  maxMiners: 2,
  carry: { base: 2, withCart: 6 },
  veinUses: 3,

  // Hidden tile counts for the whole board (mirrored, so each half gets half).
  tileCounts: { dirt: 28, stone: 14, copper: 8, silver: 4, gold: 4, cavein: 4 },

  ore: {
    copper: { label: 'Copper', price: 10, spreadEvery: 1 },
    silver: { label: 'Silver', price: 25, spreadEvery: 1 },
    gold:   { label: 'Gold',   price: 60, spreadEvery: 2 },
  },

  upgrades: {
    pick:     { label: 'Steel Pick',   price: 60,  text: 'Mine 2 ore per action instead of 1.' },
    cart:     { label: 'Mine Cart',    price: 80,  text: 'Each miner carries 6 ore instead of 2.' },
    miner:    { label: 'Second Miner', price: 120, text: 'Another miner in your camp. Adds $10 wages.' },
    dynamite: { label: 'Dynamite',     price: 40,  text: 'Blast open a 3×3 area, or send a rival miner home.' },
  },

  players: [
    { name: 'Player 1', camp: 'Blue Camp', color: 'var(--p1)', start: { r: 0, c: 0 } },
    { name: 'Player 2', camp: 'Rose Camp', color: 'var(--p2)', start: { r: 7, c: 7 } },
  ],
};

// Phase 0: show the ore prices and the shop so the page isn't empty.
function renderPrices() {
  const el = document.getElementById('prices');
  el.innerHTML = Object.values(CONFIG.ore)
    .map(o => `<span class="price-chip"><b style="color: var(--${o.label.toLowerCase()})">${o.label}</b> $${o.price}</span>`)
    .join('');
}

function renderShop() {
  const el = document.getElementById('shop');
  el.innerHTML = Object.values(CONFIG.upgrades)
    .map(u => `<div class="shop-item"><b>${u.label}</b><span class="muted">${u.text}</span><span class="price">$${u.price}</span></div>`)
    .join('');
}

renderPrices();
renderShop();
