// Gold Rush: game rules, state and drawing.
// Every number here comes from RULES.md. Change it in both places.

const CONFIG = {
  boardSize: 11,
  actions: 3,             // actions per miner per turn
  extraActions: 4,        // ... with the Extra Action shop
  startCash: 300,
  wagePerMiner: 5,        // per miner per round, so $10 with two
  carry: { base: 4, withCart: 10 },
  veinUses: 12,

  // Shops: buying one gives its owner that shop's upgrade. Own enough to win.
  shopMinDistance: 4,     // shops stand at least this many steps from either camp
  buyoutFactor: 1.5,      // buying a shop from your rival costs this × its price, paid to them
  deedsToWin: 4,

  autoEndDelay: 2000,     // ms after a player's last action before the turn ends on its own
  blastRange: 2,
  goldMinDistance: 5,     // gold is never closer than this many steps to a camp

  // Only the board's original veins spread, each at most once per game, with this
  // chance per round once face-up. New veins never spread, so no metal takes over.
  spreadChance: 1 / 3,

  // Chance each round of a telegraph announcing an event for the next round.
  // The event then lasts eventRounds rounds.
  eventChance: 1 / 7,
  eventRounds: 2,

  // Hidden tile counts for the whole board (mirrored, so each half gets half).
  tileCounts: { dirt: 52, stone: 24, copper: 16, silver: 8, gold: 6, cavein: 6 },

  // The shared market: every ore sold lowers that metal's price by `step` for both
  // players, down to priceFloor × the starting price. Prices recover recoverySteps
  // steps at the end of each round.
  ore: {
    // color: the ore drawn on dark tiles. ink: the ore's name printed on paper.
    copper: { label: 'Copper', price: 30, step: 3, color: '#E08A4F', ink: '#9A4318' },
    silver: { label: 'Silver', price: 60, step: 4, color: '#D3DAE0', ink: '#4F5B66' },
    gold:   { label: 'Gold',   price: 105, step: 7, color: '#F2C14E', ink: '#8A5F0C' },
  },
  priceFloor: 0.4,
  recoverySteps: 2,

  // The Assay Office stands in the centre of the board. The six shops are dotted
  // along the diagonal between the other two corners, where every tile is the
  // same distance from both camps; which shop goes where changes every game.
  buildings: {
    assay:    { label: 'Assay Office', text: 'Sell ore here. Every ore sold lowers its price for both players.' },
    // price: what the shop costs at first. Two tiers: the strongest shops $350, the rest $200. hue: the shop's own colour.
    pick:     { label: 'Pick',         price: 350, hue: '#56636E', roof: 'false', short: 'Mine 2 ore per action', text: 'Your miners mine 2 ore per action instead of 1.' },
    cart:     { label: 'Mine Cart',    price: 200, hue: '#4E7A3A', roof: 'gable', short: 'Carry 10 ore',          text: 'Your miners carry 10 ore instead of 4.' },
    dynamite: { label: 'Dynamite',     price: 200, hue: '#C8641E', roof: 'dome',  short: 'Blast once a turn',     text: 'Once a turn you may blast a 3×3 area up to 2 steps from a miner: it clears rock and sends rival miners in it home, empty-handed.' },
    stakes:   { label: 'Stakes',       price: 350, hue: '#B8901C', roof: 'flat',  short: 'Claim veins, free',     text: 'Stake any vein your miner stands on, free and as often as you like. Only you can mine a staked vein; a rival must spend an action pulling the stake up.' },
    miner:    { label: 'Extra Miner',  price: 350, hue: '#6D4C8A', roof: 'gable', short: 'Hire a crew',           text: 'A second miner, the Crew, joins you at camp and starts next turn. He draws wages like the first.' },
    action:   { label: 'Extra Action', price: 350, hue: '#2F7F7A', roof: 'tower', short: '4 actions per miner',   text: 'Each of your miners gets 4 actions a turn instead of 3.' },  },

  // When an event is telegraphed, it starts next round and lasts eventRounds rounds.
  // The deck is shuffled, and reshuffled once every card has been drawn.
  events: {
    fever:     { title: 'Gold Fever',     tint: '#C9962B', mult: { gold: 1.5 },
                 text: 'Prospectors flood into town. Gold sells for 50% more.' },
    glut:      { title: 'Copper Glut',    tint: '#B0582A', mult: { copper: 0.5 },
                 text: 'The smelters are full up. Copper sells for half price.' },
    silver:    { title: 'Silver Rush',    tint: '#7D8A96', mult: { silver: 1.5 },
                 text: 'The San Francisco mint is buying. Silver sells for 50% more.' },
    strike:    { title: 'Miners’ Strike', tint: '#A8321E', wageFactor: 2,
                 text: 'The crews want a raise. Wages are doubled.' },
    tax:       { title: 'Tax Collector',  tint: '#6B5036', taxRate: 0.1,
                 text: 'The territorial tax man rides in. Each camp pays 10% of its cash when he arrives.' },
    assayer:   { title: 'Assayer’s Tip',  tint: '#2F5F8A', reveal: 3,
                 text: 'A friendly assayer marks the ground. Three face-down tiles are flipped.' },
    rockslide: { title: 'Rockslide',      tint: '#6F665A', slides: 2,
                 text: 'Loose rock comes down. Two dug-out tiles fill with stone.' },
  },

  players: [
    { name: 'Player 1', camp: 'Red Camp',  art: 'red',  color: '#A8321E', tent: '#E9B9A6', chip: '#F0CDBF', start: { r: 0, c: 0 }, miners: ['Miner', 'Crew'] },
    { name: 'Player 2', camp: 'Blue Camp', art: 'blue', color: '#2F5F8A', tent: '#B9CDE0', chip: '#CFDCE8', start: { r: 10, c: 10 }, miners: ['Miner', 'Crew'] },
  ],
};

// The six shops that can be bought, in display order.
const SHOPS = ['pick', 'cart', 'dynamite', 'stakes', 'miner', 'action'];
const METALS = ['gold', 'silver', 'copper'];   // most valuable first
const isOre = type => type in CONFIG.ore;
const emptyLoad = () => ({ copper: 0, silver: 0, gold: 0 });

// ---------------------------------------------------------------- state

const state = {
  board: [],      // board[r][c] = { type, revealed, uses, owner?, building?, staked?, original? }
  players: [],    // { cash, miners: [{ r, c, ore, ap, safe }] }
  current: 0,     // whose turn: 0 or 1
  round: 1,
  selected: 0,    // index of the current player's selected miner
  log: [],
  over: null,     // when the game ends: { winner: 0 | 1 | null, reason }
  spreads: [],    // veins that grow at the end of this round: { r, c, type, from: { r, c } }
  mode: null,     // 'blast' while choosing where to use Dynamite
  blasted: false, // Dynamite used this turn
  event: null,    // the event in play (a key of CONFIG.events), or null
  eventLeft: 0,   // rounds the event still runs, counting this one
  nextEvent: null,// an event telegraphed for next round
  deck: [],       // event cards still to draw
  market: {},     // current price of each metal
  deeds: {},      // deeds[shop] = { owner: 0 | 1 | null, price }
  places: {},     // places[building] = { r, c }
  fx: null,       // animations and sounds for the next redraw (see freshFx)
};

// Effects collected by the rules and played once by render().
function freshFx() {
  return { tiles: {}, floats: [], sounds: [], shake: false, card: false, cash: null };
}
state.fx = freshFx();
const fx = {
  tile: (r, c, kind) => { state.fx.tiles[r + ',' + c] = kind; },
  float: (r, c, text, kind) => { state.fx.floats.push({ r, c, text, kind }); },
  sound: name => { state.fx.sounds.push(name); },
};

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function neighbours(r, c) {
  const N = CONFIG.boardSize;
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
    .filter(([y, x]) => y >= 0 && y < N && x >= 0 && x < N)
    .map(([y, x]) => ({ r: y, c: x }));
}

// Where each building stands on the board.
const buildingAt = key => state.places[key];

// Choose this game's building spots. The Assay Office stands in the centre. The shops
// come in three pairs of the same price; each pair stands on two spots mirrored through
// the centre, so if one shop is nearer Red Camp, its partner is just as near Blue Camp.
// Shops are kept away from the camps and from each other.
const SHOP_PAIRS = [['action', 'miner'], ['pick', 'stakes'], ['cart', 'dynamite']];
function placeBuildings() {
  const N = CONFIG.boardSize;
  const mid = Math.floor(N / 2);
  const mirror = ({ r, c }) => ({ r: N - 1 - r, c: N - 1 - c });
  const fromCamp = ({ r, c }) => Math.min(r + c, 2 * (N - 1) - r - c);
  const near = (a, b) => Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1;
  for (;;) {
    const taken = [{ r: mid, c: mid }];
    const places = { assay: { r: mid, c: mid } };
    let ok = true;
    for (const pair of shuffle(SHOP_PAIRS.map(p => [...p]))) {
      let spot = null;
      for (let tries = 0; tries < 200 && !spot; tries++) {
        const p = { r: Math.floor(Math.random() * N), c: Math.floor(Math.random() * N) };
        const q = mirror(p);
        if (p.r === q.r && p.c === q.c) continue;
        if (fromCamp(p) < CONFIG.shopMinDistance || near(p, q)) continue;
        if (taken.some(t => near(t, p) || near(t, q))) continue;
        spot = p;
      }
      if (!spot) { ok = false; break; }
      const [a, b] = shuffle(pair);
      places[a] = spot;
      places[b] = mirror(spot);
      taken.push(spot, mirror(spot));
    }
    if (ok) return places;
  }
}// Random board, mirrored through the centre so both camps face the same mountain.
function generateBoard() {
  const N = CONFIG.boardSize;
  const board = Array.from({ length: N }, () => Array(N).fill(null));
  // original: one of the board's starting veins, which may spread once.
  const make = type => ({ type, revealed: false, uses: 0, original: isOre(type) });
  const setPair = (r, c, type) => {
    board[r][c] = make(type);
    board[N - 1 - r][N - 1 - c] = make(type);
  };

  CONFIG.players.forEach((p, i) => {
    board[p.start.r][p.start.c] = { type: 'camp', owner: i, revealed: true, uses: 0 };
  });
  for (const [key, { r, c }] of Object.entries(state.places)) {
    board[r][c] = { type: 'town', building: key, revealed: true, uses: 0 };
  }

  // Half of every tile count goes in the bag; each draw fills a mirrored pair.
  const bag = [];
  for (const [type, count] of Object.entries(CONFIG.tileCounts)) {
    for (let i = 0; i < count / 2; i++) bag.push(type);
  }
  const take = type => bag.splice(bag.indexOf(type), 1);

  // Tiles next to the camps are always dirt.
  const start = CONFIG.players[0].start;
  for (const n of neighbours(start.r, start.c)) { setPair(n.r, n.c, 'dirt'); take('dirt'); }

  // The free half of the board: one tile of each mirrored pair.
  const slots = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (!board[r][c] && r * N + c < (N - 1 - r) * N + (N - 1 - c)) slots.push({ r, c });
    }
  }
  shuffle(slots);

  // Gold goes first, and only far enough from both camps.
  const far = ({ r, c }) => r + c >= CONFIG.goldMinDistance && (2 * (N - 1) - r - c) >= CONFIG.goldMinDistance;
  while (bag.includes('gold')) {
    const i = slots.findIndex(far);
    setPair(slots[i].r, slots[i].c, 'gold');
    slots.splice(i, 1);
    take('gold');
  }
  shuffle(bag);
  for (const s of slots) setPair(s.r, s.c, bag.pop());
  return board;
}

const newMiner = (start, ap) => ({ r: start.r, c: start.c, ore: emptyLoad(), ap });

function newGame() {
  state.places = placeBuildings();
  state.board = generateBoard();
  state.players = CONFIG.players.map(p => ({ cash: CONFIG.startCash, miners: [newMiner(p.start, CONFIG.actions)] }));
  state.current = 0;
  state.round = 1;
  state.selected = 0;
  state.log = [];
  state.over = null;
  state.mode = null;
  state.popup = null;
  state.turnNo = (state.turnNo || 0) + 1;   // stops any pending automatic turn end
  state.blasted = false;
  state.event = null;
  state.eventLeft = 0;
  state.nextEvent = null;
  state.deck = [];
  state.market = Object.fromEntries(Object.entries(CONFIG.ore).map(([k, o]) => [k, o.price]));
  state.deeds = Object.fromEntries(SHOPS.map(k => [k, { owner: null, price: CONFIG.buildings[k].price }]));
  state.fx = freshFx();
  if (bot.timer) { clearTimeout(bot.timer); bot.timer = null; }
  chooseSpreads();
  addLog('Round 1. Player 1 goes first.');
  render();
}

function addLog(text) {
  state.log.unshift(text);
  state.log.length = Math.min(state.log.length, 8);
}

// ---------------------------------------------------------------- rules helpers

const me = () => state.players[state.current];
const selectedMiner = () => me().miners[state.selected] || me().miners[0];
// Settings that last between games and visits.
const settings = {
  vsComputer: (() => { try { return localStorage.getItem('goldrush-vs') === 'computer'; } catch (e) { return false; } })(),
};

const minerName = (i, k) => CONFIG.players[i].miners[k] || `Miner ${k + 1}`;
const playerName = i => (i === 1 && settings.vsComputer) ? 'Computer' : CONFIG.players[i].name;
const isBotTurn = () => settings.vsComputer && state.current === 1 && !state.over;

const owns = (i, shop) => state.deeds[shop] && state.deeds[shop].owner === i;
const deedsOwned = i => SHOPS.filter(k => owns(i, k)).length;
const currentEvent = () => CONFIG.events[state.event] || {};

const capacity = i => owns(i, 'cart') ? CONFIG.carry.withCart : CONFIG.carry.base;
const perMine = i => owns(i, 'pick') ? 2 : 1;
const actionsFor = i => owns(i, 'action') ? CONFIG.extraActions : CONFIG.actions;
const carried = miner => miner.ore.copper + miner.ore.silver + miner.ore.gold;
const wages = player => player.miners.length * CONFIG.wagePerMiner * (currentEvent().wageFactor || 1);
const tileAt = m => state.board[m.r][m.c];

// The price one ore of this metal sells for right now (market price × any event).
const floorPrice = type => Math.round(CONFIG.ore[type].price * CONFIG.priceFloor);
const salePrice = (type, market = state.market) =>
  Math.max(1, Math.round(market[type] * ((currentEvent().mult || {})[type] || 1)));

// What selling this load would pay, ore by ore, and the market afterwards.
function quoteSale(load) {
  const market = { ...state.market };
  let total = 0;
  for (const type of METALS) {
    for (let n = 0; n < load[type]; n++) {
      total += salePrice(type, market);
      market[type] = Math.max(floorPrice(type), market[type] - CONFIG.ore[type].step);
    }
  }
  return { total, market };
}
const cargoValue = miner => quoteSale(miner.ore).total;

// A vein staked by whoever owns the Stakes shop: nobody else may mine it.
const rivalStake = tile => !!tile.staked && state.deeds.stakes.owner !== null && state.deeds.stakes.owner !== state.current;

// One miner to a tile, except at the Assay Office and in the camps.
const sharedGround = tile => tile.type === 'camp' || tile.building === 'assay';
const minerAt = (r, c) => state.players.some(p => p.miners.some(m => m.r === r && m.c === c));
const blocked = (r, c) => !sharedGround(state.board[r][c]) && minerAt(r, c);

// What buying this shop costs the current player right now (null if they can't).
const buyoutPrice = price => Math.ceil(price * CONFIG.buyoutFactor / 5) * 5;
function deedCost(shop) {
  const d = state.deeds[shop];
  if (!d || d.owner === state.current) return null;
  return d.owner === null ? d.price : buyoutPrice(d.price);
}

// ---------------------------------------------------------------- what the selected miner can do

const canAct = () => !state.over && selectedMiner().ap > 0;

// How much ore a Mine action would take right now (0 = can't mine).
function mineAmount() {
  if (!canAct()) return 0;
  const m = selectedMiner();
  const tile = tileAt(m);
  if (!isOre(tile.type)) return 0;
  const amount = Math.max(0, Math.min(perMine(state.current), capacity(state.current) - carried(m)));
  if (rivalStake(tile)) return 0;   // pull the stake up first
  return amount;
}

function canSell() {
  if (!canAct()) return false;
  const m = selectedMiner();
  return tileAt(m).building === 'assay' && carried(m) > 0;
}

// The shop the selected miner stands in, if he can buy it now.
function deedHere() {
  if (!canAct()) return null;
  const shop = tileAt(selectedMiner()).building;
  const cost = deedCost(shop);
  if (cost === null || cost > me().cash) return null;
  return { shop, cost };
}

// The Stakes owner may stake any unstaked vein, free and as often as they like (the miner needs an action left, but keeps it).
function canStake() {
  if (!canAct() || !owns(state.current, 'stakes')) return false;
  const tile = tileAt(selectedMiner());
  return isOre(tile.type) && !tile.staked;
}

// Pulling up a rival's stake takes one action.
const canPull = () => canAct() && rivalStake(tileAt(selectedMiner()));

// What the selected miner can do to each neighbouring tile: 'move' or 'dig'.
function targets() {
  const result = {};
  if (!canAct() || state.mode) return result;
  const m = selectedMiner();
  for (const n of neighbours(m.r, m.c)) {
    const tile = state.board[n.r][n.c];
    const key = n.r + ',' + n.c;
    if (!tile.revealed || tile.type === 'stone') result[key] = 'dig';
    else if (tile.type === 'camp' && tile.owner !== state.current) continue;
    else if (blocked(n.r, n.c)) continue;   // someone is already standing there
    else result[key] = 'move';
  }
  return result;
}

// ---------------------------------------------------------------- actions

function move(r, c) {
  const m = selectedMiner();
  m.r = r;
  m.c = c;
  m.ap--;
  fx.sound('step');
}

function dig(r, c) {
  const tile = state.board[r][c];
  const m = selectedMiner();
  const who = playerName(state.current);
  m.ap--;
  fx.tile(r, c, 'flip');

  if (tile.revealed && tile.type === 'stone') {
    tile.type = 'dirt';
    fx.sound('clank');
    addLog(`${who} broke through the stone.`);
    return;
  }

  tile.revealed = true;
  if (tile.type === 'cavein') {
    tile.type = 'dirt';
    m.ap = 0;
    fx.tile(r, c, 'cave');
    fx.sound('cave');
    state.fx.shake = true;
    fx.float(r, c, 'Cave-in!', 'boom');
    addLog(`Cave-in! ${who}'s miner is done for this turn.`);
  } else if (tile.type === 'stone') {
    fx.sound('clank');
    addLog(`${who} hit stone. Dig again to clear it.`);
  } else if (isOre(tile.type)) {
    fx.sound('strike');
    fx.float(r, c, `${CONFIG.ore[tile.type].label}!`, tile.type);
    addLog(`${who} struck ${tile.type}!`);
  } else {
    fx.sound('dig');
  }
}

function mine() {
  const amount = mineAmount();
  if (!amount) return;
  const m = selectedMiner();
  const tile = tileAt(m);
  const metal = tile.type;
  m.ore[metal] += amount;
  tile.uses++;
  m.ap--;
  fx.sound('mine');
  fx.float(m.r, m.c, `+${amount} ${metal}`, metal);
  if (tile.uses >= CONFIG.veinUses) {
    tile.type = 'dirt';
    tile.uses = 0;
    tile.staked = false;
    addLog(`The ${metal} vein has run dry.`);
  }
}

function sell() {
  if (!canSell()) return;
  const m = selectedMiner();
  const { total, market } = quoteSale(m.ore);
  const count = carried(m);
  me().cash += total;
  state.market = market;
  m.ore = emptyLoad();
  m.ap--;
  fx.sound('sell');
  fx.float(m.r, m.c, `+$${total}`, 'cash');
  state.fx.cash = state.current;
  addLog(`${playerName(state.current)} sold ${count} ore for $${total}.`);
}

function buyDeed() {
  const deal = deedHere();
  if (!deal) return;
  const d = state.deeds[deal.shop];
  const from = d.owner;
  me().cash -= deal.cost;
  if (from !== null) {
    state.players[from].cash += deal.cost;
    d.price = deal.cost;   // each buyout makes the next one dearer
  }
  d.owner = state.current;
  selectedMiner().ap--;
  if (deal.shop === 'miner') {
    // The old owner's second miner leaves at once, with whatever he carries.
    if (from !== null) state.players[from].miners = state.players[from].miners.filter(x => !x.extra);
    // The new owner's second miner turns up at camp and starts next turn.
    me().miners.push({ ...newMiner(CONFIG.players[state.current].start, 0), extra: true });
  }
  // Tell everyone what the new owner can now do.
  state.popup = { shop: deal.shop, buyer: state.current, from, id: (state.popupCount = (state.popupCount || 0) + 1) };
  const m = selectedMiner();
  fx.sound('deed');
  fx.tile(m.r, m.c, 'grow');
  fx.float(m.r, m.c, 'SOLD!', 'cash');
  state.fx.cash = state.current;
  addLog(from === null
    ? `${playerName(state.current)} bought the ${CONFIG.buildings[deal.shop].label} for $${deal.cost}.`
    : `${playerName(state.current)} bought out the ${CONFIG.buildings[deal.shop].label} from ${playerName(from)} for $${deal.cost}.`);
}

function stake() {
  if (!canStake()) return;
  const m = selectedMiner();
  tileAt(m).staked = true;
  fx.sound('clank');
  fx.float(m.r, m.c, 'Staked!', 'cash');
  addLog(`${playerName(state.current)} staked a ${tileAt(m).type} claim.`);
}

function pullStake() {
  if (!canPull()) return;
  const m = selectedMiner();
  tileAt(m).staked = false;
  m.ap--;
  fx.sound('clank');
  fx.float(m.r, m.c, 'Stake pulled!', 'boom');
  addLog(`${playerName(state.current)} pulled up ${playerName(1 - state.current)}'s stake.`);
}

function selectMiner(key) {
  const i = Number(key);
  if (me().miners[i]) { state.selected = i; state.mode = null; }
}

// ---------------------------------------------------------------- veins

// At the start of each round, each face-up original vein that hasn't spread yet has a
// chance to pick a neighbour to grow into at the end of the round.
function chooseSpreads() {
  const N = CONFIG.boardSize;
  const taken = new Set();
  state.spreads = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const tile = state.board[r][c];
      if (!tile.revealed || !isOre(tile.type) || !tile.original || tile.hasSpread) continue;
      if (Math.random() >= CONFIG.spreadChance) continue;
      const options = neighbours(r, c).filter(n => {
        const t = state.board[n.r][n.c];
        return !taken.has(n.r + ',' + n.c) && t.type !== 'camp' && t.type !== 'town' && !isOre(t.type) &&
          (!t.revealed || t.type === 'dirt');
      });
      if (!options.length) continue;
      const pick = options[Math.floor(Math.random() * options.length)];
      taken.add(pick.r + ',' + pick.c);
      state.spreads.push({ r: pick.r, c: pick.c, type: tile.type, from: { r, c } });
    }
  }
}

// At the end of the round the chosen tiles become fresh veins.
function applySpreads() {
  for (const s of state.spreads) {
    const source = state.board[s.from.r][s.from.c];
    const target = state.board[s.r][s.c];
    if (source.type !== s.type) continue;               // the source ran dry this round
    if (target.type === 'camp' || target.type === 'town' || isOre(target.type)) continue;
    target.type = s.type;
    target.uses = 0;
    target.original = false;   // new veins never spread
    source.hasSpread = true;   // and each original spreads only once
    fx.tile(s.r, s.c, 'grow');
    addLog(`${CONFIG.ore[s.type].label} spread${target.revealed ? '' : ' (still face-down)'}.`);
  }
  state.spreads = [];
}

// ---------------------------------------------------------------- dynamite

// Tiles that can be the centre of a blast: up to blastRange steps from the selected miner.
function blastCentres() {
  const result = {};
  if (!canAct() || !owns(state.current, 'dynamite') || state.blasted) return result;
  const N = CONFIG.boardSize;
  const m = selectedMiner();
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (Math.abs(r - m.r) + Math.abs(c - m.c) <= CONFIG.blastRange) result[r + ',' + c] = true;
    }
  }
  return result;
}

function blastArea(r, c) {
  const N = CONFIG.boardSize;
  const cells = [];
  for (let y = r - 1; y <= r + 1; y++) {
    for (let x = c - 1; x <= c + 1; x++) {
      if (y >= 0 && y < N && x >= 0 && x < N) cells.push({ r: y, c: x });
    }
  }
  return cells;
}

// Camps and the Assay Office are safe: no blasting there. Shops are not.
const safeGround = tile => tile.type === 'camp' || tile.building === 'assay';

function blast(r, c) {
  if (!blastCentres()[r + ',' + c]) return;
  const rival = 1 - state.current;
  const area = blastArea(r, c).filter(a => !safeGround(state.board[a.r][a.c]));
  let sentHome = 0;
  for (const { r: y, c: x } of area) {
    const tile = state.board[y][x];
    fx.tile(y, x, 'blast');
    if (tile.type === 'town') continue;   // buildings stand firm (the miners in them don't)
    tile.revealed = true;
    tile.staked = false;
    if (tile.type === 'stone' || tile.type === 'cavein') tile.type = 'dirt';
  }
  const camp = CONFIG.players[rival].start;
  for (const m of state.players[rival].miners) {
    if (area.some(a => a.r === m.r && a.c === m.c)) {
      m.r = camp.r;
      m.c = camp.c;
      m.ore = emptyLoad();
      sentHome++;
    }
  }
  selectedMiner().ap--;
  state.blasted = true;
  state.mode = null;
  state.fx.shake = true;
  fx.sound('blast');
  fx.float(r, c, 'BOOM!', 'boom');
  addLog(`BOOM! ${playerName(state.current)} set off dynamite.` +
    (sentHome ? ` ${playerName(rival)}'s miner was sent home and lost his load.` : ''));
}

function toggleBlast() {
  if (state.mode === 'blast') state.mode = null;
  else if (Object.keys(blastCentres()).length) state.mode = 'blast';
}

// ---------------------------------------------------------------- events

// Draw the top card, reshuffling the whole deck once it runs out.
function drawEvent() {
  if (!state.deck.length) state.deck = shuffle(Object.keys(CONFIG.events));
  return state.deck.pop();
}

// Whether a telegraph arrives this round.
function eventThisRound() {
  return Math.random() < CONFIG.eventChance;
}

// Start of a round: a telegraphed event begins; otherwise a new one may be announced.
function startRoundEvents() {
  if (state.nextEvent) {
    startEvent(state.nextEvent);
    state.nextEvent = null;
  } else if (!state.event && eventThisRound()) {
    state.nextEvent = drawEvent();
    state.fx.card = true;
    fx.sound('event');
    addLog(`Telegraph: ${CONFIG.events[state.nextEvent].title} next round.`);
  }
}

function startEvent(key) {
  state.event = key;
  state.eventLeft = CONFIG.eventRounds;
  const ev = currentEvent();
  state.fx.card = true;
  fx.sound('event');
  addLog(`Event: ${ev.title}.`);

  if (ev.taxRate) {
    // A share of cash, rounded down: it barely touches a struggling camp and hits the leader hardest.
    const taken = state.players.map(p => Math.floor(p.cash * ev.taxRate));
    state.players.forEach((p, i) => { p.cash -= taken[i]; });
    addLog(`The tax collector took $${taken[0]} from ${playerName(0)} and $${taken[1]} from ${playerName(1)}.`);
  }

  if (ev.reveal) {
    const hidden = [];
    state.board.forEach((row, r) => row.forEach((t, c) => { if (!t.revealed) hidden.push({ r, c }); }));
    shuffle(hidden).slice(0, ev.reveal).forEach(({ r, c }) => {
      const t = state.board[r][c];
      t.revealed = true;
      if (t.type === 'cavein') t.type = 'dirt';   // a marked cave-in is safely shored up
      fx.tile(r, c, 'flip');
    });
  }

  if (ev.slides) {
    const open = [];
    state.board.forEach((row, r) => row.forEach((t, c) => {
      const occupied = state.players.some(p => p.miners.some(m => m.r === r && m.c === c));
      if (t.revealed && t.type === 'dirt' && !occupied) open.push({ r, c });
    }));
    shuffle(open).slice(0, ev.slides).forEach(({ r, c }) => {
      state.board[r][c].type = 'stone';
      fx.tile(r, c, 'cave');
    });
  }
}

// ---------------------------------------------------------------- end of turn, round and game

function gameOver(winner, reason) {
  state.over = { winner, reason };
  state.mode = null;
  fx.sound('win');
  addLog(winner === null ? `Game over: a draw. ${reason}` : `Game over: ${playerName(winner)} wins! ${reason}`);
}

// Runs after Player 2's turn: veins grow, prices recover, wages are paid.
function endRound() {
  applySpreads();
  for (const [type, o] of Object.entries(CONFIG.ore)) {
    state.market[type] = Math.min(o.price, state.market[type] + o.step * CONFIG.recoverySteps);
  }

  const before = state.players.map(p => p.cash);
  const broke = [];
  state.players.forEach((p, i) => {
    const due = wages(p);
    if (p.cash < due) broke.push(i);
    p.cash = Math.max(0, p.cash - due);
  });

  if (state.event && --state.eventLeft <= 0) state.event = null;

  if (broke.length === 1) {
    const loser = broke[0];
    gameOver(1 - loser, `${playerName(loser)} couldn't pay wages and went bankrupt.`);
  } else if (broke.length === 2) {
    if (before[0] === before[1]) gameOver(null, 'Both players went bankrupt with the same cash.');
    else {
      const winner = before[0] > before[1] ? 0 : 1;
      gameOver(winner, `Both went bankrupt, but ${playerName(winner)} had more cash before wages.`);
    }
  }
}

// The players call the game: more shops wins, then more cash.
function callGame() {
  if (state.over) return;
  const [d0, d1] = [deedsOwned(0), deedsOwned(1)];
  const [a, b] = state.players.map(p => p.cash);
  if (d0 !== d1) {
    const winner = d0 > d1 ? 0 : 1;
    gameOver(winner, `The game was called in round ${state.round}, and ${playerName(winner)} owned more shops.`);
  } else if (a !== b) {
    const winner = a > b ? 0 : 1;
    gameOver(winner, `The game was called in round ${state.round}. Both owned ${d0} shops, and ${playerName(winner)} had more cash.`);
  } else {
    gameOver(null, `The game was called in round ${state.round} with both players level.`);
  }
}

// "New game" and "End game" ask for a second click while a game is running,
// so one stray click can't throw a game away.
const confirmFor = { key: null, timer: null };
function confirmed(key) {
  if (state.over || confirmFor.key === key) {
    confirmFor.key = null;
    return true;
  }
  confirmFor.key = key;
  clearTimeout(confirmFor.timer);
  confirmFor.timer = setTimeout(() => { confirmFor.key = null; render(); }, 4000);
  return false;
}
const askNewGame = () => { if (confirmed('new')) newGame(); };
const askEndGame = () => { if (confirmed('endgame')) callGame(); };

function endTurn() {
  if (state.over) return;
  if (state.current === 1) {
    endRound();
    if (state.over) return;
  }
  state.current = 1 - state.current;
  if (state.current === 0) {
    state.round++;
    chooseSpreads();
    addLog(`Round ${state.round} begins.`);
    startRoundEvents();
  } else {
    fx.sound('turn');
  }
  const i = state.current;
  me().miners.forEach(m => { m.ap = actionsFor(i); });
  state.selected = 0;
  state.mode = null;
  state.blasted = false;
  state.turnNo = (state.turnNo || 0) + 1;
  addLog(`${playerName(i)}'s turn.`);

  // Still holding enough of the town after the rival's whole turn? That's the game.
  if (deedsOwned(i) >= CONFIG.deedsToWin) {
    gameOver(i, `${playerName(i)} held ${deedsOwned(i)} of the ${SHOPS.length} shops for a whole round and wins.`);
  }
}

function onTileClick(r, c) {
  if (state.over || isBotTurn()) return;
  if (state.mode === 'blast') {
    if (blastCentres()[r + ',' + c]) blast(r, c);
    else state.mode = null;   // clicking elsewhere cancels
    render();
    return;
  }
  // Miners are chosen with the tabs in the side panel, never by clicking the board.
  const action = targets()[r + ',' + c];
  if (action === 'move') move(r, c);
  else if (action === 'dig') dig(r, c);
  else return;
  render();
}

// When the selected miner runs out of actions, hand over to one who still has some.
function nextMinerIfDone() {
  if (state.over || selectedMiner().ap > 0) return;
  const k = me().miners.findIndex(m => m.ap > 0);
  if (k >= 0) { state.selected = k; state.mode = null; }
}

// Once every miner has used his actions, the turn ends by itself after a short pause.
const autoEnd = { timer: null };
function scheduleAutoEnd() {
  if (autoEnd.timer || state.over || isBotTurn() || state.mode) return;
  if (!me().miners.every(m => m.ap <= 0)) return;
  const turn = state.turnNo;
  autoEnd.timer = setTimeout(() => {
    autoEnd.timer = null;
    if (state.turnNo === turn && !state.over && !isBotTurn() && me().miners.every(m => m.ap <= 0)) {
      endTurn();
      render();
    }
  }, CONFIG.autoEndDelay);
}

// ---------------------------------------------------------------- computer opponent

// The computer plays Player 2 one action at a time, with a pause between actions
// so a person can follow along. It plays by the same rules and sees the same board.
const BOT_DELAY = 550;   // milliseconds between the computer's actions
const bot = { timer: null };

// The first step of the cheapest route from `from` to a tile where isGoal(r, c) is true.
// Open ground costs 1; face-down tiles and stone cost 2 (dig, then move). Returns
// { r, c, dist } or null when there is no route.
function routeStep(from, isGoal, who) {
  const N = CONFIG.boardSize;
  const id = (r, c) => r * N + c;
  const dist = Array(N * N).fill(Infinity);
  const prev = Array(N * N).fill(-1);
  const done = Array(N * N).fill(false);
  const start = id(from.r, from.c);
  dist[start] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < N * N; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0) return null;
    done[u] = true;
    const r = Math.floor(u / N), c = u % N;
    if (u !== start && isGoal(r, c)) {
      let v = u;
      while (prev[v] !== start) v = prev[v];
      return { r: Math.floor(v / N), c: v % N, dist: dist[u] };
    }
    for (const n of neighbours(r, c)) {
      const t = state.board[n.r][n.c];
      if (t.type === 'camp' && t.owner !== who) continue;
      if (blocked(n.r, n.c)) continue;   // one miner to a tile
      const cost = (!t.revealed || t.type === 'stone') ? 2 : 1;
      const v = id(n.r, n.c);
      if (dist[u] + cost < dist[v]) { dist[v] = dist[u] + cost; prev[v] = u; }
    }
  }
}

// The shop worth heading for: the cheapest one the player doesn't own.
function wantedShop() {
  let best = null;
  for (const shop of SHOPS) {
    const at = buildingAt(shop);
    if (blocked(at.r, at.c)) continue;   // someone is standing in it
    const cost = deedCost(shop);
    if (cost !== null && (!best || cost < best.cost)) best = { shop, cost };
  }
  return best;
}

// One action for whichever player is to move. Returns true if it did something.
// Used by the computer opponent (and by the balance simulator for both sides).
function aiAction() {
  if (state.over) return false;
  const who = state.current;
  const p = me();
  const reserve = wages(p) * 3 + 20;
  const want = wantedShop();

  for (let i = 0; i < p.miners.length; i++) {
    state.selected = i;
    const m = p.miners[i];
    if (m.ap <= 0) continue;
    const here = tileAt(m);

    // Buy the shop he's standing in, if there's money to spare.
    const deal = deedHere();
    if (deal && p.cash - deal.cost >= reserve) { buyDeed(); return true; }
    if (canSell()) { sell(); return true; }

    // Dynamite a loaded rival miner in range.
    const centres = blastCentres();
    const loaded = state.players[1 - who].miners.find(o => carried(o) >= 3 && centres[o.r + ',' + o.c] && !safeGround(tileAt(o)));
    if (loaded) { blast(loaded.r, loaded.c); return true; }

    const shopTile = want && buildingAt(want.shop);
    const value = cargoValue(m);
    const full = carried(m) >= capacity(who);
    let goal;
    if (want && p.cash - want.cost >= reserve) {
      goal = (r, c) => r === shopTile.r && c === shopTile.c;          // go and buy it
    } else if (carried(m) && (full || p.cash < reserve || (want && p.cash + value - want.cost >= reserve))) {
      goal = (r, c) => state.board[r][c].building === 'assay';        // sell
    } else {
      if (mineAmount()) {
        if (canStake()) stake();   // free, and keeps the action
        mine();
        return true;
      }
      if (canPull()) { pullStake(); return true; }
      const vein = (r, c) => {
        const t = state.board[r][c];
        return t.revealed && isOre(t.type) && !blocked(r, c);
      };
      const toVein = routeStep(m, vein, who);
      if (carried(m) && (!toVein || toVein.dist > 6)) goal = (r, c) => state.board[r][c].building === 'assay';
      else goal = toVein ? vein : (r, c) => !state.board[r][c].revealed;   // explore
    }

    const step = routeStep(m, goal, who);
    const action = step && targets()[step.r + ',' + step.c];
    if (action === 'move') { move(step.r, step.c); return true; }
    if (action === 'dig') { dig(step.r, step.c); return true; }
    if (here.building === 'assay' && carried(m)) continue;
  }
  return false;
}

// Runs one computer action (or ends its turn), then redraws, which schedules the next.
function botStep() {
  bot.timer = null;
  if (!isBotTurn()) return;
  if (!aiAction() && isBotTurn()) endTurn();
  render();
}

function scheduleBot() {
  if (isBotTurn() && !bot.timer) bot.timer = setTimeout(botStep, BOT_DELAY);
}

function toggleOpponent() {
  settings.vsComputer = !settings.vsComputer;
  try { localStorage.setItem('goldrush-vs', settings.vsComputer ? 'computer' : 'human'); } catch (e) { /* private mode */ }
  addLog(settings.vsComputer ? 'The computer takes over Player 2.' : 'A person now plays Player 2.');
}

// ---------------------------------------------------------------- sound

// Every sound is synthesized with the Web Audio API, so there are no files to load.
const sound = {
  ctx: null,
  muted: (() => { try { return localStorage.getItem('goldrush-muted') === '1'; } catch (e) { return false; } })(),

  setMuted(value) {
    this.muted = value;
    try { localStorage.setItem('goldrush-muted', value ? '1' : '0'); } catch (e) { /* private mode */ }
  },

  context() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  // A pitched note that fades out; glide moves the pitch to `to` over the note.
  tone(freq, at, dur, { type = 'sine', vol = 0.2, to } = {}) {
    const ctx = this.ctx, t = ctx.currentTime + at;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  },

  // A burst of filtered noise: digging, rubble and explosions.
  noise(at, dur, { vol = 0.4, freq = 800, to } = {}) {
    const ctx = this.ctx, t = ctx.currentTime + at;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq, t);
    if (to) filter.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  },

  play(name) {
    if (this.muted || !this.context()) return;
    switch (name) {
      case 'step':   this.noise(0, 0.05, { vol: 0.12, freq: 1500 }); break;
      case 'dig':    this.noise(0, 0.16, { vol: 0.5, freq: 900, to: 200 }); this.tone(120, 0, 0.14, { type: 'triangle', vol: 0.25, to: 60 }); break;
      case 'clank':  this.tone(640, 0, 0.12, { type: 'square', vol: 0.06 }); this.noise(0, 0.1, { vol: 0.3, freq: 2500 }); break;
      case 'strike': this.tone(1319, 0, 0.3, { vol: 0.15 }); this.tone(1976, 0.08, 0.4, { vol: 0.12 }); break;
      case 'mine':   this.noise(0, 0.06, { vol: 0.25, freq: 3000 }); this.tone(1568, 0.02, 0.2, { vol: 0.14 }); this.tone(2093, 0.08, 0.3, { vol: 0.1 }); break;
      case 'sell':   [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, i * 0.07, 0.25, { type: 'triangle', vol: 0.15 })); break;
      case 'buy':    this.tone(1319, 0, 0.1, { type: 'triangle', vol: 0.15 }); this.tone(988, 0.08, 0.2, { type: 'triangle', vol: 0.15 }); break;
      case 'deed':   [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, i * 0.1, 0.4, { type: 'triangle', vol: 0.16 })); this.tone(2093, 0.4, 0.8, { vol: 0.08 }); break;
      case 'blast':  this.noise(0, 1.2, { vol: 0.9, freq: 1500, to: 80 }); this.tone(90, 0, 0.9, { vol: 0.6, to: 30 }); break;
      case 'cave':   this.noise(0, 1.0, { vol: 0.7, freq: 400, to: 60 }); this.tone(55, 0, 0.8, { type: 'triangle', vol: 0.4, to: 35 }); break;
      case 'event':  this.tone(880, 0, 1.0, { vol: 0.12 }); this.tone(1760, 0, 0.6, { vol: 0.05 }); break;
      case 'turn':   this.tone(660, 0, 0.12, { vol: 0.07 }); break;
      case 'win':    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.16, i === 3 ? 1.0 : 0.3, { type: 'triangle', vol: 0.18 })); break;
    }
  },
};

// ---------------------------------------------------------------- drawing

// Tiles are drawn like engravings: flat colour, hatching from the shared
// patterns in index.html, and dark ink outlines.
const INK = '#1A120B';

// Line drawings in the style of old catalogue engravings, on a 40×40 grid.
// Used for the town's shop signs and the town list.
const ICON_BODIES = {
  assay: '<path d="M20 5 v27 M7 11 h26 M12 33 h16"/><path d="M7 11 l-5 10 h10 z M33 11 l-5 10 h10 z" fill="#F2C14E"/><circle cx="20" cy="5" r="2" fill="#F2C14E"/>',
  pick: '<path d="M6 13 Q20 2 34 13" fill="#B8BEC4"/><path d="M6 13 Q20 6 34 13"/><path d="M20 8 L20 37" stroke-width="3.2" stroke="#7A4E28"/><path d="M20 8 L20 37" stroke-width="1"/>',
  cart: '<path d="M5 12 H35 L31 28 H9 Z" fill="#8C6640"/><path d="M8 12 L14 6 L20 10 L26 5 L32 12" fill="#F2C14E"/><circle cx="13" cy="32" r="4" fill="#5E4934"/><circle cx="27" cy="32" r="4" fill="#5E4934"/><path d="M2 37 H38"/>',
  dynamite: '<rect x="9" y="15" width="7" height="20" rx="1" fill="#B8381F"/><rect x="16.5" y="15" width="7" height="20" rx="1" fill="#B8381F"/><rect x="24" y="15" width="7" height="20" rx="1" fill="#B8381F"/><path d="M8 22 H32" stroke-width="2.4"/><path d="M20 15 Q20 8 26 7 Q30 6 31 3"/><path d="M31 3 l2 -1 M31 3 l1 2 M31 3 l-2 -1" stroke="#E2552F"/>',
  stakes: '<path d="M13 37 L13 5" stroke-width="3" stroke="#7A4E28"/><path d="M13 6 L33 11 L13 16 Z" fill="#C9962B"/><path d="M4 37 H36"/><path d="M22 28 l6 -6 M24 33 l8 -8" stroke-opacity=".5"/>',
  action: '<path d="M11 4 H29 M11 36 H29" stroke-width="2.4"/><path d="M13 4 C13 14 20 16 20 20 C20 24 13 26 13 36 H27 C27 26 20 24 20 20 C20 16 27 14 27 4 Z" fill="#F1E3C3"/><path d="M15 33 Q20 27 25 33 Z M16 9 H24 Q22 14 20 15 Q18 14 16 9 Z" fill="#C9962B" stroke-width="1"/>',
  miner: '<path d="M7 27 Q7 11 20 10 Q33 11 33 27 Z" fill="#D8CFC0"/><path d="M4 27 H36 Q36 31 32 31 H8 Q4 31 4 27 Z" fill="#7A3A22"/><rect x="16" y="13" width="8" height="8" rx="2" fill="#C9962B"/><circle cx="20" cy="17" r="2.2" fill="#FFF3C4"/>',
};
const icon = (key, attrs = '') =>
  `<svg viewBox="0 0 40 40" ${attrs} aria-hidden="true" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON_BODIES[key]}</svg>`;

// A false-fronted frontier shop with its sign, and a flag in the owner's colour.
function townArt(tile) {
  const key = tile.building;
  const base = '<rect width="60" height="60" fill="#CDB68A"/><rect width="60" height="60" fill="url(#stipple)" opacity=".6"/>';

  const deed = state.deeds[key];
  const owner = deed && deed.owner !== null ? CONFIG.players[deed.owner] : null;
  if (key !== 'assay') return base + shopFront(key, owner);
  const wall = '#B79153';
  return base +
    `<path d="M6 56 V16 H18 V11 H42 V16 H54 V56 Z" fill="${wall}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
    '<path d="M6 56 V16 H18 V11 H42 V16 H54 V56 Z" fill="url(#hatch)" opacity=".5"/>' +
    `<rect x="11" y="17" width="38" height="26" fill="#F1E3C3" stroke="${INK}" stroke-width="1.2"/>` +
    `<svg x="18" y="18" width="24" height="24" viewBox="0 0 40 40" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON_BODIES[key]}</svg>` +
    `<rect x="25" y="46" width="10" height="10" fill="#3A2C20" stroke="${INK}"/>` +
    (owner ? `<path d="M30 11 V2" stroke="${INK}" stroke-width="1.4"/><path d="M30 2 L44 5 L30 8 Z" fill="${owner.color}" stroke="${INK}" stroke-width="1"/>` : '');
}

// Each shop has its own colour and roof shape, a big sign with its icon, and its name
// painted on a board below, so they can be told apart at a glance.
function shopFront(key, owner) {
  const b = CONFIG.buildings[key];
  const outline = `stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"`;
  const roofs = {
    false: 'M5 52 V17 H16 V11 H44 V17 H55 V52 Z',                 // stepped false front
    gable: 'M5 52 V20 L30 5 L55 20 V52 Z',                         // barn
    dome:  'M5 52 V22 Q5 7 30 7 Q55 7 55 22 V52 Z',               // powder magazine
    flat:  'M5 52 V12 H55 V52 Z M3 12 H57',                        // flat-roofed office
    tower: 'M5 52 V20 H20 V6 H40 V20 H55 V52 Z',                   // clock tower
  };
  const shape = roofs[b.roof] || roofs.false;
  return `<path d="${shape}" fill="${b.hue}" ${outline}/>` +
    `<path d="${shape}" fill="url(#hatch)" opacity=".35"/>` +
    `<rect x="13" y="17" width="34" height="25" rx="2" fill="#F6ECD6" stroke="${INK}" stroke-width="1.3"/>` +
    `<svg x="15.5" y="17.5" width="29" height="24" viewBox="0 0 40 40" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON_BODIES[key]}</svg>` +
    `<rect x="2" y="47" width="56" height="11" rx="1.5" fill="#1F160E"/>` +
    `<text x="30" y="55.6" text-anchor="middle" font-family="Georgia, serif" font-size="${b.label.length > 8 ? 6.4 : 7.6}" font-weight="700" letter-spacing=".3" fill="#F6ECD6">${b.label.toUpperCase()}</text>` +
    (owner ? `<path d="M49 16 V1.5" stroke="${INK}" stroke-width="1.6"/><path d="M49 1.5 L59 4.5 L49 7.5 Z" fill="${owner.color}" stroke="${INK}" stroke-width="1"/>` : '');
}

function tileArt(tile) {
  if (!tile.revealed) {
    // Unexplored rock, in the dark.
    return '<rect width="60" height="60" fill="#3A2C20"/><rect width="60" height="60" fill="url(#hatch)"/>' +
      `<path d="M9 22 Q16 16 24 21 M36 44 Q44 38 52 43 M40 12 Q46 9 50 13" stroke="${INK}" stroke-opacity=".55" stroke-width="1.2" fill="none"/>`;
  }
  switch (tile.type) {
    case 'town': return townArt(tile);
    case 'dirt':
      // Dug earth, lit by the lantern.
      return '<rect width="60" height="60" fill="#A97E4E"/><rect width="60" height="60" fill="url(#stipple)"/><rect width="60" height="60" fill="url(#lamp)"/>' +
        `<ellipse cx="15" cy="44" rx="5" ry="3.5" fill="#8C6640" stroke="${INK}" stroke-width="1"/>` +
        `<ellipse cx="44" cy="17" rx="3.5" ry="2.5" fill="#8C6640" stroke="${INK}" stroke-width="1"/>`;
    case 'stone':
      // A boulder with a crack: needs another dig.
      return '<rect width="60" height="60" fill="#6F665A"/>' +
        `<path d="M8 46 L12 20 L28 9 L48 14 L54 36 L44 52 L20 54 Z" fill="#9C9385" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
        '<path d="M8 46 L12 20 L28 9 L48 14 L54 36 L44 52 L20 54 Z" fill="url(#xhatch)"/>' +
        `<path d="M28 9 L30 24 L24 33 L30 44 M30 24 L42 30" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linejoin="round"/>`;
    case 'camp': {
      // A canvas tent with a flag in the player's colour.
      const p = CONFIG.players[tile.owner];
      return '<rect width="60" height="60" fill="#EADBB8"/><rect width="60" height="60" fill="url(#stipple)" opacity=".5"/>' +
        `<path d="M8 50 L30 16 L52 50 Z" fill="${p.tent}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
        `<path d="M30 16 L30 50 M22 50 L30 36 L38 50" stroke="${INK}" stroke-width="1.6" fill="#3A2C20" stroke-linejoin="round"/>` +
        `<path d="M30 16 L30 6" stroke="${INK}" stroke-width="1.6"/><path d="M30 6 L42 9 L30 12 Z" fill="${p.color}" stroke="${INK}" stroke-width="1"/>` +
        `<path d="M4 51 L56 51" stroke="${INK}" stroke-width="1.6"/>`;
    }
    default: {
      // Ore vein: glinting nuggets in dark rock.
      const ore = CONFIG.ore[tile.type].color;
      const nugget = (d, hx, hy) => `<path d="${d}" fill="${ore}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
        `<circle cx="${hx}" cy="${hy}" r="1.6" fill="#FFF8E6"/>`;
      return '<rect width="60" height="60" fill="#4A3828"/><rect width="60" height="60" fill="url(#hatch)"/><rect width="60" height="60" fill="url(#lamp)"/>' +
        `<path d="M4 50 Q20 34 30 32 T58 12" stroke="${ore}" stroke-opacity=".45" stroke-width="5" fill="none"/>` +
        nugget('M10 18 l9 -6 l8 5 l-3 9 l-10 2 z', 15, 16) +
        nugget('M32 30 l11 -4 l7 8 l-6 9 l-11 -2 z', 38, 31) +
        nugget('M13 42 l8 -3 l5 7 l-7 6 l-7 -3 z', 17, 43);
    }
  }
}

// A claim stake on a vein, with a pennant in the Land Office owner's colour.
function stakeArt() {
  const holder = state.deeds.stakes.owner;
  const col = holder === null ? '#9C9385' : CONFIG.players[holder].color;
  // Top-right corner, clear of the use counter (top left) and the miners (bottom right).
  return `<path d="M42 30 V4" stroke="#6B4A2B" stroke-width="3" stroke-linecap="round"/><path d="M42 30 V4" stroke="${INK}" stroke-width=".8"/>` +
    `<path d="M43 4.5 L58 9.5 L43 14.5 Z" fill="${col}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M37 30 H47" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
}

function tileLabel(tile) {
  if (!tile.revealed) return 'face-down';
  if (tile.type === 'camp') return CONFIG.players[tile.owner].camp;
  if (tile.type === 'town') {
    const b = CONFIG.buildings[tile.building];
    const d = state.deeds[tile.building];
    if (!d) return b.label;
    return `${b.label} shop, ` + (d.owner === null ? `for sale at $${d.price}` : `owned by ${playerName(d.owner)}`);
  }
  if (isOre(tile.type)) return CONFIG.ore[tile.type].label.toLowerCase() + ' vein' + (tile.staked ? ', staked' : '');
  return tile.type;
}

// A miner on the board: the figure, a badge with his number (round for Player 1,
// square for Player 2, so colour isn't the only clue) and a nugget for each ore he
// carries. The selected miner stands on a glowing ring with a marker over his head.
function minerToken(playerIndex, miner, index) {
  const col = CONFIG.players[playerIndex].color;
  const art = `miner-${CONFIG.players[playerIndex].art}` + (index ? '-2' : '');
  const figure = ART.has(art) ? `<img src="${artUrl(art)}" alt="">` : drawnMiner(col, index);
  const nuggets = [];
  for (const type of METALS) {
    for (let n = 0; n < miner.ore[type]; n++) nuggets.push(`<i style="background:${CONFIG.ore[type].color}"></i>`);
  }
  const mine = playerIndex === state.current && !state.over;
  const tired = mine && miner.ap <= 0;
  const chosen = mine && index === state.selected && !isBotTurn();
  return `<span class="miner-fig p${playerIndex}${tired ? ' tired' : ''}${chosen ? ' chosen' : ''}" aria-hidden="true">${figure}` +
    (nuggets.length ? `<span class="cargo">${nuggets.join('')}</span>` : '') +
    `<span class="miner-badge" style="background:${col}">${minerName(playerIndex, index)[0]}</span></span>`;
}

// Built-in figure until the art arrives: a prospector with hat, beard and pick,
// his shirt in the camp's colour.
function drawnMiner(col, variant = 0) {
  const ink = '#2A1C12';
  if (variant) {
    // The Crew: a different outfit from the first miner. Cream miner's helmet with a lit
    // lamp, cream shirt with rolled sleeves, overalls in the camp's colour, and a shovel.
    return (
      `<svg viewBox="0 0 30 44" aria-hidden="true">` +
      // shovel held upright on the left
      `<path d="M5 6 L5 31" stroke="#6B4A2B" stroke-width="1.8" stroke-linecap="round"/>` +
      `<path d="M2.4 31 H7.6 L7.1 37 Q5 40 2.9 37 Z" fill="#9AA0A6" stroke="${ink}" stroke-width=".9"/>` +
      // overall legs in the camp colour, heavy boots
      `<path d="M12 29 L11.5 40 M18 29 L18.5 40" stroke="${col}" stroke-width="3.8" stroke-linecap="round"/>` +
      `<path d="M8.5 41 h5 M17 41 h5" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>` +
      // cream shirt, then the overall bib and straps on top
      `<path d="M8.5 17 Q15 14 21.5 17 L20.5 30 H9.5 Z" fill="#F1E4C8" stroke="${ink}" stroke-width="1"/>` +
      `<path d="M10.5 21 H19.5 L20 30 H10 Z" fill="${col}" stroke="${ink}" stroke-width=".9"/>` +
      `<path d="M11 21 L10.5 16.5 M19 21 L19.5 16.5" stroke="${col}" stroke-width="1.6"/>` +
      `<circle cx="12" cy="22.5" r=".8" fill="#F2C14E"/><circle cx="18" cy="22.5" r=".8" fill="#F2C14E"/>` +
      // bare forearms (rolled sleeves): one on the shovel, one on the hip
      `<path d="M8.8 18 L6 24" stroke="#F1E4C8" stroke-width="2.6" stroke-linecap="round"/><path d="M6.6 22.8 L5.4 25" stroke="#E2B98F" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M21.2 18 L23.5 23 L21 26" stroke="#F1E4C8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M22.7 24.4 L21 26" stroke="#E2B98F" stroke-width="2.4" stroke-linecap="round"/>` +
      // clean-shaven head under a round miner's helmet with a lamp and its beam
      `<circle cx="15" cy="11.5" r="3.5" fill="#E2B98F" stroke="${ink}" stroke-width=".8"/>` +
      `<path d="M10.4 10 Q10.4 4.2 15 4.2 Q19.6 4.2 19.6 10 Z" fill="#EFE6CF" stroke="${ink}" stroke-width=".9"/>` +
      `<path d="M9.2 10 H20.8" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M21 6 L29 3 L29 9 Z" fill="#FFE7A0" opacity=".55"/>` +
      `<rect x="17.4" y="5.3" width="3.6" height="3" rx="1" fill="#FFD66E" stroke="${ink}" stroke-width=".7"/>` +
      `</svg>`);
  }
  return (
    `<svg viewBox="0 0 30 44" aria-hidden="true">` +
    // pick over the shoulder
    `<path d="M21 6 L9 26" stroke="#6B4A2B" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M16 3 Q22 3 27 8" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    // legs and boots
    `<path d="M12 30 L11 40 M18 30 L19 40" stroke="#4A3626" stroke-width="3.4" stroke-linecap="round"/>` +
    `<path d="M8.5 41 h4.5 M17.5 41 h4.5" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>` +
    // shirt with hatching
    `<path d="M9 17 Q15 14 21 17 L20 31 H10 Z" fill="${col}" stroke="${ink}" stroke-width="1"/>` +
    `<path d="M11 20 l2 -2 M11 24 l4 -4 M11 28 l6 -6 M14 30 l5 -5" stroke="${ink}" stroke-width=".5" opacity=".5"/>` +
    // braces and arms
    `<path d="M12 17 L13 31 M18 17 L17 31" stroke="${ink}" stroke-width=".9"/>` +
    `<path d="M9.5 18 L7 27 M20.5 18 L22 24 L17 22" stroke="${col}" stroke-width="2.6" stroke-linecap="round" fill="none"/>` +
    // head, beard and wide hat
    `<circle cx="15" cy="11" r="3.6" fill="#E2B98F" stroke="${ink}" stroke-width=".8"/>` +
    `<path d="M11.6 11.5 Q15 18 18.4 11.5 Q15 14 11.6 11.5 Z" fill="#5A3A22" stroke="${ink}" stroke-width=".5"/>` +
    `<path d="M8.5 8 H21.5 M11.5 8 Q12 3 15 3 Q18 3 18.5 8" fill="#7A5A3A" stroke="${ink}" stroke-width="1"/>` +
    `</svg>`);
}

// ---------------------------------------------------------------- artwork files

// Pictures the team can supply in the art/ folder (see art/README.md). Each one that
// exists replaces the built-in drawing; any that are missing keep the drawing.
const ART_FILES = [
  'tile-hidden', 'tile-dirt', 'tile-stone', 'tile-copper', 'tile-silver', 'tile-gold',
  'camp-red', 'camp-blue', 'miner-red', 'miner-blue', 'miner-red-2', 'miner-blue-2',
  'town-assay', 'shop-pick', 'shop-cart', 'shop-dynamite', 'shop-stakes', 'shop-miner', 'shop-action',
];
const ART = new Set();                 // names of the files that loaded
const artUrl = name => `art/${name}.png`;

function loadArt() {
  for (const name of ART_FILES) {
    const img = new Image();
    img.onload = () => { ART.add(name); render(); };
    img.src = artUrl(name);            // a missing file simply never loads
  }
}

// Which art file shows this tile, if the team has supplied it.
function tileArtName(tile) {
  if (!tile.revealed) return 'tile-hidden';
  if (tile.type === 'camp') return `camp-${CONFIG.players[tile.owner].art}`;
  if (tile.type === 'town') return tile.building === 'assay' ? 'town-assay' : `shop-${tile.building}`;
  return `tile-${tile.type}`;
}

const TARGET_ICONS = {
  // boot print
  move: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3c2.6 0 3.6 2.4 3.4 5.4-.2 2.3-.9 3.6-.9 5.1H6.3C6.3 11 5 9.3 5.2 6.6 5.4 4.3 6.8 3 9 3z M6.4 15.2h5.1c.1 3-.8 5.8-2.6 5.8-1.9 0-2.6-2.6-2.5-5.8z" fill="currentColor"/><path d="M17 6.5c1.7 0 2.3 1.6 2.2 3.5-.1 1.5-.6 2.3-.6 3.3h-3.4c0-1.6-.8-2.7-.7-4.4.1-1.5 1-2.4 2.5-2.4z M15.3 14.6h3.3c.1 2-.5 3.8-1.7 3.8s-1.7-1.7-1.6-3.8z" fill="currentColor" opacity=".7"/></svg>',
  // pickaxe
  dig: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M3.5 8.5C8 3 16 3 20.5 8.5" stroke-width="2.6"/><path d="M12 5.5 L12 21" stroke-width="2.6"/></svg>',
};

function cargoWords(m) {
  return Object.entries(m.ore).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k}`).join(', ');
}

function renderBoard() {
  const N = CONFIG.boardSize;
  const tgt = isBotTurn() ? {} : targets();
  const centres = state.mode === 'blast' ? blastCentres() : {};
  const spreadAt = {};
  state.spreads.forEach(s => { spreadAt[s.r + ',' + s.c] = s.type; });
  const sel = selectedMiner();
  let tiles = '';

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const tile = state.board[r][c];
      const key = r + ',' + c;
      const action = centres[key] ? 'blast' : tgt[key];
      const spread = spreadAt[key];
      const isSel = sel.r === r && sel.c === c && !state.mode && !state.over;
      let tokens = '';
      const who = [];
      state.players.forEach((p, i) => p.miners.forEach((m, k) => {
        if (m.r === r && m.c === c) {
          tokens += minerToken(i, m, k);
          who.push(`${playerName(i)}'s ${minerName(i, k)} carrying ${carried(m) ? cargoWords(m) : 'nothing'}`);
        }
      }));

      let label = tileLabel(tile);
      if (who.length) label += `, ${who.join(', ')}`;
      if (action === 'move') label += ', click to walk here (1 action)';
      if (action === 'dig') label += tile.revealed ? ', click to break the stone (1 action)' : ', click to dig and explore (1 action)';
      if (action === 'blast') label += ', click to blast here (1 action)';
      if (spread) label += `, ${spread} spreads here at the end of the round`;

      const effect = state.fx.tiles[key];
      const deed = tile.type === 'town' ? state.deeds[tile.building] : null;
      const ownerClass = deed && deed.owner !== null ? ` owned-${deed.owner}` : '';
      const classes = ['tile', action ? 't-' + action : '', isSel ? 'sel' : '', effect ? 'fx-' + effect : '', tile.type === 'town' ? 'town' : ''].join(' ') + ownerClass;
      const uses = isOre(tile.type) && tile.revealed && tile.uses > 0
        ? `<span class="uses">${tile.uses}/${CONFIG.veinUses}</span>` : '';
      const extras = (spread
        ? `<rect x="3" y="3" width="54" height="54" rx="5" fill="none" stroke="${CONFIG.ore[spread].color}" stroke-width="2.5" stroke-dasharray="5 4"/>`
        : '') + (tile.staked && tile.revealed && isOre(tile.type) ? stakeArt() : '');

      const artName = tileArtName(tile);
      const picture = ART.has(artName)
        ? `<img class="tile-img" src="${artUrl(artName)}" alt=""><svg viewBox="0 0 60 60" aria-hidden="true">${extras}` +
          (deed && deed.owner !== null   // the owner's flag over the artist's shop
            ? `<path d="M30 11 V2" stroke="${INK}" stroke-width="1.4"/><path d="M30 2 L44 5 L30 8 Z" fill="${CONFIG.players[deed.owner].color}" stroke="${INK}" stroke-width="1"/>`
            : '') + '</svg>'
        : `<svg viewBox="0 0 60 60" aria-hidden="true">${tileArt(tile)}${extras}</svg>`;

      // Walking and digging look different: boot print, pick.
      const hint = TARGET_ICONS[action] ? `<span class="t-icon">${TARGET_ICONS[action]}</span>` : '';

      // Shops carry a tag on top, above any outline: the owner, or the price if for sale.
      const tag = deed
        ? (deed.owner !== null
          ? `<span class="owner-tag" style="--pc:${CONFIG.players[deed.owner].color}">P${deed.owner + 1}</span>`
          : `<span class="owner-tag for-sale">$${deed.price}</span>`)
        : '';
      const count = who.length;

      tiles += `<button class="${classes}" data-r="${r}" data-c="${c}" aria-label="${label}" title="${label}">` +
        `${picture}${uses}${hint}${tag}` +
        (tokens ? `<span class="miners${count > 1 ? ' stacked' : ''}">${tokens}</span>` : '') + '</button>';
    }
  }

  // Floating text ("+2 gold", "+$90", "BOOM!") rises from the tile where it happened.
  // Its position is worked out in CSS from the tile size.
  const floats = state.fx.floats.map(f =>
    `<span class="float float-${f.kind}" style="--r:${f.r}; --c:${f.c}">${f.text}</span>`).join('');

  document.getElementById('board-wrap').innerHTML = `
    <div class="board-frame${state.fx.shake ? ' fx-shake' : ''}">
      <div id="board" class="board">${tiles}</div>
      <div class="floats" aria-hidden="true">${floats}</div>
    </div>`;
}

// While choosing a blast, light up the 3×3 area under the pointer or keyboard focus.
function previewBlast(e) {
  if (state.mode !== 'blast') return;
  document.querySelectorAll('.tile.in-blast').forEach(t => t.classList.remove('in-blast'));
  const btn = e.target.closest && e.target.closest('.tile.t-blast');
  if (!btn) return;
  for (const { r, c } of blastArea(Number(btn.dataset.r), Number(btn.dataset.c))) {
    if (safeGround(state.board[r][c])) continue;
    document.querySelector(`.tile[data-r="${r}"][data-c="${c}"]`).classList.add('in-blast');
  }
}

// One block per miner: portrait, name, actions left, and a load bar with one slot
// per ore he can carry, filled in the ore's colour, plus what the load would sell for now.
function minerRow(i, m, k, active) {
  const cap = capacity(i);
  const slots = [];
  for (const type of METALS) for (let n = 0; n < m.ore[type]; n++) slots.push(`<i style="background:${CONFIG.ore[type].color}"></i>`);
  while (slots.length < cap) slots.push('<i></i>');
  const parts = METALS.filter(t => m.ore[t] > 0)
    .map(t => `<span class="ore-count"><i style="background:${CONFIG.ore[t].color}"></i>${m.ore[t]} ${t}</span>`);
  const what = parts.length ? parts.join('') : '<span class="muted">empty</span>';
  const worth = carried(m) ? `<b class="worth">$${cargoValue(m)}</b>` : '';
  const ap = active
    ? `<span class="ap" aria-label="${m.ap} actions left">${'●'.repeat(Math.max(0, m.ap))}${'○'.repeat(Math.max(0, actionsFor(i) - m.ap))}</span>` : '';
  const chosen = active && k === state.selected && !isBotTurn();
  return `<div class="miner-row${chosen ? ' chosen' : ''}">
      <span class="portrait">${drawnMiner(CONFIG.players[i].color, k)}</span>
      <div class="miner-info">
        <div class="miner-line"><b class="miner-name">${minerName(i, k)}</b>${ap}</div>
        <div class="load-bar" aria-label="Carrying ${carried(m)} of ${cap}">${slots.join('')}</div>
        <div class="miner-line small">${what}<span class="muted">${carried(m)}/${cap}</span>${worth}</div>
      </div>
    </div>`;
}

function renderPlayers() {
  document.getElementById('players').innerHTML = state.players.map((p, i) => {
    const info = CONFIG.players[i];
    const active = i === state.current && !state.over;
    const owned = SHOPS.filter(k => owns(i, k));
    const marks = Array.from({ length: CONFIG.deedsToWin }, (_, k) =>
      `<span class="deed-mark${k < owned.length ? ' on' : ''}" style="--pc:${info.color}"></span>`).join('');
    return `
      <section class="card player-card${active ? ' active' : ''}" style="--pc:${info.color}">
        <div class="card-head">
          <h2 style="color:${info.color}">${playerName(i)} · ${info.camp}</h2>
          ${!active ? '<span class="waiting">Waiting</span>'
            : (i === 1 && settings.vsComputer) ? '<span class="stamp">Its turn</span>' : '<span class="stamp">Your turn</span>'}
        </div>
        <div class="money-row">
          <div class="cash${state.fx.cash === i ? ' fx-pop' : ''}">$${p.cash.toLocaleString()}</div>
          <div class="deeds" aria-label="Owns ${owned.length} shops; ${CONFIG.deedsToWin} to win">
            <span class="deeds-label">Shops ${owned.length}/${CONFIG.deedsToWin}</span>
            <span class="deed-marks">${marks}</span>
          </div>
        </div>
        ${owned.length ? `<div class="chips">${owned.map(k => `<span style="background:${info.chip}" title="${CONFIG.buildings[k].text}">${CONFIG.buildings[k].label}</span>`).join('')}</div>` : ''}
        <div class="miner-rows">${p.miners.map((m, k) => minerRow(i, m, k, active)).join('')}</div>
        <p class="wages muted small">Wages −$${wages(p)} a round${currentEvent().wageFactor ? ' (strike!)' : ''}</p>
      </section>`;
  }).join('');
}

function renderSide() {
  const info = CONFIG.players[state.current];
  const p = me();
  const m = selectedMiner();
  const locked = isBotTurn();   // the computer is playing: the person's controls are off
  const here = tileAt(m);
  const amount = locked ? 0 : mineAmount();
  const sellable = !locked && canSell();
  const deal = locked ? null : deedHere();
  const stakeable = !locked && canStake();
  const pullable = !locked && canPull();
  const name = minerName(state.current, state.selected);
  const hasPowder = owns(state.current, 'dynamite');
  const canBlast = !locked && Object.keys(blastCentres()).length > 0;
  const outOfActions = p.miners.every(x => x.ap <= 0);

  let hint;
  if (state.over) hint = 'Game over.';
  else if (locked) hint = '<span class="thinking" style="--pc:' + info.color + '">The computer is working its claim</span>';
  else if (state.mode === 'blast') hint = 'Choose where to blast, up to 2 steps from this miner. The 3×3 area is blown open and any rival miner caught in it is sent home, even on a shop. Buildings and camps stand firm.';
  else if (outOfActions) hint = `No actions left. The turn ends in ${CONFIG.autoEndDelay / 1000} seconds.`;
  else if (here.type === 'town' && state.deeds[here.building]) {
    const d = state.deeds[here.building];
    const b = CONFIG.buildings[here.building];
    const cost = deedCost(here.building);
    hint = d.owner === state.current ? `You own the ${b.label}.`
      : `${b.label}: ${b.text} ` + (cost > p.cash ? `You need $${cost} to buy it.` : '');
  } else if (sellable) hint = `Sell ${carried(m)} ore here for $${cargoValue(m)}. Prices drop as you sell.`;
  else if (pullable) hint = `This ${here.type} vein is staked by ${playerName(1 - state.current)}. Pull the stake up (1 action) before you can mine it.`;
  else if (amount) hint = `A ${here.type} vein. Mine it for ${amount} ore.` + (canStake() ? ' Stake it so only you can mine it.' : '');
  else if (isOre(here.type) && carried(m) >= capacity(state.current)) hint = 'Load full. Take it to the Assay Office in the centre to sell.';
  else hint = 'Boot: walk. Pick: dig to explore. To buy a shop, walk a miner onto it.';

  const tabs = p.miners.length > 1 ? `<div class="miner-tabs">${p.miners.map((x, k) =>
    `<button class="btn tab${k === state.selected ? ' on' : ''}" data-action="select" data-key="${k}" ${locked || state.over ? 'disabled' : ''}>${minerName(state.current, k)} <span class="ap">${'●'.repeat(Math.max(0, x.ap))}${'○'.repeat(Math.max(0, actionsFor(state.current) - x.ap))}</span></button>`).join('')}</div>` : '';
  const pips = Array.from({ length: actionsFor(state.current) }, (_, k) =>
    `<span class="pip${k < m.ap ? ' on' : ''}"></span>`).join('');

  // The Buy button only appears while the miner stands on a shop he could buy.
  const onShop = !locked && !state.over && here.type === 'town' && deedCost(here.building) !== null;
  const deedLabel = deal
    ? (state.deeds[deal.shop].owner === null ? `Buy ${CONFIG.buildings[deal.shop].label} $${deal.cost}` : `Buy out $${deal.cost}`)
    : `Need $${onShop ? deedCost(here.building) : ''}`;
  const buttons = [
    `<button class="btn${amount ? ' ready' : ''}" data-action="mine" ${amount ? '' : 'disabled'}>${amount ? `Mine +${amount}` : 'Mine'}</button>`,
    `<button class="btn${sellable ? ' ready' : ''}" data-action="sell" ${sellable ? '' : 'disabled'}>${sellable ? `Sell $${cargoValue(m)}` : 'Sell'}</button>`,
    onShop
      ? `<button class="btn${deal ? ' ready' : ''}" data-action="deed" ${deal ? '' : 'disabled'}>${deedLabel}</button>`
      : '',
  ];
  if (stakeable) buttons.push(`<button class="btn ready" data-action="stake" title="Free. Only you can mine a staked vein.">Stake (free)</button>`);
  if (pullable) buttons.push(`<button class="btn ready" data-action="pull">Pull stake</button>`);
  if (hasPowder) buttons.push(`<button class="btn${state.mode === 'blast' ? ' danger' : ''}" data-action="blast" ${canBlast || state.mode ? '' : 'disabled'}>${state.mode === 'blast' ? 'Cancel blast' : 'Blast'}</button>`);
  buttons.push(`<button class="btn primary${outOfActions && !state.over && !locked ? ' pulse' : ''} end-btn" data-action="end" ${state.over || locked ? 'disabled' : ''}>End turn</button>`);

  document.getElementById('side').innerHTML = `
    <section class="card">
      <div class="card-head">
        <h2>${playerName(state.current)} · ${name}</h2>
        <div class="pips" aria-label="${m.ap} actions left for this miner">${pips}</div>
      </div>
      ${tabs}
      <p class="muted small">${hint}</p>
      <div class="actions">${buttons.join('')}</div>
    </section>
    ${eventCard()}`;
}

// The event in play, or one telegraphed for next round, printed like a playing card.
function eventCard() {
  if (state.event) {
    const ev = currentEvent();
    return `
    <section class="card event-card${state.fx.card ? ' fx-deal' : ''}" style="--tint:${ev.tint}" aria-label="Event: ${ev.title}">
      <div class="event-art">${EVENT_ICONS[state.event] || ''}</div>
      <div class="event-body">
        <p class="eyebrow">Event · ${state.eventLeft} round${state.eventLeft === 1 ? '' : 's'} left</p>
        <h2 class="event-title">${ev.title}</h2>
        <p class="event-text">${ev.text}</p>
      </div>
    </section>`;
  }
  if (state.nextEvent) {
    const ev = CONFIG.events[state.nextEvent];
    return `
    <section class="card event-card telegraph${state.fx.card ? ' fx-deal' : ''}" style="--tint:${ev.tint}" aria-label="Telegraph: ${ev.title} next round">
      <div class="event-art">${EVENT_ICONS[state.nextEvent] || ''}</div>
      <div class="event-body">
        <p class="eyebrow">Telegraph · from next round</p>
        <h2 class="event-title">${ev.title}</h2>
        <p class="event-text">${ev.text} Lasts ${CONFIG.eventRounds} rounds.</p>
      </div>
    </section>`;
  }
  return '';   // no event and none on the way: show nothing
}

// Engraved pictures for the event cards, drawn in ink on the card's tinted panel.
const EVENT_ICONS = (() => {
  const svg = body => `<svg viewBox="0 0 80 56" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return {
    fever: svg('<path d="M24 40 l8 -16 l14 -4 l12 10 l-4 14 l-18 4 z" fill="#F2C14E"/><path d="M32 24 l6 10 l20 -4 M38 34 l-2 10"/><path d="M62 10 v8 M58 14 h8 M16 14 v6 M13 17 h6" stroke="#FFF3C4" stroke-width="2"/>'),
    glut: svg('<path d="M16 42 h22 l4 -8 h-22 z M38 42 h22 l4 -8 h-22 z M27 34 h22 l4 -8 h-22 z" fill="#E08A4F"/><path d="M12 46 H68"/>'),
    silver: svg('<ellipse cx="30" cy="38" rx="14" ry="6" fill="#D3DAE0"/><path d="M16 38 v-6 a14 6 0 0 1 28 0 v6" fill="#D3DAE0"/><ellipse cx="30" cy="32" rx="14" ry="6" fill="#E8EDF1"/><ellipse cx="52" cy="30" rx="11" ry="11" fill="#E8EDF1"/><text x="52" y="35" font-size="13" text-anchor="middle" fill="' + INK + '" stroke="none" font-family="Georgia">$</text>'),
    strike: svg('<path d="M40 50 V22" stroke-width="3" stroke="#7A4E28"/><rect x="18" y="6" width="44" height="18" fill="#F1E3C3"/><text x="40" y="20" font-size="11" text-anchor="middle" fill="' + INK + '" stroke="none" font-family="Georgia" font-weight="700">STRIKE</text>'),
    tax: svg('<path d="M28 18 Q24 12 30 10 h20 Q56 12 52 18 Q66 28 62 42 Q58 50 40 50 Q22 50 18 42 Q14 28 28 18 z" fill="#C8B48A"/><path d="M28 18 h24"/><text x="40" y="42" font-size="18" text-anchor="middle" fill="' + INK + '" stroke="none" font-family="Georgia" font-weight="700">$</text>'),
    assayer: svg('<circle cx="34" cy="26" r="14" fill="#E8EDF1"/><circle cx="34" cy="26" r="9"/><path d="M44 36 L60 50" stroke-width="4" stroke="#7A4E28"/><path d="M29 22 l4 -3 l4 4 l-3 4 z" fill="#F2C14E"/>'),
    rockslide: svg('<path d="M10 48 L30 14 L50 48 Z" fill="#9C9385"/><path d="M46 20 l8 -4 l6 6 l-6 6 l-8 -2 z M56 34 l6 -2 l4 5 l-5 4 l-5 -2 z M62 12 l4 -1 l2 4 l-4 2 z" fill="#9C9385"/><path d="M4 48 H76"/>'),
    quiet: svg('<circle cx="40" cy="30" r="10" fill="#F2C14E"/><path d="M40 12 v-6 M40 54 v-2 M22 30 h-6 M64 30 h-6 M27 17 l-4 -4 M53 17 l4 -4"/><path d="M4 50 Q22 36 40 46 Q58 36 76 50" fill="#8FA06A"/>'),
  };
})();

// Market price tickets: today's price, struck through starting price when it has moved.
function renderPrices() {
  document.getElementById('prices').innerHTML = Object.entries(CONFIG.ore).map(([type, o]) => {
    const now = salePrice(type);
    const changed = now !== o.price;
    const dir = now < o.price ? '▼' : '▲';
    return `<span class="price-chip${changed ? ' changed' : ''}" title="${o.label} sells for $${now} an ore right now. Each ore sold lowers it by $${o.step}; it recovers each round.">` +
      `<b style="color:${o.ink}">${o.label}</b> ` + (changed ? `$${now} <small>${dir}</small>` : `$${now}`) + '</span>';
  }).join('');
}

// The shops: what each gives, and who owns it or what it costs.
function renderTown() {
  document.getElementById('shop').innerHTML = `<h2 class="town-title">Shops · walk a miner onto one to buy it</h2>` +
    SHOPS.map(key => {
      const b = CONFIG.buildings[key];
      const d = state.deeds[key];
      const owner = d.owner === null ? null : CONFIG.players[d.owner];
      const status = owner
        ? `<span class="owned" style="--pc:${owner.color}">P${d.owner + 1}</span><span class="muted small">$${buyoutPrice(d.price)}</span>`
        : `<span class="price">$${d.price}</span>`;
      return `<div class="shop-item${owner ? ` owned-${d.owner}` : ''}" style="--hue:${b.hue}" title="${b.label}: ${b.text}">
        <span class="shop-swatch">${icon(key)}</span>
        <div class="shop-text"><b>${b.label}</b><span class="muted">${b.short}</span></div>
        <div class="shop-status">${status}</div>
      </div>`;
    }).join('');
}

// The card that pops up when a shop is bought: what its new owner can now do.
// It closes with its button, or by itself after a few seconds.
const popupTimer = { id: null, timer: null };
function closePopup() {
  state.popup = null;
  clearTimeout(popupTimer.timer);
  popupTimer.timer = null;
}
function renderPopup() {
  let el = document.getElementById('popup');
  if (!el) {
    el = document.createElement('div');
    el.id = 'popup';
    el.className = 'popup';
    document.body.appendChild(el);
  }
  const pop = state.popup;
  if (!pop || state.over) { el.hidden = true; el.innerHTML = ''; return; }
  if (popupTimer.id !== pop.id) {
    popupTimer.id = pop.id;
    clearTimeout(popupTimer.timer);
    const byComputer = pop.buyer === 1 && settings.vsComputer;
    popupTimer.timer = setTimeout(() => { if (state.popup && state.popup.id === pop.id) { closePopup(); render(); } }, byComputer ? 3500 : 6000);
  }
  const b = CONFIG.buildings[pop.shop];
  const buyer = CONFIG.players[pop.buyer];
  const you = !(pop.buyer === 1 && settings.vsComputer);
  const title = (pop.from === null ? `${playerName(pop.buyer)} bought the ${b.label}!` : `${playerName(pop.buyer)} bought out the ${b.label}!`);
  const lost = pop.from !== null ? `<p class="muted small">${playerName(pop.from)} loses it${pop.shop === 'miner' ? ', and their Crew leaves' : ''}.</p>` : '';
  el.hidden = false;
  el.innerHTML = `
    <div class="popup-card" role="status" style="--hue:${b.hue}; --pc:${buyer.color}">
      <span class="popup-icon">${icon(pop.shop)}</span>
      <div>
        <p class="eyebrow" style="color:${buyer.color}">New ability${you ? '' : ' for the computer'}</p>
        <h2>${title}</h2>
        <p>${b.text}</p>
        ${lost}
        <button class="btn primary" data-action="closepopup">Got it</button>
      </div>
    </div>`;
}
function renderOverlay() {
  const el = document.getElementById('overlay');
  if (!state.over) {
    el.hidden = true;
    el.innerHTML = '';
    return;
  }
  const { winner, reason } = state.over;
  const color = winner === null ? 'var(--ink)' : CONFIG.players[winner].color;
  const title = winner === null ? 'It’s a draw' : `${playerName(winner)} wins!`;
  const wasOpen = !el.hidden;
  el.hidden = false;
  el.innerHTML = `
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="over-title">
      <p class="eyebrow">GAME OVER · ROUND ${state.round}</p>
      <h2 id="over-title" style="color:${color}">${title}</h2>
      <p>${reason}</p>
      <p class="muted small">Shops: ${playerName(0)} ${deedsOwned(0)} · ${playerName(1)} ${deedsOwned(1)}<br>
        Cash: ${playerName(0)} $${state.players[0].cash.toLocaleString()} · ${playerName(1)} $${state.players[1].cash.toLocaleString()}</p>
      <button class="btn primary" data-action="new">New game</button>
    </div>`;
  if (!wasOpen) el.querySelector('button').focus();
}

// Size the tiles so the whole board fits the space left between the header and the
// side columns, whatever the window size.
function fitBoard() {
  const wrap = document.getElementById('board-wrap');
  const layout = wrap && wrap.parentElement;
  if (!layout || !layout.getBoundingClientRect) return;
  const top = wrap.getBoundingClientRect().top + window.scrollY;
  const availH = window.innerHeight - top - 14;
  const cols = [...layout.children].filter(el => el !== wrap);
  const stacked = getComputedStyle(layout).gridTemplateColumns.split(' ').length < 3;
  const gap = parseFloat(getComputedStyle(layout).columnGap) || 0;
  const availW = stacked ? layout.clientWidth
    : layout.clientWidth - cols.reduce((w, el) => w + el.getBoundingClientRect().width, 0) - gap * 2;
  const N = CONFIG.boardSize;
  // board = N tiles + (N-1) gaps of 4px + 8px board padding + 20px frame padding
  const fit = Math.floor((Math.min(stacked ? availW : Math.min(availH, availW), 2000) - 4 * (N - 1) - 28) / N);
  const tile = Math.max(30, Math.min(100, fit));
  document.documentElement.style.setProperty('--tile', tile + 'px');
  document.documentElement.style.setProperty('--n', N);
  if (!stacked) cols.forEach(el => { el.style.maxHeight = Math.max(300, availH) + 'px'; });
  else cols.forEach(el => { el.style.maxHeight = ''; });
}
window.addEventListener('resize', fitBoard);

function render() {
  if (!isBotTurn()) nextMinerIfDone();
  document.getElementById('round-info').textContent =
    `Round ${state.round} · Own ${CONFIG.deedsToWin} of ${SHOPS.length} shops to win`;
  renderPrices();
  renderPlayers();
  renderBoard();
  renderSide();
  renderTown();
  renderOverlay();
  renderPopup();
  renderMute();
  fitBoard();

  // Play this action's sounds once, then clear its effects so they don't replay.
  state.fx.sounds.forEach(name => sound.play(name));
  state.fx = freshFx();

  // If it's now the computer's turn, queue its next action.
  scheduleBot();
  scheduleAutoEnd();
}

const SPEAKER_BODY = '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>';
const SPEAKER_ON = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${SPEAKER_BODY}<path d="M16 9.5a4 4 0 0 1 0 5M18.5 7a7.5 7.5 0 0 1 0 10"/></svg>`;
const SPEAKER_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${SPEAKER_BODY}<path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`;

function renderMute() {
  const btn = document.getElementById('mute');
  if (btn) {
    btn.setAttribute('aria-pressed', String(sound.muted));
    btn.setAttribute('aria-label', sound.muted ? 'Sound off' : 'Sound on');
    btn.title = sound.muted ? 'Sound off: click to turn on' : 'Sound on: click to turn off';
    btn.innerHTML = sound.muted ? SPEAKER_OFF : SPEAKER_ON;
  }
  const opp = document.getElementById('opponent');
  if (opp) {
    opp.setAttribute('aria-pressed', String(settings.vsComputer));
    opp.textContent = settings.vsComputer ? 'Player 2: computer' : 'Player 2: a person';
  }
  // Second-click confirmation for New game / End game.
  const ng = document.getElementById('new-game');
  const eg = document.getElementById('end-game');
  if (ng) { ng.textContent = confirmFor.key === 'new' ? 'Sure? Click again' : 'New game'; ng.classList.toggle('danger', confirmFor.key === 'new'); }
  if (eg) {
    eg.textContent = confirmFor.key === 'endgame' ? 'Sure? Click again' : 'End game';
    eg.classList.toggle('danger', confirmFor.key === 'endgame');
    eg.disabled = !!state.over;
  }
}

function toggleMute() {
  sound.setMuted(!sound.muted);
  if (!sound.muted) { sound.play('strike'); }
}

// ---------------------------------------------------------------- input

document.getElementById('board-wrap').addEventListener('click', e => {
  const btn = e.target.closest('.tile');
  if (btn) onTileClick(Number(btn.dataset.r), Number(btn.dataset.c));
});

document.getElementById('board-wrap').addEventListener('mouseover', previewBlast);
document.getElementById('board-wrap').addEventListener('focusin', previewBlast);

const ACTIONS = {
  mine, sell, deed: buyDeed, stake, pull: pullStake, blast: toggleBlast, select: selectMiner, end: endTurn,
  closepopup: closePopup, new: askNewGame, endgame: askEndGame, mute: toggleMute, opponent: toggleOpponent,
};
const ALWAYS_ALLOWED = new Set(['new', 'endgame', 'mute', 'opponent', 'closepopup']);   // usable even during the computer's turn

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled || !ACTIONS[btn.dataset.action]) return;
  if (isBotTurn() && !ALWAYS_ALLOWED.has(btn.dataset.action)) return;
  ACTIONS[btn.dataset.action](btn.dataset.key);
  render();
});

// Escape cancels a blast.
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && state.mode) {
    state.mode = null;
    render();
  }
});

newGame();
loadArt();
