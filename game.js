// GoldRush - game rules, state and drawing.
// Every number here comes from RULES.md. Change it in both places.

const CONFIG = {
  boardSize: 11,
  actions: 3,             // actions per miner per turn
  extraActions: 4,        // ... with the Extra Action shop
  startCash: 300,
  wagePerMiner: 5,        // your first miner's wages, per round
  crewWage: 20,           // the Crew from the Extra Miner shop costs far more
  carry: { base: 4, withCart: 10 },
  veinUses: 10,
  pickDouble: 0.5,   // with the Pick, the chance a Mine brings up 2 ore instead of 1
  veinUsesNearCamp: 5,    // ...but veins this close to a camp (nearCamp steps) run dry sooner,
  nearCamp: 5,            // so the rich ground is further out
  lampRange: 2,           // the Prospector's Lamp shows hidden ore this many steps from its owner's miners

  // Shops: buying one gives its owner that shop's upgrade. Own enough to win.
  shopMinDistance: 4,     // shops stand at least this many steps from either camp
  shopCrowd: { size: 4, max: 2 },   // at most 2 shops in any 4×4 block of tiles; never on the outer edge
  assayCalm: { radius: 2, factor: 0.67, spread: 0.7 },   // ore is 30% less likely within 2 steps of the Assay Office (a 0.67 pick weight comes out at about 0.7)
  buyoutFactor: 2,        // buying a shop from your rival costs this × its price, paid to them
  deedsToWin: 4,

  autoEndDelay: 0,        // ms after a player's last action before the turn ends on its own (0 = at once)
  blastRange: 2,
  blastPush: 3,           // a blast throws rival miners this many tiles; the blaster picks which way
  dynamiteRecharge: 5,    // after a blast, the owner's turns until the next one (5: every fifth turn)
  goldMinDistance: 5,     // gold is never closer than this many steps to a camp

  // Only the board's original veins spread, each at most once per game, with this
  // chance per round once face-up. New veins never spread, so no metal takes over.
  spreadChance: 1 / 3,

  // Events last a random number of rounds in eventLength (inclusive), then there is a
  // random break of eventBreak rounds (also before the first) until the next one starts.
  eventLength: [10, 14],
  eventBreak: [18, 26],

  // Hidden tile counts for the whole board (mirrored, so each half gets half).
  // Ore is scarce, and the dearer the metal the scarcer: 7 copper to 3 silver to 1 gold.
  tileCounts: { dirt: 66, stone: 24, copper: 14, silver: 6, gold: 2, },

  // The shared market: every ore sold lowers that metal's price by `step` for both
  // players, down to priceFloor × the starting price. Prices recover recoverySteps
  // steps at the end of each round.
  ore: {
    // color: the ore drawn on dark tiles. ink: the ore's name printed on paper.
    copper: { label: 'Copper', price: 30, step: 5, color: '#E08A4F', ink: '#9A4318' },
    silver: { label: 'Silver', price: 60, step: 8, color: '#D3DAE0', ink: '#4F5B66' },
    gold:   { label: 'Gold',   price: 105, step: 14, color: '#F2C14E', ink: '#8A5F0C' },
  },
  priceFloor: 0.4,
  recoverySteps: 1,

  // The Assay Office stands in the centre of the board. The six shops are dotted
  // along the diagonal between the other two corners, where every tile is the
  // same distance from both camps; which shop goes where changes every game.
  buildings: {
    assay:    { label: 'Assay Office', text: 'Sell ore here. Every ore sold lowers its price for both players. It’s blast-proof: dynamite can’t touch a miner here.' },
    // price: what the shop costs at first: every shop starts at $350.
    // hue: the shop's own colour, from the palette in the team's GR2 folder (Forest, Limeade,
    // a softer red for Dynamite, Lemon Curd, Bubblegum, Periwinkle).
    pick:     { label: 'Blacksmith',   price: 350, hue: '#79AE84', short: 'Half the time, mine 2', text: 'Each time you mine, a 50% chance of 2 ore instead of 1.' },
    cart:     { label: 'Wagon Works',  price: 350, hue: '#D9E37E', short: 'Carry 10 ore',          text: 'Each miner carries 10 ore.' },
    dynamite: { label: 'Powder House', price: 350, hue: '#F79A80', short: 'Blast every 5th turn',  text: 'Every 5th turn, blast a 3×3 area near a miner. Rivals caught in it are thrown 3 tiles, wherever you choose, and drop half their ore.' },
    lamp:     { label: 'Surveyor’s Office', price: 350, hue: '#FBE3A0', short: 'See hidden ore nearby', text: 'Your miners see a glint on unexplored ground that hides ore, up to 2 tiles away: not which metal, just that something is there.' },
    miner:    { label: 'Hiring Hall',  price: 350, hue: '#E8AED0', short: 'Hire a crew',           text: 'A second miner, the Crew, joins you at camp. He’s pricey: $20 a round in wages.' },
    action:   { label: 'Clockmaker', price: 350, hue: '#7EB0EE', short: '4 actions per miner',   text: '4 actions per miner each turn.' },  },

  // Events pop up at the start of a round and last 10 to 14 rounds (eventLength).
  // The deck is shuffled, and reshuffled once every card has been drawn.
  events: {
    fever:  { title: 'Gold Fever',     tint: '#C9962B', mult: { gold: 1.5 },    text: 'Gold sells for 50% more.' },
    crash:  { title: 'Gold Crash',     tint: '#6B5A2E', mult: { gold: 0.6 },    text: 'Gold sells for 40% less.' },
    silver: { title: 'Silver Rush',    tint: '#7D8A96', mult: { silver: 1.5 },  text: 'Silver sells for 50% more.' },
    boom:   { title: 'Copper Boom',    tint: '#D0793F', mult: { copper: 1.75 }, text: 'Copper sells for 75% more.' },
    glut:   { title: 'Copper Glut',    tint: '#8E4A26', mult: { copper: 0.6 },  text: 'Copper sells for 40% less.' },
    strike: { title: 'Miners’ Strike', tint: '#A8321E', wageFactor: 2,          text: 'Wages are doubled.' },
  },

  // Rumours: every few rounds word spreads of gold somewhere on the board: a random 3×3 patch
  // with at least minHidden face-down tiles. It's true: while the rumour lasts, a couple of
  // face-down tiles there hide gold. Whatever nobody dug up by the end goes back to what it was.
  rumour: { gap: [14, 20], length: 7, golds: 2, minHidden: 3 },

  players: [
    { name: 'Player 1', camp: 'Red Camp',  art: 'red',  color: '#A8321E', tent: '#E9B9A6', chip: '#F0CDBF', start: { r: 0, c: 0 }, miners: ['Miner', 'Crew'] },
    { name: 'Player 2', camp: 'Blue Camp', art: 'blue', color: '#2F5F8A', tent: '#B9CDE0', chip: '#CFDCE8', start: { r: 10, c: 10 }, miners: ['Miner', 'Crew'] },
  ],
};

// The six shops that can be bought, in display order.
const SHOPS = ['pick', 'cart', 'dynamite', 'lamp', 'miner', 'action'];
const METALS = ['gold', 'silver', 'copper'];   // most valuable first
const isOre = type => type in CONFIG.ore;
const emptyLoad = () => ({ copper: 0, silver: 0, gold: 0 });

// ---------------------------------------------------------------- language

// English or Italian, chosen with the EN / IT button at the top and remembered. Each
// piece of text on screen is written in both: tr('English', 'Italiano').
let lang = (() => { try { return localStorage.getItem('goldrush-lang') === 'it' ? 'it' : 'en'; } catch (e) { return 'en'; } })();
const tr = (en, it) => (lang === 'it' ? it : en);
const IT = {
  ore: { copper: 'Rame', silver: 'Argento', gold: 'Oro' },
  buildings: {
    assay:    { label: 'Ufficio del Saggio', text: 'Qui si vende il minerale. Ogni vendita abbassa il prezzo di quel metallo per entrambi. È a prova di esplosione: la dinamite non può colpire un minatore qui.' },
    pick:     { label: 'Fabbro', short: 'Metà delle volte, scavi 2', text: 'Ogni volta che estrai, 50% di probabilità di ottenere 2 minerali invece di 1.' },
    cart:     { label: 'Officina dei Carri', short: 'Trasporta 10 minerali', text: 'Ogni minatore trasporta 10 minerali.' },
    dynamite: { label: 'Polveriera', short: 'Esplosione ogni 5 turni', text: 'Ogni 5 turni, fai esplodere un\u2019area 3×3 vicino a un minatore. I rivali presi nell\u2019esplosione vengono lanciati a 3 caselle, dove scegli tu, e perdono metà del loro minerale.' },
    lamp:     { label: 'Ufficio del Perito', short: 'Vedi il minerale nascosto', text: 'I tuoi minatori vedono un luccichio sul terreno inesplorato che nasconde minerale, fino a 2 caselle di distanza: non quale metallo, solo che c\u2019è qualcosa.' },
    miner:    { label: 'Ufficio Ingaggi', short: 'Assumi una squadra', text: 'Un secondo minatore, la Squadra, ti raggiunge al campo. Costa caro: $20 di paga per round.' },
    action:   { label: 'Orologiaio', short: '4 azioni per minatore', text: '4 azioni per minatore a ogni turno.' },
  },
  events: {
    fever:  { title: 'Febbre dell\u2019Oro', text: 'L\u2019oro si vende al 50% in più.' },
    crash:  { title: 'Crollo dell\u2019Oro', text: 'L\u2019oro si vende al 40% in meno.' },
    silver: { title: 'Corsa all\u2019Argento', text: 'L\u2019argento si vende al 50% in più.' },
    boom:   { title: 'Boom del Rame', text: 'Il rame si vende al 75% in più.' },
    glut:   { title: 'Eccesso di Rame', text: 'Il rame si vende al 40% in meno.' },
    strike: { title: 'Sciopero dei Minatori', text: 'Le paghe raddoppiano.' },
  },
  camps: ['Campo Rosso', 'Campo Blu'],
  players: ['Giocatore 1', 'Giocatore 2'],
  miners: ['Minatore', 'Squadra'],
  where: ['il nord-ovest', 'il nord', 'il nord-est', 'l\u2019ovest', 'il centro', 'l\u2019est', 'il sud-ovest', 'il sud', 'il sud-est'],
};
const oreLabel = k => tr(CONFIG.ore[k].label, IT.ore[k]);
const bLabel = k => tr(CONFIG.buildings[k].label, IT.buildings[k].label);
const bText = k => tr(CONFIG.buildings[k].text, IT.buildings[k].text);
const bShort = k => tr(CONFIG.buildings[k].short, IT.buildings[k].short);
const evTitle = k => tr(CONFIG.events[k].title, IT.events[k].title);
const evText = k => tr(CONFIG.events[k].text, IT.events[k].text);
// "the north-east" in the language shown ("Gold struck in the north-east!" / "Oro trovato a il..." reads
// badly, so the Italian phrases use "nel/nell'/al" via whereIn).
const whereName = w => tr(w, IT.where[RUMOUR_WHERE.indexOf(w)] || w);
const whereIn = w => {
  if (lang !== 'it') return 'in ' + w;
  const it = IT.where[RUMOUR_WHERE.indexOf(w)] || w;
  return it.startsWith('il ') ? (it === 'il centro' ? 'al centro' : 'nel ' + it.slice(3)) : 'nell\u2019' + it.slice(2);
};
function setLang(value) {
  lang = value === 'it' ? 'it' : 'en';
  try { localStorage.setItem('goldrush-lang', lang); } catch (e) { /* private mode */ }
  document.documentElement.lang = lang;
  lobby.key = '';   // rebuild the welcome card in the new language
}
const toggleLang = () => setLang(lang === 'it' ? 'en' : 'it');

// ---------------------------------------------------------------- state

const state = {
  board: [],      // board[r][c] = { type, revealed, uses, owner?, building?, original? }
  players: [],    // { cash, miners: [{ r, c, ore, ap, safe }] }
  current: 0,     // whose turn: 0 or 1
  round: 1,
  selected: 0,    // index of the current player's selected miner
  log: [],
  over: null,     // when the game ends: { winner: 0 | 1 | null, reason }
  spreads: [],    // veins that grow at the end of this round: { r, c, type, from: { r, c } }
  mode: null,     // 'blast' while choosing where to use Dynamite
  event: null,    // the event in play (a key of CONFIG.events), or null
  eventLeft: 0,   // rounds the event still runs, counting this one
  deck: [],       // event cards still to draw
  market: {},     // current price of each metal
  deeds: {},      // deeds[shop] = { owner: 0 | 1 | null, price }
  places: {},     // places[building] = { r, c }
  fx: null,       // animations and sounds for the next redraw (see freshFx)
};

// Online play: who this screen is, and the connection to the other computer.
const net = { role: null, seat: 0, bus: null, conn: null, code: '', id: '', hostId: '', status: '', note: '', started: false, pinger: null, heard: 0, lastState: 0, sendTimer: null, pendingFx: null };

// Effects collected by the rules and played once by render().
function freshFx() {
  return { tiles: {}, floats: [], sounds: [], popups: [], shake: false, cash: null, miners: {} };
}
state.fx = freshFx();
const fx = {
  tile: (r, c, kind) => { state.fx.tiles[r + ',' + c] = kind; },
  // secret: { who, text }: what everyone but player `who` sees instead (they don't know the metal).
  float: (r, c, text, kind, secret) => { state.fx.floats.push(secret ? { r, c, text, kind, secret } : { r, c, text, kind }); },
  sound: name => { state.fx.sounds.push(name); },
  // Animates player i's miner k on the next redraw: 'walk' or 'dig'.
  miner: (i, k, kind) => { state.fx.miners[i + '-' + k] = kind; },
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
const SHOP_PAIRS = [['action', 'miner'], ['pick', 'lamp'], ['cart', 'dynamite']];
function placeBuildings() {
  const N = CONFIG.boardSize;
  const mid = Math.floor(N / 2);
  const mirror = ({ r, c }) => ({ r: N - 1 - r, c: N - 1 - c });
  const fromCamp = ({ r, c }) => Math.min(r + c, 2 * (N - 1) - r - c);
  const near = (a, b) => Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1;
  // No 4×4 block of tiles may hold more than 2 shops (CONFIG.shopCrowd), so they stay spread out.
  const crowded = spots => {
    const k = CONFIG.shopCrowd.size;
    for (let r0 = 0; r0 + k <= N; r0++) for (let c0 = 0; c0 + k <= N; c0++) {
      if (spots.filter(s => s.r >= r0 && s.r < r0 + k && s.c >= c0 && s.c < c0 + k).length > CONFIG.shopCrowd.max) return true;
    }
    return false;
  };
  for (;;) {
    const taken = [{ r: mid, c: mid }];
    const places = { assay: { r: mid, c: mid } };
    const shops = [];   // the shop spots so far (the Assay Office does not count as a shop)
    let ok = true;
    for (const pair of shuffle(SHOP_PAIRS.map(p => [...p]))) {
      let spot = null;
      for (let tries = 0; tries < 200 && !spot; tries++) {
        // Never on the outer edge of the board.
        const p = { r: 1 + Math.floor(Math.random() * (N - 2)), c: 1 + Math.floor(Math.random() * (N - 2)) };
        const q = mirror(p);
        if (p.r === q.r && p.c === q.c) continue;
        if (fromCamp(p) < CONFIG.shopMinDistance || near(p, q)) continue;
        if (taken.some(t => near(t, p) || near(t, q))) continue;
        if (crowded([...shops, p, q])) continue;
        spot = p;
      }
      if (!spot) { ok = false; break; }
      const [a, b] = shuffle(pair);
      places[a] = spot;
      places[b] = mirror(spot);
      taken.push(spot, mirror(spot));
      shops.push(spot, mirror(spot));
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

  // Ore is less likely right around the Assay Office (CONFIG.assayCalm): each tile there is
  // picked for ore with a lower weight, so the rich ground is out on the mountain.
  const weight = s => nearAssay(s) ? CONFIG.assayCalm.factor : 1;
  const pickSlot = ok => {
    const pool = slots.filter(ok);
    let x = Math.random() * pool.reduce((sum, s) => sum + weight(s), 0);
    const s = pool.find(s => (x -= weight(s)) < 0) || pool[pool.length - 1];
    slots.splice(slots.indexOf(s), 1);
    return s;
  };
  // Gold goes first, and only far enough from both camps; then the other ore anywhere.
  const far = ({ r, c }) => r + c >= CONFIG.goldMinDistance && (2 * (N - 1) - r - c) >= CONFIG.goldMinDistance;
  for (const type of ['gold', 'silver', 'copper']) {
    while (bag.includes(type)) {
      const s = pickSlot(type === 'gold' ? far : () => true);
      setPair(s.r, s.c, type);
      take(type);
    }
  }
  shuffle(bag);
  for (const s of slots) setPair(s.r, s.c, bag.pop());
  return board;
}

const newMiner = (start, ap) => ({ r: start.r, c: start.c, ore: emptyLoad(), ap });

// The names for a new game on this computer: yours, and the computer's or Player 2's.
// An empty name shows as "Player 1" / "Giocatore 1" in whichever language is on.
const localNames = () => [settings.name || '', settings.vsComputer ? 'Computer' : (settings.name2 || '')];

function newGame(names = localNames()) {
  state.names = names.map(cleanName);
  state.places = placeBuildings();
  state.board = generateBoard();
  state.players = CONFIG.players.map(p => ({ cash: CONFIG.startCash, recharge: 0, miners: [newMiner(p.start, CONFIG.actions)] }));
  state.current = 0;
  state.round = 1;
  state.selected = 0;
  state.log = [];
  state.over = null;
  state.mode = null;
  ui.popup = null;
  ui.popupQueue = [];
  state.turnNo = (state.turnNo || 0) + 1;   // stops any pending automatic turn end
  state.event = null;
  state.eventLeft = 0;
  state.eventGap = between(CONFIG.eventBreak);   // rounds until the first event
  state.known = [{}, {}];                        // what each player saw on the tiles they've been to
  state.rumour = null;                           // { r, c, where, left, planted } while a rumour runs
  state.rumourGap = between(CONFIG.rumour.gap);  // rounds until the first rumour
  state.deck = [];
  state.market = Object.fromEntries(Object.entries(CONFIG.ore).map(([k, o]) => [k, o.price]));
  state.deeds = Object.fromEntries(SHOPS.map(k => [k, { owner: null, price: CONFIG.buildings[k].price }]));
  state.fx = freshFx();
  if (bot.timer) { clearTimeout(bot.timer); bot.timer = null; }
  chooseSpreads();
  addLog(`Round 1. ${playerName(0)} goes first.`);
  fx.sound('start');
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
const stored = key => { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } };
const store = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* private mode */ } };

// Names are letters, numbers, spaces and a little punctuation, at most 16 characters,
// so a name can never carry markup (names also arrive from the other computer online).
const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);

const settings = {
  vsComputer: stored('goldrush-vs') === 'computer',
  name: cleanName(stored('goldrush-name')),     // the person at this computer
  name2: cleanName(stored('goldrush-name2')),   // Player 2 on the same computer
  joinCode: '',
};

const minerName = (i, k) => (CONFIG.players[i].miners[k] ? tr(CONFIG.players[i].miners[k], IT.miners[k]) : tr(`Miner ${k + 1}`, `Minatore ${k + 1}`));
const playerName = i => (state.names && state.names[i]) || ((i === 1 && settings.vsComputer && !net.role) ? 'Computer' : tr(CONFIG.players[i].name, IT.players[i]));
const isBotTurn = () => settings.vsComputer && !net.role && state.current === 1 && !state.over;
// Whether the person at this screen may play right now (always, on a shared screen, except
// while the computer plays; online, only on their own turn).
const myTurn = () => !state.over && !isBotTurn() && (!net.role || (!!net.conn && state.current === net.seat));
// Whether player i is the person at this screen.
const isMe = i => net.role ? i === net.seat : !(settings.vsComputer && i === 1);

const owns = (i, shop) => state.deeds[shop] && state.deeds[shop].owner === i;
const deedsOwned = i => SHOPS.filter(k => owns(i, k)).length;
const currentEvent = () => CONFIG.events[state.event] || {};

const capacity = i => owns(i, 'cart') ? CONFIG.carry.withCart : CONFIG.carry.base;
const perMine = i => owns(i, 'pick') ? 2 : 1;   // the most one Mine can bring up (the Pick's 2 comes only half the time)
const actionsFor = i => owns(i, 'action') ? CONFIG.extraActions : CONFIG.actions;
const carried = miner => miner.ore.copper + miner.ore.silver + miner.ore.gold;
const wages = player => player.miners.reduce((sum, m) => sum + (m.extra ? CONFIG.crewWage : CONFIG.wagePerMiner), 0) * (currentEvent().wageFactor || 1);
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

// How many times a vein can be mined before it runs dry: fewer close to the camps.
function veinCapacity(r, c) {
  const N = CONFIG.boardSize;
  return Math.min(r + c, 2 * (N - 1) - r - c) <= CONFIG.nearCamp ? CONFIG.veinUsesNearCamp : CONFIG.veinUses;
}

// The Prospector's Lamp: its owner sees which face-down tiles near their miners hide ore.
function lampSees(i, r, c) {
  const tile = state.board[r][c];
  if (tile.revealed || !isOre(tile.type) || !owns(i, 'lamp')) return false;
  return state.players[i].miners.some(m => Math.abs(m.r - r) + Math.abs(m.c - c) <= CONFIG.lampRange);
}
// Whose lamp this screen shows: online, its own player's; against the computer, the person's;
// on a shared screen, whoever's turn it is.
const viewer = () => (net.role ? net.seat : settings.vsComputer ? 0 : state.current);

// What each player knows: a vein's metal shows only to players who have been on that tile
// (stood on it or dug it open). Everyone else sees an unknown vein.
function know(i, r, c) {
  if (!state.known) state.known = [{}, {}];
  state.known[i][r + ',' + c] = state.board[r][c].type;
}
const knows = (i, r, c) => !!state.known && state.known[i][r + ',' + c] === state.board[r][c].type;
// The tile's type as player i sees it: 'unknown' for a vein they haven't been to.
const seenType = (tile, r, c, i = viewer()) => (tile.revealed && isOre(tile.type) && !knows(i, r, c) ? 'unknown' : tile.type);
// Whether this screen may see what player i's miners carry (its own, or a shared screen's player).
const seesLoad = i => i === viewer();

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
  know(state.current, r, c);
  fx.miner(state.current, state.selected, 'walk');
  fx.sound('step');
}

function dig(r, c) {
  const tile = state.board[r][c];
  const m = selectedMiner();
  const who = playerName(state.current);
  m.ap--;
  fx.tile(r, c, 'flip');
  fx.miner(state.current, state.selected, 'dig');
  know(state.current, r, c);

  if (tile.revealed && tile.type === 'stone') {
    tile.type = 'dirt';
    know(state.current, r, c);
    fx.sound('clank');
    addLog(`${who} broke through the stone.`);
    return;
  }

  tile.revealed = true;
  know(state.current, r, c);
  if (tile.type === 'stone') {
    fx.sound('clank');
    addLog(`${who} hit stone. Dig again to clear it.`);
  } else if (isOre(tile.type)) {
    fx.sound('dig');
    fx.sound('strike');
    fx.float(r, c, `${CONFIG.ore[tile.type].label}!`, tile.type, { who: state.current, text: 'Ore!' });
    addLog(`${who} struck ${tile.type}!`);
  } else {
    fx.sound('dig');
  }
}

function mine() {
  const amount = mineAmount() > 1 && Math.random() >= CONFIG.pickDouble ? 1 : mineAmount();   // the Pick: 2 only half the time
  if (!amount) return;
  const m = selectedMiner();
  const tile = tileAt(m);
  const metal = tile.type;
  m.ore[metal] += amount;
  tile.uses++;
  m.ap--;
  fx.miner(state.current, state.selected, 'dig');
  fx.sound('mine');
  fx.float(m.r, m.c, `+${amount} ${metal}`, metal, { who: state.current, text: `+${amount} ore` });
  if (tile.uses >= veinCapacity(m.r, m.c)) {
    tile.type = 'dirt';
    tile.uses = 0;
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
  if (deal.shop === 'cart' && from !== null) {
    // Without the cart, the old owner's miners can carry only 4 again: each keeps 4 random ore.
    for (const x of state.players[from].miners) {
      if (carried(x) <= CONFIG.carry.base) continue;
      const bag = shuffle(METALS.flatMap(t => Array(x.ore[t]).fill(t))).slice(0, CONFIG.carry.base);
      x.ore = emptyLoad();
      bag.forEach(t => { x.ore[t]++; });
    }
  }
  // Tell everyone what the new owner can now do.
  showPopup({ kind: 'shop', shop: deal.shop, buyer: state.current, from });
  // A 4th shop wins at the start of the buyer's next turn: warn the rival while they can still act.
  if (deedsOwned(state.current) >= CONFIG.deedsToWin) showPopup({ kind: 'warn', player: state.current });
  const m = selectedMiner();
  fx.sound('deed');
  fx.tile(m.r, m.c, 'grow');
  fx.float(m.r, m.c, 'SOLD!', 'cash');
  state.fx.cash = state.current;
  addLog(from === null
    ? `${playerName(state.current)} bought the ${CONFIG.buildings[deal.shop].label} for $${deal.cost}.`
    : `${playerName(state.current)} bought out the ${CONFIG.buildings[deal.shop].label} from ${playerName(from)} for $${deal.cost}.`);
}

function selectMiner(key) {
  const i = Number(key);
  if (me().miners[i]) { state.selected = i; state.mode = null; }
}

// ---------------------------------------------------------------- veins

// Within CONFIG.assayCalm.radius steps of the Assay Office, where ore turns up 30% less often.
function nearAssay({ r, c }) { const a = state.places.assay; return Math.max(Math.abs(r - a.r), Math.abs(c - a.c)) <= CONFIG.assayCalm.radius; }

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
          t.revealed && t.type === 'dirt';   // only into open ground: nothing grows out of sight
      });
      if (!options.length) continue;
      const pick = options[Math.floor(Math.random() * options.length)];
      if (nearAssay(pick) && Math.random() >= CONFIG.assayCalm.spread) continue;   // less ore by the Assay Office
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
    [0, 1].forEach(i => { if (knows(i, s.from.r, s.from.c)) know(i, s.r, s.c); });
    target.original = false;   // new veins never spread
    source.hasSpread = true;   // and each original spreads only once
    fx.tile(s.r, s.c, 'grow');
    addLog(`${CONFIG.ore[s.type].label} spread.`);
  }
  state.spreads = [];
}

// ---------------------------------------------------------------- dynamite

// Tiles that can be the centre of a blast: up to blastRange steps from the selected miner.
function blastCentres() {
  const result = {};
  if (!canAct() || !owns(state.current, 'dynamite') || state.players[state.current].recharge > 0) return result;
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
    if (tile.type === 'stone') tile.type = 'dirt';
    know(state.current, y, x);
  }
  const bomber = selectedMiner();
  for (const { m, path } of knockPlan(r, c, (state.aim && state.aim.picks) || {})) {
    // Tumbling across unexplored ground uncovers it, and smashes any stone hidden there.
    for (const s of path) {
      const t = state.board[s.r][s.c];
      if (!t.revealed) { t.revealed = true; if (t.type === 'stone') t.type = 'dirt'; }
      know(1 - state.current, s.r, s.c);
      fx.tile(s.r, s.c, 'reveal');
    }
    if (path.length) { m.r = path[path.length - 1].r; m.c = path[path.length - 1].c; }
    know(1 - state.current, m.r, m.c);
    fx.miner(1 - state.current, state.players[1 - state.current].miners.indexOf(m), 'walk');
    // He drops a random half of his ore (rounded up: a single ore is lost too).
    const lost = Math.ceil(carried(m) / 2);
    if (lost) {
      shuffle(METALS.flatMap(t => Array(m.ore[t]).fill(t))).slice(0, lost).forEach(t => { m.ore[t]--; });
      fx.float(m.r, m.c, `-${lost} ore`, 'boom');
    }
    sentHome++;
  }
  if (sentHome) fx.sound('knock');
  bomber.ap--;
  me().recharge = CONFIG.dynamiteRecharge;   // the fuse needs time to come back
  state.mode = null;
  state.aim = null;
  state.fx.shake = true;
  fx.sound('blast');
  fx.float(r, c, 'BOOM!', 'boom');
  addLog(`BOOM! ${playerName(state.current)} set off dynamite.` +
    (sentHome ? ` ${playerName(rival)}'s miner was knocked back and dropped half his ore.` : ''));
}

// The eight ways a miner can be thrown: the four sides and the four corners.
const DIRS = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];

// The tiles a miner thrown one way (dr, dc) passes, in order, up to blastPush tiles.
// Unexplored ground doesn't stop him. The board's edge, open stone, the other camp
// and other miners do.
function knockPath(m, dr, dc) {
  const N = CONFIG.boardSize;
  const owner = state.players.findIndex(p => p.miners.includes(m));
  const path = [];
  let y = m.r, x = m.c;
  for (let i = 0; i < CONFIG.blastPush; i++) {
    y += dr; x += dc;
    if (y < 0 || x < 0 || y >= N || x >= N) break;
    const t = state.board[y][x];
    if ((t.revealed && t.type === 'stone') || (t.type === 'camp' && t.owner !== owner) || blocked(y, x)) break;
    path.push({ r: y, c: x });
  }
  return path;
}

// Where a miner caught in a blast at (r, c) could be thrown: the ways that carry him the
// full distance (or, if none do, as far as he can go). Each is { dir, path }. The first is
// the usual one: straight away from the centre (away from the blaster if he stood on it).
function knockOptions(m, r, c, bomber) {
  let dr = Math.sign(m.r - r), dc = Math.sign(m.c - c);
  if (!dr && !dc) { dr = Math.sign(r - bomber.r); dc = Math.sign(c - bomber.c); }
  if (!dr && !dc) dr = 1;
  const first = DIRS.findIndex(([y, x]) => y === dr && x === dc);
  const all = DIRS.map((d, k) => ({ dir: k, path: knockPath(m, d[0], d[1]) }));
  const best = Math.max(...all.map(o => o.path.length));
  if (!best) return [];
  return all.filter(o => o.path.length === best).sort((a, b) => (b.dir === first) - (a.dir === first));
}

// Where a blast at (r, c) would throw each rival miner caught in it, using the blaster's
// picks (picks[k] = a direction for rival miner k) where they still work. Worked out one
// miner at a time (so two can't land on the same tile) and then put back: nothing changes.
function knockPlan(r, c, picks = {}) {
  const area = blastArea(r, c).filter(a => !safeGround(state.board[a.r][a.c]));
  const bomber = selectedMiner();
  const plan = [];
  state.players[1 - state.current].miners.forEach((m, k) => {
    if (!area.some(a => a.r === m.r && a.c === m.c)) return;
    const options = knockOptions(m, r, c, bomber);
    const chosen = options.find(o => o.dir === picks[k]) || options[0];
    const path = chosen ? chosen.path : [];
    plan.push({ m, k, from: { r: m.r, c: m.c }, path, options, dir: chosen ? chosen.dir : null });
    if (path.length) { m.r = path[path.length - 1].r; m.c = path[path.length - 1].c; }
  });
  plan.forEach(p => { p.m.r = p.from.r; p.m.c = p.from.c; });
  return plan;
}

// Aiming: the tile picked to blast, if it can still be blasted.
const aimed = () => state.mode === 'blast' && state.aim && blastCentres()[state.aim.r + ',' + state.aim.c] ? state.aim : null;

// While aiming: the other places a caught rival could be thrown to. Tapping one picks it.
function landingChoice(r, c) {
  const a = aimed();
  if (!a) return null;
  for (const p of knockPlan(a.r, a.c, a.picks)) {
    const o = p.options.find(x => x.path.length && x.path[x.path.length - 1].r === r && x.path[x.path.length - 1].c === c);
    if (o) return { k: p.k, dir: o.dir };
  }
  return null;
}

function toggleBlast() {
  state.aim = null;
  if (state.mode === 'blast') state.mode = null;
  else if (Object.keys(blastCentres()).length) state.mode = 'blast';
}

function detonate() {
  const a = aimed();
  if (a) blast(a.r, a.c);
}

// ---------------------------------------------------------------- events

// Draw the top card, reshuffling the whole deck once it runs out.
function drawEvent() {
  if (!state.deck.length) state.deck = shuffle(Object.keys(CONFIG.events));
  return state.deck.pop();
}

// A whole number from range[0] to range[1], inclusive.
const between = ([lo, hi]) => lo + Math.floor(Math.random() * (hi - lo + 1));

// Whether an event starts this round: once the break since the last one has run out.
function eventThisRound() {
  return state.eventGap-- <= 0;   // eventGap quiet rounds first
}

// Start of a round: if nothing is on, an event may start. It pops up for both players.
function startRoundEvents() {
  if (!state.event && eventThisRound()) startEvent(drawEvent());
}

// ---------------------------------------------------------------- rumours

// Where a rumour points: the 3×3 patch around (r, c), named by the part of the board it's in.
const RUMOUR_WHERE = ['the north-west', 'the north', 'the north-east', 'the west', 'the middle', 'the east',
  'the south-west', 'the south', 'the south-east'];
function rumourWhere(r, c) {
  const third = v => (v < CONFIG.boardSize / 3 ? 0 : v < (2 * CONFIG.boardSize) / 3 ? 1 : 2);
  return RUMOUR_WHERE[third(r) * 3 + third(c)];
}
const inRumour = (r, c) => !!state.rumour && Math.abs(r - state.rumour.r) <= 1 && Math.abs(c - state.rumour.c) <= 1;

function startRoundRumour() {
  if (state.rumour || state.rumourGap-- > 0) return;
  startRumour();
}

// Picks a random 3×3 patch (inside the board) with at least minHidden face-down tiles, hides
// gold under a couple of its face-down dirt or stone tiles, and tells everyone roughly where.
// at: { r, c } to choose the patch (for tests). Returns false if nowhere has room.
function startRumour(at) {
  const N = CONFIG.boardSize;
  const hidden = (r, c) => blastArea(r, c).filter(a => !state.board[a.r][a.c].revealed);
  const spots = [];
  for (let r = 1; r < N - 1; r++) {
    for (let c = 1; c < N - 1; c++) {
      if (at && (at.r !== r || at.c !== c)) continue;
      const free = hidden(r, c);
      if (free.length >= CONFIG.rumour.minHidden && free.some(a => ['dirt', 'stone'].includes(state.board[a.r][a.c].type))) spots.push({ r, c });
    }
  }
  if (!spots.length) { state.rumourGap = between(CONFIG.rumour.gap); return false; }
  const { r, c } = spots[Math.floor(Math.random() * spots.length)];
  const planted = [];
  shuffle(hidden(r, c).filter(a => ['dirt', 'stone'].includes(state.board[a.r][a.c].type)))
    .slice(0, CONFIG.rumour.golds).forEach(a => {
      planted.push({ r: a.r, c: a.c, was: state.board[a.r][a.c].type });
      state.board[a.r][a.c] = { type: 'gold', revealed: false, uses: 0 };
    });
  state.rumour = { r, c, where: rumourWhere(r, c), left: CONFIG.rumour.length, planted };
  fx.sound('event');
  addLog(`Rumour: gold struck in ${state.rumour.where}!`);
  showPopup({ kind: 'rumour', where: state.rumour.where, rounds: state.rumour.left });
  return true;
}

// End of a round: the rumour fades. Gold dug up while it ran stays; gold still face-down
// goes back to the dirt or stone it was, so the ground there is ordinary again.
function endRoundRumour() {
  if (state.rumour && --state.rumour.left <= 0) {
    for (const p of state.rumour.planted || []) {
      const t = state.board[p.r][p.c];
      if (!t.revealed && t.type === 'gold') state.board[p.r][p.c] = { type: p.was, revealed: false, uses: 0 };
    }
    state.rumour = null;
    state.rumourGap = between(CONFIG.rumour.gap);
  }
}

function startEvent(key) {
  state.event = key;
  state.eventLeft = between(CONFIG.eventLength);
  fx.sound('event');
  addLog(`Event: ${currentEvent().title}.`);
  showPopup({ kind: 'event', event: key, rounds: state.eventLeft });
}

// ---------------------------------------------------------------- end of turn, round and game

// Text kept in the game (and sent to an online rival) in both languages: f is run with
// each language on in turn, so names and words come out right in each.
function inBoth(f) {
  const was = lang;
  try { lang = 'en'; const en = f(); lang = 'it'; return { en, it: f() }; } finally { lang = was; }
}
// reason: a function giving the text in the language that is on (see inBoth).
function gameOver(winner, reasonFn) {
  const r = inBoth(reasonFn);
  const reason = r.en;
  state.over = { winner, reason, reasonIt: r.it };
  state.mode = null;
  fx.sound('win');
  addLog(winner === null ? `Game over: a draw. ${reason}` : `Game over: ${playerName(winner)} wins! ${reason}`);
}

// Runs after Player 2's turn: veins grow, prices recover, wages are paid.
function endRound() {
  applySpreads();
  endRoundRumour();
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

  if (state.event && --state.eventLeft <= 0) {
    showPopup({ kind: 'eventEnd', event: state.event });
    fx.sound('over');
    addLog(`${currentEvent().title} is over.`);
    state.event = null;
    state.eventGap = between(CONFIG.eventBreak);   // a quiet spell before the next
  }

  if (broke.length === 1) {
    const loser = broke[0];
    gameOver(1 - loser, () => tr(`${playerName(loser)} couldn't pay wages and went bankrupt.`, `${playerName(loser)} non ha potuto pagare le paghe ed è andato in bancarotta.`));
  } else if (broke.length === 2) {
    if (before[0] === before[1]) gameOver(null, () => tr('Both players went bankrupt with the same cash.', 'Entrambi i giocatori sono andati in bancarotta con gli stessi contanti.'));
    else {
      const winner = before[0] > before[1] ? 0 : 1;
      gameOver(winner, () => tr(`Both went bankrupt, but ${playerName(winner)} had more cash before wages.`, `Bancarotta per entrambi, ma ${playerName(winner)} aveva più contanti prima delle paghe.`));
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
    gameOver(winner, () => tr(`The game was called in round ${state.round}, and ${playerName(winner)} owned more shops.`, `La partita è stata chiusa al round ${state.round}, e ${playerName(winner)} aveva più negozi.`));
  } else if (a !== b) {
    const winner = a > b ? 0 : 1;
    gameOver(winner, () => tr(`The game was called in round ${state.round}. Both owned ${d0} shops, and ${playerName(winner)} had more cash.`, `La partita è stata chiusa al round ${state.round}. Entrambi avevano ${d0} negozi, e ${playerName(winner)} aveva più contanti.`));
  } else {
    gameOver(null, () => tr(`The game was called in round ${state.round} with both players level.`, `La partita è stata chiusa al round ${state.round} in perfetta parità.`));
  }
}

// Surrender asks for a second click, so one stray click can't throw a game away.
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
// Giving up: the other player wins at once.
function surrender(seat) {
  if (state.over) return;
  gameOver(1 - seat, () => tr(`${playerName(seat)} surrendered.`, `${playerName(seat)} si è arreso.`));
}
// The person here surrenders: online their own seat, against the computer seat 0,
// on a shared screen whoever's turn it is.
function askSurrender() {
  if (!confirmed('surrender')) return;
  const seat = net.role ? net.seat : settings.vsComputer ? 0 : state.current;
  if (net.role === 'guest') net.conn && net.conn.send({ t: 'act', a: 'surrender' });
  else surrender(seat);
}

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
    startRoundRumour();
  } else {
    fx.sound('turn');
  }
  const i = state.current;
  me().miners.forEach(m => { m.ap = actionsFor(i); });
  state.selected = 0;
  state.mode = null;
  state.aim = null;
  if (me().recharge > 0) me().recharge--;
  state.turnNo = (state.turnNo || 0) + 1;
  addLog(`${playerName(i)}'s turn.`);

  // Still holding enough of the town after the rival's whole turn? That's the game.
  if (deedsOwned(i) >= CONFIG.deedsToWin) {
    gameOver(i, () => tr(`${playerName(i)} held ${deedsOwned(i)} of the ${SHOPS.length} shops for a whole round and wins.`, `${playerName(i)} ha tenuto ${deedsOwned(i)} dei ${SHOPS.length} negozi per un round intero e vince.`));
  }
}

// Clicking the board only plays: what a shop does is shown from the list on the right.
function onTileClick(r, c) {
  if (!myTurn()) return;
  if (net.role === 'guest') { net.conn.send({ t: 'tile', r, c }); return; }
  playTile(r, c);
}

// What a click on a tile does (for the person here, or for the guest, on the host).
function playTile(r, c) {
  if (state.mode === 'blast') {
    // The first tap aims (and shows where rivals would land); tapping one of the faint rings
    // throws that rival there instead; Detonate sets it off.
    const pick = landingChoice(r, c);
    if (pick) state.aim.picks = { ...state.aim.picks, [pick.k]: pick.dir };
    else if (blastCentres()[r + ',' + c]) state.aim = { r, c, picks: {} };
    else { state.mode = null; state.aim = null; }   // clicking elsewhere cancels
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

// Once every miner has used his actions, the turn ends by itself (right after the last action is drawn).
const autoEnd = { timer: null };
function scheduleAutoEnd() {
  if (autoEnd.timer || state.over || isBotTurn() || state.mode || net.role === 'guest') return;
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
  // The Crew's wages are steep: only take him on with a good few rounds of them in the bank.
  const keep = shop => reserve + (shop === 'miner' && p.miners.length < 2 ? CONFIG.crewWage * 8 : 0);
  const want = wantedShop();

  for (let i = 0; i < p.miners.length; i++) {
    state.selected = i;
    const m = p.miners[i];
    if (m.ap <= 0) continue;
    const here = tileAt(m);

    // Buy the shop he's standing in, if there's money to spare.
    const deal = deedHere();
    if (deal && p.cash - deal.cost >= keep(deal.shop)) { buyDeed(); return true; }
    if (canSell()) { sell(); return true; }

    // Dynamite a loaded rival miner in range.
    const centres = blastCentres();
    const loaded = state.players[1 - who].miners.find(o => carried(o) >= 3 && centres[o.r + ',' + o.c] && !safeGround(tileAt(o)));
    if (loaded) { blast(loaded.r, loaded.c); return true; }

    const shopTile = want && buildingAt(want.shop);
    const value = cargoValue(m);
    const full = carried(m) >= capacity(who);
    let goal;
    if (want && p.cash - want.cost >= keep(want.shop)) {
      goal = (r, c) => r === shopTile.r && c === shopTile.c;          // go and buy it
    } else if (carried(m) && (full || p.cash < reserve || (want && p.cash + value - want.cost >= reserve))) {
      goal = (r, c) => state.board[r][c].building === 'assay';        // sell
    } else {
      if (mineAmount()) {
        mine();
        return true;
      }
      const vein = (r, c) => {
        const t = state.board[r][c];
        return ((t.revealed && isOre(t.type)) || lampSees(who, r, c)) && !blocked(r, c);
      };
      const toVein = routeStep(m, vein, who);
      if (carried(m) && (!toVein || toVein.dist > 6)) goal = (r, c) => state.board[r][c].building === 'assay';
      else if (state.rumour && (!toVein || toVein.dist > 4) && routeStep(m, (r, c) => inRumour(r, c) && !state.board[r][c].revealed, who)) {
        goal = (r, c) => inRumour(r, c) && !state.board[r][c].revealed;   // follow the rumour
      }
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


// ---------------------------------------------------------------- sound

// Most sounds are synthesized with the Web Audio API. Digging, breaking stone, mining ore,
// selling and buying a shop use recorded sound effects (sfx/), played as audio elements so
// they work when the game is opened as a file too.
const SAMPLES = {
  dig: { file: 'sfx/dig.wav', vol: 0.8 },        // Free Fantasy Strategy SFX: tile_move_neutral (soft ground)
  clank: { file: 'sfx/stone.wav', vol: 0.8 },    // tile_move_rock (hitting and breaking stone)
  mine: { file: 'sfx/mine-ore.wav', vol: 0.8 },  // tile_move_metal
  sell: { file: 'sfx/sell.wav', vol: 0.7 },      // Cute & Cozy UI Audio: Sell
  deed: { file: 'sfx/purchase.wav', vol: 0.7 },  // Cute & Cozy UI Audio: Purchase
};
const sampleCache = {};
const sampleLast = {};
function playSample(name) {
  const s = SAMPLES[name];
  const now = performance.now();
  if (now - (sampleLast[name] || -1e9) < 250) return;   // never the same clip twice at once
  sampleLast[name] = now;
  const base = sampleCache[name] || (sampleCache[name] = Object.assign(new Audio(s.file), { preload: 'auto' }));
  const a = base.paused ? base : base.cloneNode();   // the same sound twice at once: a second copy
  a.volume = s.vol;
  a.currentTime = 0;
  a.play().catch(() => {});
}
// Load them early, so the first one plays without a delay.
setTimeout(() => Object.keys(SAMPLES).forEach(n => { sampleCache[n] = Object.assign(new Audio(SAMPLES[n].file), { preload: 'auto' }); }), 500);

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
    if (this.muted) return;
    if (SAMPLES[name]) { playSample(name); return; }
    if (!this.context()) return;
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
      case 'event':  this.tone(880, 0, 1.0, { vol: 0.12 }); this.tone(1760, 0, 0.6, { vol: 0.05 }); break;
      case 'turn':   this.tone(660, 0, 0.12, { vol: 0.07 }); break;
      case 'over':   this.tone(1319, 0, 0.25, { vol: 0.1 }); this.tone(988, 0.12, 0.3, { vol: 0.1 }); this.tone(659, 0.24, 0.6, { vol: 0.1 }); break;
      case 'knock':  this.tone(160, 0.25, 0.35, { type: 'triangle', vol: 0.45, to: 50 }); this.noise(0.25, 0.3, { vol: 0.4, freq: 600, to: 100 }); break;
      case 'start':  [392, 523, 659].forEach((f, i) => this.tone(f, i * 0.09, 0.3, { type: 'triangle', vol: 0.14 })); break;
      case 'join':   this.tone(784, 0, 0.15, { type: 'triangle', vol: 0.14 }); this.tone(1175, 0.1, 0.35, { type: 'triangle', vol: 0.14 }); break;
      case 'lose':   [523, 440, 349, 262].forEach((f, i) => this.tone(f, i * 0.18, i === 3 ? 0.9 : 0.3, { type: 'triangle', vol: 0.16 })); break;
      case 'win':    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.16, i === 3 ? 1.0 : 0.3, { type: 'triangle', vol: 0.18 })); break;
    }
  },
};

// Browsers only let a page make sound after a click or key press. Wake the sound up on the
// first one, so sounds that come later from a timer (the computer's moves) or from the
// other computer (online) are heard too.
['pointerdown', 'keydown'].forEach(type => document.addEventListener(type, () => { if (!sound.muted) sound.context(); }, { capture: true }));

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
  lamp: '<path d="M20 2 V7 M15 3 Q20 -1 25 3"/><path d="M13 8 H27 L29 12 H11 Z" fill="#5E4934"/><rect x="12" y="12" width="16" height="18" rx="3" fill="#FFE7A8"/><path d="M20 15 Q24 20 20 26 Q16 20 20 15 Z" fill="#E2552F" stroke-width="1.2"/><path d="M16 30 H24 L26 36 H14 Z" fill="#5E4934"/><path d="M5 17 L9 18 M5 25 L9 24 M35 17 L31 18 M35 25 L31 24" stroke="#C9962B"/>',
  action: '<path d="M11 4 H29 M11 36 H29" stroke-width="2.4"/><path d="M13 4 C13 14 20 16 20 20 C20 24 13 26 13 36 H27 C27 26 20 24 20 20 C20 16 27 14 27 4 Z" fill="#F1E3C3"/><path d="M15 33 Q20 27 25 33 Z M16 9 H24 Q22 14 20 15 Q18 14 16 9 Z" fill="#C9962B" stroke-width="1"/>',
  miner: '<path d="M7 27 Q7 11 20 10 Q33 11 33 27 Z" fill="#D8CFC0"/><path d="M4 27 H36 Q36 31 32 31 H8 Q4 31 4 27 Z" fill="#7A3A22"/><rect x="16" y="13" width="8" height="8" rx="2" fill="#C9962B"/><circle cx="20" cy="17" r="2.2" fill="#FFF3C4"/>',
};
// A shop's picture: the artwork if it loaded, else the line drawing.
const icon = (key, attrs = '') => ART.has(`icon-${key}`)
  ? `<img class="icon-img" src="${artUrl(`icon-${key}`)}" alt="">`
  : `<svg viewBox="0 0 40 40" ${attrs} aria-hidden="true" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON_BODIES[key]}</svg>`;

// Dark ink on light colours, cream on dark ones.
function inkOn(hex) {
  const v = parseInt(hex.slice(1), 16);
  const lum = 0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255);
  return lum > 150 ? INK : '#FFF6EC';
}

// The Assay Office and the shops: a plain block of the building's colour with a big icon,
// standing on the dirt (bare: the dirt is a picture underneath). The price or owner tag
// sits along the bottom, below the icon.
function townArt(tile, bare = false) {
  const key = tile.building;
  const base = bare ? '' : '<rect width="60" height="60" fill="#A97E4E"/><rect width="60" height="60" fill="url(#stipple)"/>';
  const hue = key === 'assay' ? '#F4F2E6' : CONFIG.buildings[key].hue;
  const ink = inkOn(hue);
  return base +
    `<rect x="3" y="3" width="54" height="54" rx="5" fill="${hue}"/>` +
    (ART.has(`icon-${key}`)
      ? `<image href="${artUrl(`icon-${key}`)}" ${key === 'assay' ? 'x="6" y="6" width="48" height="48"' : 'x="7" y="2" width="46" height="42"'} preserveAspectRatio="xMidYMid meet"/>`
      : key === 'assay'
      ? `<svg x="8" y="8" width="44" height="44" viewBox="0 0 40 40" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICON_BODIES[key]}</svg>`
      : `<svg x="11" y="4" width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICON_BODIES[key]}</svg>`);
}

function tileArt(tile, bare = false) {
  if (!tile.revealed) {
    // Unexplored rock, in the dark.
    return '<rect width="60" height="60" fill="#3A2C20"/><rect width="60" height="60" fill="url(#hatch)"/>' +
      `<path d="M9 22 Q16 16 24 21 M36 44 Q44 38 52 43 M40 12 Q46 9 50 13" stroke="${INK}" stroke-opacity=".55" stroke-width="1.2" fill="none"/>`;
  }
  switch (tile.type) {
    case 'town': return townArt(tile, bare);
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
      return (bare ? '' : '<rect width="60" height="60" fill="#EADBB8"/><rect width="60" height="60" fill="url(#stipple)" opacity=".5"/>') +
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

// The Prospector's Lamp's glint: a four-pointed sparkle. It shows that ore is there, not which metal.
function glintArt() {
  const col = '#FFF1C8';
  return `<path d="M30 14 L33 27 L46 30 L33 33 L30 46 L27 33 L14 30 L27 27 Z" fill="${col}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round" class="glint"/>` +
    '<circle cx="30" cy="30" r="2.2" fill="#FFF8E6"/>';
}

function tileLabel(tile) {
  if (!tile.revealed) return tr('face-down', 'coperta');
  if (tile.type === 'camp') return tr(CONFIG.players[tile.owner].camp, IT.camps[tile.owner]);
  if (tile.type === 'town') {
    const d = state.deeds[tile.building];
    if (!d) return bLabel(tile.building);
    return tr(`${bLabel(tile.building)} shop, `, `negozio ${bLabel(tile.building)}, `) +
      (d.owner === null ? tr(`for sale at $${d.price}`, `in vendita a $${d.price}`) : tr(`owned by ${playerName(d.owner)}`, `di ${playerName(d.owner)}`));
  }
  if (isOre(tile.type)) return tr(CONFIG.ore[tile.type].label.toLowerCase() + ' vein', 'vena di ' + oreLabel(tile.type).toLowerCase());
  return tr(tile.type, { dirt: 'terra', stone: 'pietra' }[tile.type] || tile.type);
}

// The colour of ore whose metal this player can't see (a rival's load).
const HIDDEN_ORE = '#BDB29C';

// A miner on the board: the figure, a badge with his number (round for Player 1,
// square for Player 2, so colour isn't the only clue) and a nugget for each ore he
// carries. The selected miner stands on a glowing ring with a marker over his head.
function minerToken(playerIndex, miner, index) {
  const col = CONFIG.players[playerIndex].color;
  const figure = minerFigure(playerIndex, index);
  const nuggets = [];
  for (const type of METALS) {
    for (let n = 0; n < miner.ore[type]; n++) nuggets.push(`<i style="background:${seesLoad(playerIndex) ? CONFIG.ore[type].color : HIDDEN_ORE}"></i>`);
  }
  const mine = playerIndex === state.current && !state.over;
  const tired = mine && miner.ap <= 0;
  const chosen = mine && index === state.selected && myTurn();
  const act = state.fx.miners && state.fx.miners[playerIndex + '-' + index];
  const anim = act === 'walk' || act === 'dig' ? ` act-${act}` : '';
  return `<span class="miner-fig p${playerIndex}${tired ? ' tired' : ''}${chosen ? ' chosen' : ''}${anim}" style="--idle-delay:-${(playerIndex * 2 + index) * 0.7}s" aria-hidden="true">${figure}` +
    (nuggets.length ? `<span class="cargo">${nuggets.join('')}</span>` : '') + '</span>';
}

// A miner's picture: the artwork (on a base in the camp's colour) or the built-in drawing.
function minerFigure(i, k) {
  const art = `miner-${CONFIG.players[i].art}` + (k ? '-2' : '');
  // The animation sheet: six frames side by side (idle, walking, swinging the pick).
  if (ART.has(art + '-sheet')) {
    return `<span class="base" style="--pc:${CONFIG.players[i].color}"></span><span class="sprite" style="background-image:url('${artUrl(art + '-sheet')}')"></span>`;
  }
  return ART.has(art)
    ? `<span class="base" style="--pc:${CONFIG.players[i].color}"></span><img src="${artUrl(art)}" alt="">`
    : drawnMiner(CONFIG.players[i].color, k);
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
const TEXTURES = ['hidden', 'dirt', 'stone', 'copper', 'silver', 'gold'];
const ART_FILES = [
  ...TEXTURES.flatMap(t => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(v => `tile-${t}-${v}`)),
  'tile-hidden', 'tile-dirt', 'tile-stone', 'tile-copper', 'tile-silver', 'tile-gold',
  'camp-red', 'camp-blue', 'miner-red', 'miner-blue', 'miner-red-2', 'miner-blue-2',
  'miner-red-sheet', 'miner-blue-sheet', 'miner-red-2-sheet', 'miner-blue-2-sheet',
  ...['fever', 'crash', 'silver', 'boom', 'glut', 'strike', 'rumour'].map(k => `event-${k}`),
  ...['pick', 'cart', 'dynamite', 'lamp', 'miner', 'action', 'assay'].map(k => `icon-${k}`),
  'lobby-computer', 'lobby-local', 'lobby-online', 'ui-music', 'ui-sound', 'flag-en', 'flag-it',
  'town-assay', 'shop-pick', 'shop-cart', 'shop-dynamite', 'shop-lamp', 'shop-miner', 'shop-action',
];
const ART = new Set();                 // names of the files that loaded
const artUrl = name => `art/${name}.png`;

let artRender = 0;
function loadArt() {
  for (const name of ART_FILES) {
    const img = new Image();
    img.onload = () => {
      ART.add(name);
      clearTimeout(artRender);                  // many pictures arrive at once: redraw once
      artRender = setTimeout(render, 30);
    };
    img.src = artUrl(name);            // a missing file simply never loads
  }
}

// Which art file shows this tile, if the team has supplied it.
function tileArtName(tile, r, c) {
  if (!tile.revealed || TEXTURES.includes(tile.type)) {
    const base = `tile-${tile.revealed ? tile.type : 'hidden'}`;
    const varied = `${base}-${((r * 7 + c * 13) % 9) + 1}`;   // one of nine textures, fixed per square
    return ART.has(varied) ? varied : base;
  }
  if (tile.type === 'camp') return `camp-${CONFIG.players[tile.owner].art}`;
  if (tile.type === 'town') return tile.building === 'assay' ? 'town-assay' : `shop-${tile.building}`;
  return `tile-${tile.type}`;
}

function cargoWords(m) {
  return Object.entries(m.ore).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${tr(k, oreLabel(k).toLowerCase())}`).join(', ');
}
// Floating text is made in English when it happens (and sent as is to an online rival);
// it is put into the viewer's language as it is drawn.
function floatText(t) {
  if (lang !== 'it') return t;
  let m = /^\+(\d+) (copper|silver|gold)$/.exec(t);
  if (m) return `+${m[1]} ${oreLabel(m[2]).toLowerCase()}`;
  if ((m = /^\+(\d+) ore$/.exec(t))) return `+${m[1]} minerale`;
  if ((m = /^-(\d+) ore$/.exec(t))) return `-${m[1]} minerale`;
  const metal = Object.keys(CONFIG.ore).find(k => t === CONFIG.ore[k].label + '!');
  if (metal) return oreLabel(metal) + '!';
  return { 'Ore!': 'Minerale!', 'SOLD!': 'VENDUTO!', 'Ore lost!': 'Minerale perso!' }[t] || t;
}

function renderBoard() {
  const N = CONFIG.boardSize;
  const tgt = myTurn() ? targets() : {};
  const centres = state.mode === 'blast' && myTurn() ? blastCentres() : {};   // aiming shows only to the blaster
  const sel = selectedMiner();
  // Aiming: the area that would blow, and where each rival miner would land.
  const aim = myTurn() ? aimed() : null;
  const inAim = {}, landAt = {}, pathAt = {}, altAt = {};
  if (aim) {
    blastArea(aim.r, aim.c).forEach(a => { if (!safeGround(state.board[a.r][a.c])) inAim[a.r + ',' + a.c] = true; });
    for (const { from, path, options, dir } of knockPlan(aim.r, aim.c, aim.picks)) {
      const end = path.length ? path[path.length - 1] : from;
      landAt[end.r + ',' + end.c] = true;
      path.forEach(s => { pathAt[s.r + ',' + s.c] = true; });
      // The other ways he could go: faint rings to tap.
      options.filter(o => o.dir !== dir).forEach(o => { const e = o.path[o.path.length - 1]; altAt[e.r + ',' + e.c] = true; });
    }
  }
  const rivalColor = CONFIG.players[1 - state.current].color;
  let tiles = '';

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const tile = state.board[r][c];
      const key = r + ',' + c;
      const action = centres[key] ? 'blast' : tgt[key];
      const isSel = sel.r === r && sel.c === c && !state.mode && !state.over;
      let tokens = '';
      const who = [];
      state.players.forEach((p, i) => p.miners.forEach((m, k) => {
        if (m.r === r && m.c === c) {
          tokens += minerToken(i, m, k);
          who.push(tr(`${playerName(i)}'s ${minerName(i, k)} carrying ${carried(m) ? cargoWords(m) : 'nothing'}`,
            `${minerName(i, k)} di ${playerName(i)}, che porta ${carried(m) ? cargoWords(m) : 'niente'}`));
        }
      }));

      const unknownVein = seenType(tile, r, c) === 'unknown';
      let label = unknownVein ? tr('a vein, metal unknown', 'una vena, metallo sconosciuto') : tileLabel(tile);
      if (who.length) label += `, ${who.join(', ')}`;
      if (action === 'move') label += tr(', click to walk here (1 action)', ', clicca per spostarti qui (1 azione)');
      if (action === 'dig') label += tile.revealed ? tr(', click to break the stone (1 action)', ', clicca per spaccare la pietra (1 azione)') : tr(', click to dig and explore (1 action)', ', clicca per scavare ed esplorare (1 azione)');
      if (action === 'blast') label += aim ? tr(', click to aim here instead', ', clicca per mirare qui') : tr(', click to aim the dynamite here', ', clicca per mirare la dinamite qui');
      if (landAt[key]) label += tr(', a rival miner would land here', ', un minatore rivale atterrerebbe qui');
      else if (altAt[key]) label += tr(', click to throw a rival miner here instead', ', clicca per lanciare qui un minatore rivale');
      if (lampSees(viewer(), r, c)) label += tr(', your lamp shows ore here', ', la tua lampada mostra minerale qui');
      if (inRumour(r, c)) label += tr(', rumoured gold nearby', ', si dice che ci sia oro qui vicino');

      const effect = state.fx.tiles[key];
      const deed = tile.type === 'town' ? state.deeds[tile.building] : null;
      const ownerClass = deed && deed.owner !== null ? ` owned-${deed.owner}` : '';
      const classes = ['tile', action ? 't-' + action : '', tile.revealed ? '' : 'hid', isSel ? 'sel' : '', effect ? 'fx-' + effect : '', tile.type === 'town' ? 'town' : '', safeGround(tile) ? 'safe' : '', inAim[key] ? 'aimed' : '', pathAt[key] ? 'knock-path' : '', unknownVein ? 'unknown-vein' : ''].join(' ') + ownerClass;
      const uses = isOre(tile.type) && tile.revealed && tile.uses > 0
        ? `<span class="uses">${tile.uses}/${veinCapacity(r, c)}</span>` : '';
      const extras = lampSees(viewer(), r, c) ? glintArt() : '';   // veins about to spread aren't marked

      // A vein this player hasn't been to is drawn as a grey vein with a question mark.
      const shown = unknownVein ? { ...tile, type: 'copper' } : tile;
      const artName = tileArtName(shown, r, c);
      // Camps and buildings without their own picture stand on the dirt texture.
      const campGround = (tile.type === 'camp' || tile.type === 'town') && !ART.has(artName) && tileArtName({ revealed: true, type: 'dirt' }, r, c);
      const tentGround = tile.type === 'camp' && ART.has(artName) && tileArtName({ revealed: true, type: 'dirt' }, r, c);
      const picture = tentGround && ART.has(tentGround)
        ? `<img class="tile-img camp-ground" src="${artUrl(tentGround)}" alt=""><img class="tile-img tent" src="${artUrl(artName)}" alt=""><svg viewBox="0 0 60 60" aria-hidden="true">${extras}</svg>`
        : campGround && ART.has(campGround)
        ? `<img class="tile-img camp-ground" src="${artUrl(campGround)}" alt=""><svg viewBox="0 0 60 60" aria-hidden="true">${tileArt(tile, true)}${extras}</svg>`
        : ART.has(artName)
        ? `<img class="tile-img" src="${artUrl(artName)}" alt=""><svg viewBox="0 0 60 60" aria-hidden="true">${extras}` +
          (deed && deed.owner !== null   // the owner's flag over the artist's shop
            ? `<path d="M30 11 V2" stroke="${INK}" stroke-width="1.4"/><path d="M30 2 L44 5 L30 8 Z" fill="${CONFIG.players[deed.owner].color}" stroke="${INK}" stroke-width="1"/>`
            : '') + '</svg>'
        : `<svg viewBox="0 0 60 60" aria-hidden="true">${tileArt(shown)}${extras}</svg>`;

      // Walk: a small dot. Dig: a small ring.
      const hint = action === 'move' || action === 'dig' ? '<span class="t-icon"></span>' : '';

      // Shops carry a tag on top, above any outline: the owner, or the price if for sale.
      const tag = deed
        ? (deed.owner !== null
          ? `<span class="owner-tag owned-price" style="--pc:${CONFIG.players[deed.owner].color}">$${buyoutPrice(deed.price)}</span>`
          : `<span class="owner-tag for-sale">$${deed.price}</span>`)
        : '';
      const count = who.length;

      tiles += `<button class="${classes}" data-r="${r}" data-c="${c}" aria-label="${label}">` +
        `${picture}${unknownVein ? '<span class="vein-q">?</span>' : ''}${uses}${hint}${tag}` +
        (landAt[key] ? `<span class="land" style="--pc:${rivalColor}"></span>` : altAt[key] ? `<span class="land alt" style="--pc:${rivalColor}"></span>` : '') +
        (tokens ? `<span class="miners${count > 1 ? ' stacked' : ''}">${tokens}</span>` : '') + '</button>';
    }
  }

  // Floating text ("+2 gold", "+$90", "BOOM!") rises from the tile where it happened.
  // Its position is worked out in CSS from the tile size.
  // A rival's find shows only as "ore": this player doesn't know the metal.
  const floats = state.fx.floats.map(f => {
    const hide = f.secret && f.secret.who !== viewer();
    return `<span class="float float-${hide ? 'ore' : f.kind}" style="--r:${f.r}; --c:${f.c}">${floatText(hide ? f.secret.text : f.text)}</span>`;
  }).join('');

  document.getElementById('board-wrap').innerHTML = `
    <div class="board-frame${state.fx.shake ? ' fx-shake' : ''}">
      <div id="board" class="board${state.mode === 'blast' && myTurn() ? ' blasting' : ''}">${tiles}</div>
      ${state.rumour ? `<div class="rumour-zone" style="--r:${state.rumour.r - 1}; --c:${state.rumour.c - 1}" aria-hidden="true"></div>` : ''}
      <div class="floats" aria-hidden="true">${floats}</div>
      ${detonatePop()}
    </div>`;
}

// Once a blast is aimed, Detonate sits on the board, just below the area (above it near
// the bottom edge), so it's right where you're looking.
function detonatePop() {
  const a = myTurn() ? aimed() : null;
  if (!a) return '';
  const below = a.r + 2 < CONFIG.boardSize;
  return `<div class="detonate-pop${below ? '' : ' above'}" style="--r:${below ? a.r + 2 : a.r - 1}; --c:${a.c}">
      <button class="btn danger detonate-btn" data-action="detonate">${tr('Detonate!', 'Detona!')}</button>
    </div>`;
}

// While choosing a blast, light up the 3×3 area under the pointer or keyboard focus.
function previewBlast(e) {
  if (state.mode !== 'blast') return;
  document.querySelectorAll('.tile.in-blast').forEach(t => t.classList.remove('in-blast'));
  if (aimed()) return;   // once placed, the aim stays put: it doesn't follow the pointer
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
  const open = seesLoad(i);   // a rival's load shows how much he carries, not which metals
  const slots = [];
  for (const type of METALS) for (let n = 0; n < m.ore[type]; n++) slots.push(`<i style="background:${open ? CONFIG.ore[type].color : HIDDEN_ORE}"></i>`);
  while (slots.length < cap) slots.push('<i></i>');
  const parts = !open ? (carried(m) ? [`<span class="ore-count"><i style="background:${HIDDEN_ORE}"></i>${carried(m)} ${tr('ore', 'minerali')}</span>`] : [])
    : METALS.filter(t => m.ore[t] > 0)
      .map(t => `<span class="ore-count"><i style="background:${CONFIG.ore[t].color}"></i>${m.ore[t]} ${tr(t, oreLabel(t).toLowerCase())}</span>`);
  const what = parts.length ? parts.join('') : `<span class="muted">${tr('empty', 'vuoto')}</span>`;
  const worth = carried(m) && open ? `<b class="worth">$${cargoValue(m)}</b>` : '';
  const ap = active
    ? `<span class="ap" aria-label="${tr(`${m.ap} actions left`, `${m.ap} azioni rimaste`)}">${'●'.repeat(Math.max(0, m.ap))}${'○'.repeat(Math.max(0, actionsFor(i) - m.ap))}</span>` : '';
  const chosen = active && k === state.selected && myTurn();
  return `<div class="miner-row${chosen ? ' chosen' : ''}">
      <span class="portrait">${minerFigure(i, k)}</span>
      <div class="miner-info">
        <div class="miner-line"><b class="miner-name">${minerName(i, k)}</b>${ap}</div>
        <div class="load-bar" aria-label="${tr(`Carrying ${carried(m)} of ${cap}`, `Porta ${carried(m)} su ${cap}`)}">${slots.join('')}</div>
        <div class="miner-line small">${what}${worth}</div>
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
          <h2 style="color:${info.color}">${playerName(i)}</h2>
          ${!active ? `<span class="waiting">${tr('Waiting', 'In attesa')}</span>`
            : (i === 1 && settings.vsComputer && !net.role) ? `<span class="stamp">${tr('Its turn', 'Suo turno')}</span>`
            : isMe(i) ? `<span class="stamp">${tr('Your turn', 'Tuo turno')}</span>` : `<span class="stamp">${tr('Their turn', 'Suo turno')}</span>`}
        </div>
        <div class="money-row">
          <div class="cash${state.fx.cash === i ? ' fx-pop' : ''}">$${p.cash.toLocaleString()}</div>
          <div class="deeds" aria-label="${tr(`Owns ${owned.length} shops; ${CONFIG.deedsToWin} to win`, `Possiede ${owned.length} negozi; ne servono ${CONFIG.deedsToWin} per vincere`)}">
            <span class="deeds-label">${tr('Shops', 'Negozi')}</span>
            <span class="deed-marks">${marks}</span>
          </div>
        </div>
        ${owns(i, 'dynamite') ? `<div class="powder${p.recharge > 0 ? '' : ' ready'}" style="--hue:${CONFIG.buildings.dynamite.hue}">` +
          `<span class="powder-icon">${icon('dynamite', 'stroke="#FFF6EC" stroke-width="2.4"')}</span>` +
          `${p.recharge > 0 ? tr(`Blast in ${p.recharge}`, `Esplosione tra ${p.recharge}`) : tr('Blast ready', 'Esplosione pronta')}</div>` : ''}
        <div class="miner-rows">${p.miners.map((m, k) => minerRow(i, m, k, active)).join('')}</div>
        <p class="wages muted small">${tr('Wages', 'Paghe')} −$${wages(p)}<span class="wide-only">${tr(' a round', ' per round')}</span>${currentEvent().wageFactor ? `<span class="wide-only">${tr(' (strike!)', ' (sciopero!)')}</span>` : ''}</p>
      </section>`;
  }).join('');
}

function renderSide() {
  const info = CONFIG.players[state.current];
  const p = me();
  const m = selectedMiner();
  const locked = !myTurn();   // the computer or the other player is playing: the controls here are off
  const here = tileAt(m);
  const amount = locked ? 0 : mineAmount();
  const sellable = !locked && canSell();
  const deal = locked ? null : deedHere();
  const name = minerName(state.current, state.selected);
  const hasPowder = owns(state.current, 'dynamite');
  const canBlast = !locked && Object.keys(blastCentres()).length > 0;

  const tabs = p.miners.length > 1 ? `<div class="miner-tabs">${p.miners.map((x, k) =>
    `<button class="btn tab${k === state.selected ? ' on' : ''}" data-action="select" data-key="${k}" ${locked || state.over ? 'disabled' : ''}>${minerName(state.current, k)} <span class="ap">${'●'.repeat(Math.max(0, x.ap))}${'○'.repeat(Math.max(0, actionsFor(state.current) - x.ap))}</span></button>`).join('')}</div>` : '';
  const pips = Array.from({ length: actionsFor(state.current) }, (_, k) =>
    `<span class="pip${k < m.ap ? ' on' : ''}"></span>`).join('');

  // The Buy button only appears while the miner stands on a shop he could buy.
  const onShop = !locked && !state.over && here.type === 'town' && deedCost(here.building) !== null;
  const deedLabel = deal
    ? (state.deeds[deal.shop].owner === null ? tr(`Buy ${CONFIG.buildings[deal.shop].label} $${deal.cost}`, `Compra ${bLabel(deal.shop)} $${deal.cost}`) : tr(`Buy out $${deal.cost}`, `Rileva $${deal.cost}`))
    : tr(`Need $${onShop ? deedCost(here.building) : ''}`, `Servono $${onShop ? deedCost(here.building) : ''}`);
  const buttons = [
    `<button class="btn${amount ? ' ready' : ''}" data-action="mine" ${amount ? '' : 'disabled'}>${amount ? tr(`Mine +${amount > 1 ? '1–2' : amount}`, `Estrai +${amount > 1 ? '1–2' : amount}`) : tr('Mine', 'Estrai')}</button>`,
    `<button class="btn${sellable ? ' ready' : ''}" data-action="sell" ${sellable ? '' : 'disabled'}>${sellable ? tr(`Sell $${cargoValue(m)}`, `Vendi $${cargoValue(m)}`) : tr('Sell', 'Vendi')}</button>`,
    onShop
      ? `<button class="btn${deal ? ' ready' : ''}" data-action="deed" ${deal ? '' : 'disabled'}>${deedLabel}</button>`
      : '',
  ];
  if (hasPowder) buttons.push(`<button class="btn${state.mode === 'blast' ? ' danger' : ''}" data-action="blast" ${canBlast || state.mode ? '' : 'disabled'}>${state.mode === 'blast' ? tr('Cancel blast', 'Annulla') : me().recharge > 0 ? tr(`Blast in ${me().recharge}`, `Esplosione tra ${me().recharge}`) : tr('Blast', 'Esplosione')}</button>`);
  // If only the other player has the Dynamite, keep its row as an invisible placeholder,
  // so the panel is the same height on both players' turns.
  else if (SHOPS.includes('dynamite') && state.deeds.dynamite.owner !== null) buttons.push(`<button class="btn placeholder-btn" tabindex="-1" aria-hidden="true" disabled>${tr('Blast', 'Esplosione')}</button>`);
  // Whose turn it is shows in the card's corner, in place of the action pips, so nothing below moves.
  const waiting = locked && !state.over
    ? `<span class="thinking" style="--pc:${info.color}">${tr(`${playerName(state.current)}’s turn`, `Turno di ${playerName(state.current)}`)}</span>` : '';
  buttons.push(`<button class="btn primary end-btn" data-action="end" ${state.over || locked ? 'disabled' : ''}>${tr('Abandon turn', 'Passa il turno')}</button>`);
  // Surrender works on any turn (it is your own game to give up), after a second click.
  const sure = confirmFor.key === 'surrender';
  buttons.push(`<button class="btn small-btn surrender-btn${sure ? ' danger' : ''}" data-action="surrender" ${state.over ? 'disabled' : ''}>${sure ? tr('Sure? Click again', 'Sicuro? Clicca ancora') : tr('Surrender', 'Arrenditi')}</button>`);

  document.getElementById('side').innerHTML = `
    <section class="card">
      <div class="card-head">
        <h2 style="color:${info.color}">${name}</h2>
        ${waiting || `<div class="pips" aria-label="${tr(`${m.ap} actions left for this miner`, `${m.ap} azioni rimaste a questo minatore`)}">${pips}</div>`}
      </div>
      ${tabs}
      <div class="actions">${buttons.join('')}</div>
    </section>`;
}

// Engraved pictures for the event popups, drawn in ink on the card's tinted panel.
const EVENT_ICONS = (() => {
  const svg = body => `<svg viewBox="0 0 80 56" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return {
    fever: svg('<path d="M24 40 l8 -16 l14 -4 l12 10 l-4 14 l-18 4 z" fill="#F2C14E"/><path d="M32 24 l6 10 l20 -4 M38 34 l-2 10"/><path d="M62 10 v8 M58 14 h8 M16 14 v6 M13 17 h6" stroke="#FFF3C4" stroke-width="2"/>'),
    glut: svg('<path d="M16 42 h22 l4 -8 h-22 z M38 42 h22 l4 -8 h-22 z M27 34 h22 l4 -8 h-22 z" fill="#E08A4F"/><path d="M12 46 H68"/>'),
    silver: svg('<ellipse cx="30" cy="38" rx="14" ry="6" fill="#D3DAE0"/><path d="M16 38 v-6 a14 6 0 0 1 28 0 v6" fill="#D3DAE0"/><ellipse cx="30" cy="32" rx="14" ry="6" fill="#E8EDF1"/><ellipse cx="52" cy="30" rx="11" ry="11" fill="#E8EDF1"/><text x="52" y="35" font-size="13" text-anchor="middle" fill="' + INK + '" stroke="none" font-family="Georgia">$</text>'),
    strike: svg('<path d="M40 50 V22" stroke-width="3" stroke="#7A4E28"/><rect x="18" y="6" width="44" height="18" fill="#F1E3C3"/><text x="40" y="20" font-size="11" text-anchor="middle" fill="' + INK + '" stroke="none" font-family="Georgia" font-weight="700">STRIKE</text>'),
    // A rumour: a scrap of map, a dashed trail and an X over a gold nugget.
    rumour: svg('<path d="M12 10 L36 6 L48 10 L70 6 L68 46 L46 50 L34 46 L10 50 Z" fill="#F1E3C3"/><path d="M36 6 L34 46 M48 10 L46 50" stroke-opacity=".35"/><path d="M18 40 Q26 30 34 34 T52 22" stroke-dasharray="3 3"/><path d="M55 14 l8 8 M63 14 l-8 8" stroke="#A8321E" stroke-width="2.6"/><path d="M53 30 l6 -3 l5 3 l-2 5 l-6 1 z" fill="#F2C14E"/>'),
  };
})();
// A boom and a crash share the engraving of their metal; the card's tint tells them apart.
EVENT_ICONS.crash = EVENT_ICONS.fever;
EVENT_ICONS.boom = EVENT_ICONS.glut;
// An event's picture: the artwork if it loaded, else the engraving.
const eventIcon = key => (ART.has(`event-${key}`) ? `<img class="event-img" src="${artUrl(`event-${key}`)}" alt="">` : EVENT_ICONS[key] || '');

// The event in play, in a banner across the top of the screen: what it does and how
// many rounds are left. Nothing shows between events.
function renderEventBanner() {
  const el = document.getElementById('event-banner');
  if (!el) return;
  if (state.over || (!state.event && !state.rumour)) { el.innerHTML = ''; return; }
  const rounds = n => `${n}<span class="wide-only"> ${tr(`round${n === 1 ? '' : 's'}`, 'round')}</span>`;
  let html = '';
  if (state.event) {
    const ev = currentEvent();
    html += `<div class="event-banner" style="--tint:${ev.tint}" role="status">
      <span class="event-banner-icon">${eventIcon(state.event)}</span>
      <span class="event-banner-text"><b>${evTitle(state.event)}</b> ${evText(state.event)}</span>
      <span class="event-banner-left">${rounds(state.eventLeft)}</span>
    </div>`;
  }
  if (state.rumour) {
    html += `<div class="event-banner rumour-banner" style="--tint:#B8862B" role="status">
      <span class="event-banner-icon">${eventIcon('rumour')}</span>
      <span class="event-banner-text"><b>${tr(`Gold in ${state.rumour.where}?`, `Oro ${whereIn(state.rumour.where)}?`)}</b></span>
      <span class="event-banner-left">${rounds(state.rumour.left)}</span>
    </div>`;
  }
  el.innerHTML = html;
}

// A card in the right-hand column: what the Assay Office pays for one ore of each metal,
// with an arrow when the price has moved, and the event in play below.
function renderPrices() {
  const rows = Object.entries(CONFIG.ore).map(([type, o]) => {
    const now = salePrice(type);
    const dir = now === o.price ? '' : `<small class="${now < o.price ? 'down' : 'up'}">${now < o.price ? '▼' : '▲'}</small>`;
    return `<div class="price-row"><i class="nugget" style="background:${o.color}"></i>` +
      `<span class="price-name">${oreLabel(type)}</span><b class="price-now">$${now} ${dir}</b></div>`;
  }).join('');
  document.getElementById('prices').innerHTML = `
    <section class="card prices-card">
      <span class="pin" aria-hidden="true"></span>
      <h2>${tr('Ore prices', 'Prezzi')}</h2>
      <div class="price-rows">${rows}</div>
    </section>`;
}

// The shops: what each gives, and who owns it or what it costs. Each sits in a groove like
// a switch: unowned it fills the groove; bought, it slides into the owner's half (Player 1
// left, Player 2 right). The rows are kept between renders so the slide animates.
function renderTown() {
  const el = document.getElementById('shop');
  const key = lang + '|' + state.names + '|' + ART.size;   // rebuilt when the pictures arrive
  if (el.dataset.key !== key || el.children.length !== SHOPS.length) {
    el.dataset.key = key;
    el.innerHTML = SHOPS.map(shop => {
      const b = CONFIG.buildings[shop], ink = inkOn(b.hue);
      return `<div class="shop-slot"><div data-shop="${shop}" data-action="info" data-key="${shop}" role="button" tabindex="0" class="shop-item" style="--hue:${b.hue}; --on:${ink}">
        <span class="shop-swatch">${icon(shop, `stroke="${ink}" stroke-width="2.4"`)}</span>
        <div class="shop-text"><b>${bLabel(shop)}</b></div>
        <div class="shop-status"></div>
      </div></div>`;
    }).join('');
  }
  // Owned shops first, dearest buy-out first; then the rest in their usual order.
  const rank = SHOPS.map((shop, k) => ({ shop, k, d: state.deeds[shop] }))
    .sort((a, b) => (a.d.owner === null) - (b.d.owner === null) || (a.d.owner === null ? 0 : buyoutPrice(b.d.price) - buyoutPrice(a.d.price)) || a.k - b.k)
    .map(x => x.shop);
  SHOPS.forEach((shop, k) => {
    const slot = el.children[k], item = slot.firstElementChild, d = state.deeds[shop];
    slot.style.order = String(rank.indexOf(shop));
    const cls = 'shop-slot' + (d.owner === null ? '' : ` owned-${d.owner}`);
    if (slot.className !== cls) slot.className = cls;
    item.classList.toggle('owned-0', d.owner === 0);
    item.classList.toggle('owned-1', d.owner === 1);
    const status = d.owner === null
      ? `<span class="price">$${d.price}</span>`
      : `<span class="price" aria-label="${tr(`Owned by ${playerName(d.owner)}; buy it out for $${buyoutPrice(d.price)}`, `Di ${playerName(d.owner)}; rilevalo per $${buyoutPrice(d.price)}`)}">$${buyoutPrice(d.price)}</span>`;
    const box = item.querySelector('.shop-status');
    if (box.innerHTML !== status) box.innerHTML = status;
  });
}

// What a shop (or the Assay Office) does: a card for this screen only, any time.
// Who made the pictures, sounds and music (some licences ask for this credit).
const CREDITS = () => [
  [tr('Pictures', 'Immagini'), tr('<i>Worlds Without End</i> icon pack (Compact edition)', 'Pacchetto di icone <i>Worlds Without End</i> (edizione Compact)')],
  [tr('Sound effects', 'Effetti sonori'), `<a href="https://shmank.itch.io/free-fantasy-strategy-sound-effects" target="_blank" rel="noopener"><i>Free Fantasy Strategy SFX</i></a> ${tr('by', 'di')} Shmank; <a href="https://caseportman.itch.io/cute-cozy-ui-sfx-free-sample-pack" target="_blank" rel="noopener"><i>Cute &amp; Cozy UI SFX</i></a> ${tr('by', 'di')} Case Portman Audio`],
  [tr('Music', 'Musica'), `<a href="https://soopurkul.itch.io/minstrels-tales-the-barren-lands" target="_blank" rel="noopener"><i>Minstrel's Tales: The Barren Lands</i></a> ${tr('by', 'di')} soopurkul`],
  [tr('Textures', 'Texture'), tr('Dark rich soil, muddy trail and mineral stone textures; old paper card', 'Texture di terra scura, sentiero fangoso e pietra minerale; vecchio cartoncino')],
];
function showCredits() {
  if (ui.popup && ui.popup.kind === 'credits') return;
  showPopup({ kind: 'credits' }, false);
}

function showInfo(key) {
  if (!CONFIG.buildings[key]) return;
  if (ui.popup && ui.popup.kind === 'info') closePopup();   // tapping another shop swaps the card
  showPopup({ kind: 'info', shop: key }, false);
}

// The card that pops up when a shop is bought (what its new owner can now do) or an
// event starts. It closes with its button, or by itself after a few seconds; a second
// popup waits its turn behind the first.
// Popups belong to each screen, not to the game, so each player closes their own. A popup
// made by the rules also goes into this action's effects, which an online game sends on.
const ui = { popup: null, popupQueue: [] };
const popupTimer = { id: null, timer: null };
function showPopup(p, fromRules = true) {
  if (fromRules) {
    p.id = (state.popupCount = (state.popupCount || 0) + 1);
    if (state.fx) state.fx.popups.push(p);
  } else if (p.id === undefined) {
    p.id = 'here-' + (popupTimer.local = (popupTimer.local || 0) + 1);   // a popup for this screen only
  }
  if (ui.popup) ui.popupQueue.push(p);
  else ui.popup = p;
}
function closePopup() {
  ui.popup = ui.popupQueue.shift() || null;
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
  const pop = ui.popup;
  if (!pop || state.over) { el.hidden = true; el.innerHTML = ''; el.dataset.pid = ''; return; }
  if (el.dataset.pid === pop.id + '|' + lang) return;   // already showing: don't rebuild (it would pop in again)
  el.dataset.pid = pop.id + '|' + lang;
  if (popupTimer.id !== pop.id) {
    popupTimer.id = pop.id;
    clearTimeout(popupTimer.timer);
    const byComputer = pop.kind === 'shop' && pop.buyer === 1 && settings.vsComputer;
    if (pop.kind !== 'warn')   // the warning stays until it's read
      popupTimer.timer = setTimeout(() => { if (ui.popup && ui.popup.id === pop.id) { closePopup(); render(); } }, byComputer ? 3500 : 6000);
  }
  if (pop.kind === 'net') {
    el.hidden = false;
    el.innerHTML = `
    <div class="popup-card" role="status" style="--hue:#8A7560; --pc:#8A7560">
      <div>
        <h2>${pop.title}</h2>
        <p>${pop.text}</p>
        <button class="btn primary" data-action="closepopup">${tr('Got it', 'Ho capito')}</button>
      </div>
    </div>`;
    return;
  }
  if (pop.kind === 'credits') {
    clearTimeout(popupTimer.timer);   // stays until closed
    el.hidden = false;
    el.innerHTML = `
    <div class="popup-card credits-card" role="dialog" aria-label="${tr('Credits', 'Riconoscimenti')}" style="--hue:#8A7560; --pc:#8A7560">
      <div>
        <h2>${tr('Credits', 'Riconoscimenti')}</h2>
        <dl class="credits">${CREDITS().map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
        <button class="btn primary" data-action="closepopup">${tr('Close', 'Chiudi')}</button>
      </div>
    </div>`;
    return;
  }
  if (pop.kind === 'info') {
    const b = CONFIG.buildings[pop.shop];
    const d = state.deeds[pop.shop];
    let status = '';
    if (d) {
      status = d.owner === null
        ? tr(`For sale · $${d.price}`, `In vendita · $${d.price}`)
        : tr(`Owned by ${playerName(d.owner)} · buy out for $${buyoutPrice(d.price)}`, `Di ${playerName(d.owner)} · rilevalo per $${buyoutPrice(d.price)}`);
    }
    el.hidden = false;
    el.innerHTML = `
    <div class="popup-card" role="status" style="--hue:${b.hue || '#8A7560'}; --pc:${d && d.owner !== null ? CONFIG.players[d.owner].color : '#8A7560'}">
      <span class="popup-icon">${icon(pop.shop)}</span>
      <div>
        ${status ? `<p class="eyebrow">${status}</p>` : ''}
        <h2>${bLabel(pop.shop)}</h2>
        <p>${bText(pop.shop)}</p>
        <button class="btn primary" data-action="closepopup">${tr('Got it', 'Ho capito')}</button>
      </div>
    </div>`;
    return;
  }
  if (pop.kind === 'rumour') {
    el.hidden = false;
    el.innerHTML = `
    <div class="popup-card event-pop" role="status" style="--hue:#B8862B; --pc:#B8862B">
      <span class="popup-icon">${eventIcon('rumour')}</span>
      <div>
        <p class="eyebrow">${tr(`Rumour · marked for ${pop.rounds} rounds`, `Voce · segnata per ${pop.rounds} round`)}</p>
        <h2>${tr(`Gold struck in ${pop.where}!`, `Trovato oro ${whereIn(pop.where)}!`)}</h2>
        <p>${tr('Word in camp is of gold under the marked ground. Dig it up before the talk dies down.', 'Al campo si dice che sotto il terreno segnato ci sia oro. Scavalo prima che le voci si spengano.')}</p>
        <button class="btn primary" data-action="closepopup">${tr('Got it', 'Ho capito')}</button>
      </div>
    </div>`;
    return;
  }
  if (pop.kind === 'eventEnd') {
    const ev = CONFIG.events[pop.event];
    el.hidden = false;
    el.innerHTML = `
    <div class="popup-card event-pop over" role="status" style="--hue:${ev.tint}; --pc:${ev.tint}">
      <span class="popup-icon">${eventIcon(pop.event)}</span>
      <div>
        <p class="eyebrow">${tr('Event over', 'Evento finito')}</p>
        <h2>${tr(`${ev.title} is over`, `${evTitle(pop.event)}: finito`)}</h2>
        <p>${ev.wageFactor ? tr('Wages are back to normal.', 'Le paghe tornano normali.') : tr('Prices are back to normal.', 'I prezzi tornano normali.')}</p>
        <button class="btn primary" data-action="closepopup">${tr('Got it', 'Ho capito')}</button>
      </div>
    </div>`;
    return;
  }
  if (pop.kind === 'event') {
    const ev = CONFIG.events[pop.event];
    el.hidden = false;
    el.innerHTML = `
    <div class="popup-card event-pop" role="status" style="--hue:${ev.tint}; --pc:${ev.tint}">
      <span class="popup-icon">${eventIcon(pop.event)}</span>
      <div>
        <p class="eyebrow">${tr(`Event · ${pop.rounds} rounds`, `Evento · ${pop.rounds} round`)}</p>
        <h2>${evTitle(pop.event)}</h2>
        <p>${evText(pop.event)}</p>
        <button class="btn primary" data-action="closepopup">${tr('Got it', 'Ho capito')}</button>
      </div>
    </div>`;
    return;
  }
  if (pop.kind === 'warn') {
    // Online or against the computer, the buyer is told they're about to win; everyone else is warned.
    const mine = (net.role || settings.vsComputer) && isMe(pop.player);
    const who = playerName(pop.player), rival = playerName(1 - pop.player), n = CONFIG.deedsToWin;
    el.hidden = false;
    el.innerHTML = `
    <div class="popup-card warn-card" role="alert" style="--hue:#A8321E; --pc:#A8321E">
      <span class="popup-icon warn-icon" aria-hidden="true">!</span>
      <div>
        <p class="eyebrow" style="color:#A8321E">${tr('Warning', 'Attenzione')}</p>
        <h2>${mine ? tr(`You own ${n} shops!`, `Possiedi ${n} negozi!`) : tr(`${who} owns ${n} shops!`, `${who} possiede ${n} negozi!`)}</h2>
        <p>${mine
          ? tr(`You win at the start of your next turn, unless ${rival} buys one back first.`, `Vinci all\u2019inizio del tuo prossimo turno, a meno che ${rival} non ne ricompri uno prima.`)
          : tr(`${who} wins at the start of their next turn. Buy back one of their shops on your turn to stop them.`, `${who} vince all\u2019inizio del suo prossimo turno. Ricompra uno dei suoi negozi nel tuo turno per fermarlo.`)}</p>
        <button class="btn primary" data-action="closepopup">${tr('Got it', 'Ho capito')}</button>
      </div>
    </div>`;
    return;
  }
  const b = CONFIG.buildings[pop.shop];
  const buyer = CONFIG.players[pop.buyer];
  const title = pop.from === null
    ? tr(`${playerName(pop.buyer)} bought the ${b.label}!`, `${playerName(pop.buyer)} ha comprato: ${bLabel(pop.shop)}!`)
    : tr(`${playerName(pop.buyer)} bought out the ${b.label}!`, `${playerName(pop.buyer)} ha rilevato: ${bLabel(pop.shop)}!`);
  const lost = pop.from !== null
    ? `<p class="muted small">${tr(`${playerName(pop.from)} loses it${pop.shop === 'miner' ? ', and their Crew leaves' : ''}.`, `${playerName(pop.from)} lo perde${pop.shop === 'miner' ? ', e la sua Squadra se ne va' : ''}.`)}</p>` : '';
  el.hidden = false;
  el.innerHTML = `
    <div class="popup-card" role="status" style="--hue:${b.hue}; --pc:${buyer.color}">
      <span class="popup-icon">${icon(pop.shop)}</span>
      <div>
        <p class="eyebrow" style="color:${buyer.color}">${tr('New ability', 'Nuova abilità')} · ${playerName(pop.buyer)}</p>
        <h2>${title}</h2>
        <p>${bText(pop.shop)}</p>
        ${lost}
        <button class="btn primary" data-action="closepopup">${tr('Got it', 'Ho capito')}</button>
      </div>
    </div>`;
}
function renderOverlay() {
  const el = document.getElementById('overlay');
  if (!state.over) {
    el.hidden = true;
    el.innerHTML = '';
    el.dataset.key = '';
    return;
  }
  const { winner } = state.over;
  const reason = tr(state.over.reason, state.over.reasonIt || state.over.reason);
  const color = winner === null ? 'var(--ink)' : CONFIG.players[winner].color;
  const title = winner === null ? tr('It’s a draw', 'Pareggio') : tr(`${playerName(winner)} wins!`, `Vince ${playerName(winner)}!`);
  const key = `${state.turnNo}|${winner}|${net.role}|${lang}`;
  if (el.dataset.key === key && !el.hidden) return;   // already showing
  el.dataset.key = key;
  // One column per player: name, a winner's ribbon, shops owned (as colour blocks) and cash.
  const column = i => {
    const owned = SHOPS.filter(k => owns(i, k));
    return `<div class="score${winner === i ? ' won' : ''}" style="--pc:${CONFIG.players[i].color}">
        ${winner === i ? `<span class="ribbon-won">${tr('Winner', 'Vincitore')}</span>` : ''}
        <b class="score-name">${playerName(i)}</b>
        <div class="score-line"><span>${tr('Shops', 'Negozi')}</span><b>${owned.length}</b></div>
        <div class="score-shops">${owned.map(k => `<span class="mini-shop" style="--hue:${CONFIG.buildings[k].hue}">${icon(k, `stroke="${inkOn(CONFIG.buildings[k].hue)}" stroke-width="2.6"`)}</span>`).join('') || `<span class="muted small">${tr('none', 'nessuno')}</span>`}</div>
        <div class="score-line"><span>${tr('Cash', 'Contanti')}</span><b>$${state.players[i].cash.toLocaleString()}</b></div>
      </div>`;
  };
  const buttons = net.role === 'guest'
    ? `<p class="muted small">${tr(`Waiting for ${playerName(0)} to start a rematch…`, `In attesa che ${playerName(0)} avvii la rivincita…`)}</p><button class="btn" data-action="menu">${tr('Leave', 'Esci')}</button>`
    : `<button class="btn primary" data-action="rematch">${tr('Play again', 'Gioca ancora')}</button><button class="btn" data-action="menu">${tr('Main menu', 'Menu principale')}</button>`;
  el.hidden = false;
  el.innerHTML = `
    <div class="dialog over-card" role="dialog" aria-modal="true" aria-labelledby="over-title">
      <p class="eyebrow">${tr(`Game over · round ${state.round}`, `Fine partita · round ${state.round}`)}</p>
      <h2 id="over-title" style="color:${color}">${title}</h2>
      <p class="over-reason">${reason}</p>
      <div class="scores">${column(0)}${column(1)}</div>
      <div class="over-buttons">${buttons}</div>
    </div>`;
  const first = el.querySelector('button');
  if (first) first.focus();
}

// Size everything so the whole game fits the window with no scrolling, whatever its size.
// Wide windows: the board fills the height between the side columns, and a side column
// whose cards are taller than the window is shrunk to fit. Narrow windows (one column):
// the board is as wide as the screen, or smaller if the rest wouldn't fit under it.
function fitBoard() {
  const wrap = document.getElementById('board-wrap');
  const layout = wrap && wrap.parentElement;
  if (!layout || !layout.getBoundingClientRect) return;
  const N = CONFIG.boardSize;
  const root = document.documentElement.style;
  root.setProperty('--n', N);
  const stacked = window.matchMedia('(max-width: 960px)').matches;
  const cols = [...layout.children].filter(el => el !== wrap);
  const frame = () => wrap.querySelector('.board-frame');
  // The board's own size around its tiles: gaps, padding and frame.
  const extra = () => {
    const f = frame();
    if (!f) return 4 * (N - 1) + 28;
    const gap = parseFloat(getComputedStyle(f).getPropertyValue('--gap')) || 4;
    return gap * (N - 1) + 2 * (parseFloat(getComputedStyle(f).getPropertyValue('--pad')) || 14);
  };
  const setTile = t => root.setProperty('--tile', Math.max(12, Math.min(100, Math.floor(t))) + 'px');
  layout.style.zoom = '';
  cols.forEach(el => { el.style.zoom = ''; });
  if (!stacked) {
    const availH = layout.clientHeight;
    const availW = layout.clientWidth - cols.reduce((w, el) => w + el.getBoundingClientRect().width, 0) - 2 * (parseFloat(getComputedStyle(layout).columnGap) || 0);
    setTile((Math.min(availH, availW) - extra()) / N);
    // Side columns that would spill: shrink them (their cards stay readable down to about 70%).
    cols.forEach(el => {
      const need = el.scrollHeight;
      if (need > el.clientHeight + 1) el.style.zoom = String(Math.max(0.5, el.clientHeight / need));
    });
    return;
  }
  // One column: as wide as the screen, then smaller until everything fits under it.
  setTile((layout.clientWidth - extra()) / N);
  for (let i = 0; i < 3; i++) {
    const over = layout.scrollHeight - layout.clientHeight;
    if (over <= 0) break;
    const now = parseFloat(root.getPropertyValue('--tile'));
    setTile(now - Math.ceil(over / N) - (i ? 1 : 0));
  }
  const over = layout.scrollHeight - layout.clientHeight;
  if (over > 0) layout.style.zoom = String(Math.max(0.5, layout.clientHeight / layout.scrollHeight));
}
window.addEventListener('resize', fitBoard);

function render() {
  if (!isBotTurn() && net.role !== 'guest') nextMinerIfDone();
  // The right-hand column takes the colour of whoever's turn it is.
  const right = document.querySelector('.col-right');
  if (right) right.style.setProperty('--turn', state.over ? '#3A2719' : CONFIG.players[state.current].color);
  renderEventBanner();
  renderPrices();
  renderPlayers();
  renderBoard();
  renderSide();
  renderTown();
  renderOverlay();
  renderPopup();
  renderMute();
  renderMusic();
  renderHeader();
  fitBoard();
  renderTutorial();
  renderLobby();
  varyPaper();

  // Online, the host sends the game (with this change's sounds and popups) to the guest.
  sendState();
  // Play this action's sounds once, then clear its effects so they don't replay.
  [...new Set(state.fx.sounds)].forEach(name => sound.play(name));   // each sound at most once per action
  state.fx = freshFx();

  // If it's now the computer's turn, queue its next action.
  scheduleBot();
  scheduleAutoEnd();
}

// The sound and music buttons share one look: the icon when on; faded, with a slash, when off.
const SPEAKER_ICON = '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9.5a4 4 0 0 1 0 5M18.5 7a7.5 7.5 0 0 1 0 10"/>';
const NOTE_ICON = '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor"/>';
const audioIcon = (body, on) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${on ? body : `<g opacity=".4">${body}</g><path d="M3.5 3.5l17 17"/>`}</svg>`;
function renderAudioButton(id, what, on) {
  const btn = document.getElementById(id);
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(on));
  btn.setAttribute('aria-label', `${what} ${on ? tr('on', 'attiva') : tr('off', 'disattivata')}`);
  btn.classList.toggle('audio-off', !on);
  const pic = id === 'music' ? 'ui-music' : 'ui-sound';
  btn.innerHTML = ART.has(pic)
    ? `<span class="audio-pic"><img src="${artUrl(pic)}" alt="">${on ? '' : '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3.5 3.5l17 17"/></svg>'}</span>`
    : audioIcon(id === 'music' ? NOTE_ICON : SPEAKER_ICON, on);
}
// The header buttons' words, and the language button (it names the other language).
function renderHeader() {
  const words = (id, wide, narrow, label) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    const w = btn.querySelector('.wide-only'), n = btn.querySelector('.narrow-only');
    if (w) w.textContent = wide;
    if (n && narrow) n.textContent = narrow;
    if (label) btn.setAttribute('aria-label', label);
  };
  words('tutorial-btn', 'Tutorial', null, 'Tutorial');
  words('new-game', tr('New game', 'Nuova partita'), tr('New', 'Nuova'));
  words('credits-btn', tr('Credits', 'Crediti'), null, tr('Credits', 'Crediti'));
  document.documentElement.lang = lang;
  const btn = document.getElementById('lang-btn');
  if (btn) {
    // The flag of the language the page is in now; pressing it switches to the other one.
    const flag = `flag-${lang === 'it' ? 'it' : 'en'}`;
    const html = ART.has(flag) ? `<img class="flag-img" src="${artUrl(flag)}" alt="">` : (lang === 'it' ? 'IT' : 'EN');
    if (btn.dataset.shown !== html) { btn.innerHTML = html; btn.dataset.shown = html; }
    btn.setAttribute('aria-label', tr('Language: English. Switch to Italian', 'Lingua: italiano. Passa all\u2019inglese'));
  }
}

function renderMute() { renderAudioButton('mute', tr('Sound effects', 'Effetti sonori'), !sound.muted); }

function toggleMute() {
  sound.setMuted(!sound.muted);
  if (!sound.muted) { sound.play('strike'); }
}

// ---------------------------------------------------------------- music

// Two backing tracks that play one after the other, for ever: as one nears its end, the
// other fades in over it. The music button turns it on and off (remembered between visits).
// On a web server each track runs through the sound's volume control (so the fades work on
// phones too); opened as a file, it uses the player's own volume.
const music = {
  on: stored('goldrush-music') !== 'off',
  files: ['music/a-town-that-says-yall.mp3', 'music/song-2.mp3'],
  volume: 0.06,      // kept low: the music sits well under the sound effects
  fade: 5,          // seconds the two tracks overlap
  decks: [],        // { audio, gain, level, target }
  now: -1,          // the deck playing (-1: none yet)
  timer: null,

  deck(i) {
    if (this.decks[i]) return this.decks[i];
    const audio = new Audio(this.files[i]);
    audio.preload = 'auto';
    // If a background tab slowed the timer and the track ends before its fade began, switch at once.
    audio.addEventListener('ended', () => this.tick());
    const d = { audio, gain: null, level: 0, target: 0 };
    const ctx = /^https?:$/.test(location.protocol) && sound.context();
    if (ctx) {
      try {
        d.gain = ctx.createGain();
        ctx.createMediaElementSource(audio).connect(d.gain).connect(ctx.destination);
      } catch (e) { d.gain = null; }
    }
    this.apply(d);
    this.decks[i] = d;
    return d;
  },
  apply(d) {
    if (d.gain) d.gain.gain.value = d.level;
    else d.audio.volume = Math.max(0, Math.min(1, d.level));
  },

  // Starts the first track (on the first click or key press, as browsers require).
  start() {
    if (!this.on || this.now >= 0) return;
    this.now = 0;
    const d = this.deck(0);
    d.audio.currentTime = 0;
    d.target = this.volume;
    d.audio.play().catch(() => { this.now = -1; });
    // Wake the other track now too, while the click lets us, so it can fade in later.
    const other = this.deck(1);
    other.audio.play().then(() => { if (other.target === 0) other.audio.pause(); }).catch(() => {});
    if (!this.timer) this.timer = setInterval(() => this.tick(), 100);
  },

  // Ten times a second: move each track's volume towards its target, and start the
  // crossfade when the one playing nears its end.
  tick() {
    const step = this.volume / (this.fade * 10);
    const cur = this.decks[this.now];
    if (cur && cur.target > 0 && cur.audio.duration && cur.audio.duration - cur.audio.currentTime <= this.fade) {
      const next = (this.now + 1) % this.files.length;
      const d = this.deck(next);
      cur.target = 0;
      d.audio.currentTime = 0;
      d.target = this.volume;
      d.audio.play().catch(() => {});
      this.now = next;
    }
    for (const d of this.decks) {
      if (!d) continue;
      if (d.level < d.target) d.level = Math.min(d.target, d.level + step);
      else if (d.level > d.target) d.level = Math.max(d.target, d.level - step);
      this.apply(d);
      if (d.level === 0 && d.target === 0 && !d.audio.paused) d.audio.pause();
    }
  },

  toggle() {
    this.on = !this.on;
    store('goldrush-music', this.on ? 'on' : 'off');
    if (this.on) { this.now = -1; this.start(); return; }
    for (const d of this.decks) {
      if (!d) continue;
      d.target = 0; d.level = 0; this.apply(d); d.audio.pause();
    }
    this.now = -1;
  },
};
['pointerdown', 'keydown'].forEach(type => document.addEventListener(type, e => {
  if (e.target && e.target.closest && e.target.closest('#music')) return;   // the button itself decides
  music.start();
}, { capture: true }));

function renderMusic() { renderAudioButton('music', tr('Music', 'Musica'), music.on); }
const toggleMusic = () => music.toggle();

// ---------------------------------------------------------------- input

document.getElementById('board-wrap').addEventListener('click', e => {
  const btn = e.target.closest('.tile');
  if (btn) onTileClick(Number(btn.dataset.r), Number(btn.dataset.c));
});

document.getElementById('board-wrap').addEventListener('mouseover', previewBlast);
document.getElementById('board-wrap').addEventListener('focusin', previewBlast);


// Each paper card gets one of eight turned or flipped copies of the card picture,
// so they don't all look the same. The order on screen is stable, so they don't flicker.
function varyPaper() {
  document.querySelectorAll('.card, .popup-card, .tutorial-card, .dialog').forEach((el, i) => {
    el.style.borderImageSource = `url("art/paper-card-${(i * 3) % 8 + 1}.png")`;
  });
}
// ---------------------------------------------------------------- tutorial

// A short, opt-in tour: one card at a time, each lighting up the part of the
// screen it talks about. First-time visitors are asked once whether they want it.
const TUTORIAL_KEY = 'goldrush-tutorial-seen';
const TUTORIAL = [
  { at: () => '#shop', title: 'How to win',
    text: 'Own 4 of these 6 shops at the start of your turn. You buy them with money from selling ore. You also win if your rival runs out of cash.',
    it: ['Come si vince', 'Possiedi 4 di questi 6 negozi all\u2019inizio del tuo turno. Li compri con i soldi della vendita del minerale. Vinci anche se il rivale resta senza contanti.'] },
  { at: () => '#players .player-card.active', title: 'Your camp',
    text: 'Your cash, the shops you own and your miners. The panel on the right takes the colour of whoever’s turn it is.',
    it: ['Il tuo campo', 'I tuoi contanti, i negozi che possiedi e i tuoi minatori. Il pannello a destra prende il colore di chi sta giocando.'] },
  { at: () => { const m = selectedMiner(); return `.tile[data-r="${m.r}"][data-c="${m.c}"]`; }, title: 'Your turn',
    text: 'Your miner has 3 actions a turn. Walking, digging, mining, selling and buying each cost 1. When they’re used up, the turn passes.',
    it: ['Il tuo turno', 'Il tuo minatore ha 3 azioni a turno. Camminare, scavare, estrarre, vendere e comprare costano 1 ciascuno. Finite le azioni, il turno passa.'] },
  { at: () => '.tile.t-move, .tile.t-dig', title: 'Walk and dig',
    text: 'Click a marked tile next to your miner. Open ground: he walks there. A face-down tile: he digs it to see what’s under. Stone takes two digs.',
    it: ['Cammina e scava', 'Clicca una casella segnata accanto al tuo minatore. Terreno aperto: ci cammina. Una casella coperta: la scava per vedere cosa c\u2019è sotto. La pietra richiede due scavi.'] },
  { at: () => '#side .actions', title: 'Mine',
    text: 'Find a copper, silver or gold vein, stand on it and press Mine to take 1 ore. A miner carries 4 at most. Veins near the camps run dry fast.',
    it: ['Estrai', 'Trova una vena di rame, argento o oro, mettiti sopra e premi Estrai per prendere 1 minerale. Un minatore ne porta al massimo 4. Le vene vicino ai campi si esauriscono in fretta.'] },
  { at: () => { const a = state.places.assay; return `.tile[data-r="${a.r}"][data-c="${a.c}"]`; }, title: 'Sell',
    text: 'Bring the ore to the Assay Office in the middle and press Sell to turn it into cash. It’s blast-proof: dynamite can’t touch a miner here.',
    it: ['Vendi', 'Porta il minerale all\u2019Ufficio del Saggio al centro e premi Vendi per trasformarlo in contanti. È a prova di esplosione: la dinamite non può colpire un minatore qui.'] },
  { at: () => '#prices', title: 'Prices',
    text: 'Gold pays most, copper least. Every sale lowers that metal’s price for both players. Events and rumours shake things up for a while: a banner at the top shows them.',
    it: ['Prezzi', 'L\u2019oro paga di più, il rame di meno. Ogni vendita abbassa il prezzo di quel metallo per entrambi. Eventi e voci cambiano le cose per un po\u2019: li mostra un riquadro in alto.'] },
  { at: () => '#shop [data-shop="pick"]', title: 'Buy shops',
    text: 'Walk onto a shop on the board and press Buy ($350): its upgrade is yours. A shop your rival owns costs double, paid to them. Tap a shop in the list on the right to see what it does.',
    it: ['Compra i negozi', 'Cammina su un negozio sul tabellone e premi Compra ($350): il suo potenziamento è tuo. Un negozio del rivale costa il doppio, pagato a lui. Tocca un negozio nella lista a destra per vedere cosa fa.'] },
  { at: () => '#shop [data-shop="dynamite"]', title: 'Powder House',
    text: 'Its owner gets dynamite and can blast every 5th turn: tap a tile to aim, choose where rival miners land (3 tiles away), then Detonate. They drop half their ore.',
    it: ['Polveriera', 'Chi la possiede ha la dinamite e può far esplodere ogni 5 turni: tocca una casella per mirare, scegli dove atterrano i minatori rivali (a 3 caselle), poi Detona. Perdono metà del loro minerale.'] },
  { at: () => '#players .wages', title: 'Wages',
    text: 'Paid every round: $5 for your miner, $20 more with a second one. If you can’t pay, you lose.',
    it: ['Paghe', 'Si pagano ogni round: $5 per il tuo minatore, $20 in più con un secondo. Se non puoi pagare, perdi.'] },
  { at: () => '#side .end-btn', title: 'Ending early',
    text: 'Abandon turn ends your turn before your actions run out. Surrender gives the game to your rival. Good luck!',
    it: ['Finire prima', 'Passa il turno chiude il tuo turno prima che finiscano le azioni. Arrenditi dà la partita al rivale. Buona fortuna!'] },
];
const tutorial = { step: -1, offer: false, shownFor: null };
try { tutorial.offer = !localStorage.getItem(TUTORIAL_KEY); } catch (e) { /* storage blocked: no offer */ }

function tutorialSeen() {
  tutorial.offer = false;
  try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch (e) { /* fine */ }
}
const startTutorial = () => { tutorialSeen(); tutorial.step = 0; };
const skipTutorial = () => { tutorialSeen(); tutorial.step = -1; };
const nextTutorial = () => { tutorial.step = tutorial.step + 1 < TUTORIAL.length ? tutorial.step + 1 : -1; };

// The tutorial card, and a big arrow pointing at whatever the card is talking about.
function renderTutorial() {
  buildTutorial();
  pointTutorial();
}

const TUT_ARROW = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 23 H34 V8 L60 32 L34 56 V41 H4 Z" fill="#F2C14E" stroke="#2B1D12" stroke-width="4" stroke-linejoin="round"/></svg>';
// Puts the arrow beside the step's target, pointing at it: from the board side for the
// side columns, from above (or below, near the top) for things in the middle.
function pointTutorial() {
  let arrow = document.getElementById('tut-arrow');
  if (!arrow) {
    arrow = document.createElement('div');
    arrow.id = 'tut-arrow';
    arrow.className = 'tut-arrow';
    arrow.innerHTML = TUT_ARROW;
    document.body.appendChild(arrow);
  }
  const card = document.getElementById('tutorial');
  const target = tutorial.step >= 0 && !state.over && !lobby.open && document.querySelector('.tut-focus');
  if (!target) { arrow.hidden = true; if (card) card.classList.remove('tut-top'); return; }
  // A new step: bring its target on screen first (on phones it is often scrolled away).
  if (tutorial.shownFor !== tutorial.step) {
    tutorial.shownFor = tutorial.step;
    const b = target.getBoundingClientRect();
    if (b.top < 0 || b.bottom > window.innerHeight) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  const r = target.getBoundingClientRect();
  const W = window.innerWidth, H = window.innerHeight, size = 64, gap = 4;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  // The card sits on the half of the screen away from the target, so neither hides the other.
  if (card) card.classList.toggle('tut-top', cy > H / 2);
  const narrow = W <= 960;   // one column: point from above or below, never from the side
  let dir, x, y;
  if (narrow) {
    if (cy > H / 2 && r.top > size + gap) { dir = 'down'; x = cx - size / 2; y = r.top - gap - size; }
    else { dir = 'up'; x = cx - size / 2; y = r.bottom + gap; }
  } else if (cx < W * 0.3) { dir = 'left'; x = r.right + gap; y = cy - size / 2; }
  else if (cx > W * 0.7) { dir = 'right'; x = r.left - gap - size; y = cy - size / 2; }
  else if (r.top > size + gap) { dir = 'down'; x = cx - size / 2; y = r.top - gap - size; }
  else { dir = 'up'; x = cx - size / 2; y = r.bottom + gap; }
  arrow.hidden = false;
  arrow.dataset.dir = dir;
  arrow.style.left = Math.max(0, Math.min(W - size, x)) + 'px';
  arrow.style.top = Math.max(0, Math.min(H - size, y)) + 'px';
}
window.addEventListener('resize', pointTutorial);
window.addEventListener('scroll', pointTutorial, { passive: true });

function buildTutorial() {
  document.querySelectorAll('.tut-focus').forEach(el => el.classList.remove('tut-focus'));
  let el = document.getElementById('tutorial');
  if (!el) {
    el = document.createElement('div');
    el.id = 'tutorial';
    el.className = 'tutorial';
    document.body.appendChild(el);
  }
  if (state.over || lobby.open || (!tutorial.offer && tutorial.step < 0)) { el.hidden = true; el.innerHTML = ''; el.dataset.key = ''; return; }
  el.hidden = false;
  if (tutorial.step >= 0) document.querySelectorAll(TUTORIAL[tutorial.step].at()).forEach(t => t.classList.add('tut-focus'));
  const key = tutorial.step + '|' + lang;
  if (el.dataset.key === key) return;   // same card: keep it (rebuilding would replay its entrance)
  el.dataset.key = key;
  if (tutorial.step < 0) {   // first visit: offer it, once
    el.innerHTML = `
      <div class="tutorial-card" role="dialog" aria-label="${tr('Tutorial', 'Tutorial')}">
        <h2>${tr('New to GoldRush?', 'Prima volta a GoldRush?')}</h2>
        <div class="tutorial-buttons">
          <button class="btn primary" data-action="tutorial">${tr('Show me how', 'Mostrami come')}</button>
          <button class="btn" data-action="tutskip">${tr('No thanks', 'No, grazie')}</button>
        </div>
      </div>`;
    return;
  }
  const s = TUTORIAL[tutorial.step];
  const last = tutorial.step === TUTORIAL.length - 1;
  el.innerHTML = `
    <div class="tutorial-card" role="dialog" aria-label="Tutorial">
      <p class="eyebrow">${tutorial.step + 1} / ${TUTORIAL.length}</p>
      <h2>${tr(s.title, s.it[0])}</h2>
      <p>${tr(s.text, s.it[1])}</p>
      <div class="tutorial-buttons">
        <button class="btn primary" data-action="tutnext">${last ? tr('Play', 'Gioca') : tr('Next', 'Avanti')}</button>
        ${last ? '' : `<button class="btn" data-action="tutskip">${tr('Skip', 'Salta')}</button>`}
      </div>
    </div>`;
}

// ---------------------------------------------------------------- start screen

// Shown when the page opens and from "New game": your name, and who you play against.
const lobby = { open: true, mode: settings.vsComputer ? 'computer' : 'local', key: '', played: false };

const openLobby = () => { lobby.open = true; lobby.key = ''; };
const setLobbyMode = mode => {
  if (!['computer', 'local', 'online'].includes(mode)) return;
  if (mode !== 'online') leaveOnline();
  lobby.mode = mode;
};
const backToGame = () => { if (lobby.played) lobby.open = false; };

// Start a game on this computer, against the computer or a second person.
function startLocal() {
  settings.vsComputer = lobby.mode === 'computer';
  store('goldrush-vs', settings.vsComputer ? 'computer' : 'human');
  store('goldrush-name', settings.name);
  store('goldrush-name2', settings.name2);
  lobby.open = false;
  lobby.played = true;
  newGame();
}

// After a game: the same players again. Online, only the host starts it.
function rematch() {
  if (net.role === 'guest') return;
  newGame(state.names);
}
// After a game: back to the start screen (leaving any online game).
function toMenu() {
  leaveOnline();
  openLobby();
}

function renderLobby() {
  let el = document.getElementById('lobby');
  if (!el) {
    el = document.createElement('div');
    el.id = 'lobby';
    el.className = 'overlay lobby';
    document.body.appendChild(el);
  }
  if (!lobby.open) { el.hidden = true; el.innerHTML = ''; lobby.key = ''; return; }
  // Rebuild only when something shown changes, so typing in a box is never interrupted.
  const key = [lang, ART.size, lobby.mode, net.role, net.status, net.note, net.code, !!net.conn, lobby.played].join('|');
  if (lobby.key === key) return;
  lobby.key = key;
  el.hidden = false;
  const opt = (mode, label) =>
    `<button class="btn seg${lobby.mode === mode ? ' on' : ''}" data-action="lobbymode" data-key="${mode}" aria-pressed="${lobby.mode === mode}">${ART.has(`lobby-${mode}`) ? `<img class="seg-img" src="${artUrl(`lobby-${mode}`)}" alt="">` : `<svg class="seg-icon" viewBox="0 0 32 24" aria-hidden="true">${LOBBY_ICONS[mode]}</svg>`}<span>${label}</span></button>`;
  let body = '';
  if (lobby.mode === 'local') {
    body = `<label class="field">${tr('Player 2’s name', 'Nome del Giocatore 2')}<input id="name-2" maxlength="16" autocomplete="off" value="${settings.name2}" placeholder="${tr('Player 2', 'Giocatore 2')}"></label>`;
  } else if (lobby.mode === 'online') {
    if (!net.role) {
      body = `<div class="online-choice">
          <button class="btn primary" data-action="host">${tr('Host a game', 'Crea una partita')}</button>
          <span class="muted small">${tr('or join one:', 'o unisciti a una:')}</span>
          <div class="join-row"><input id="join-code" maxlength="5" autocomplete="off" placeholder="${tr('CODE', 'CODICE')}" value="${settings.joinCode}"><button class="btn" data-action="join">${tr('Join', 'Entra')}</button></div>
        </div>`;
    } else if (net.conn && lobby.played) {
      body = `<p class="muted">${tr('Playing online against', 'Giochi online contro')} ${playerName(1 - net.seat)}.</p><button class="btn" data-action="leave">${tr('Leave the game', 'Lascia la partita')}</button>`;
    } else if (net.role === 'host') {
      body = net.code && net.status === 'waiting'
        ? `<p class="code-label">${tr('Your game code', 'Il codice della partita')}</p><p class="code">${net.code}</p>`
        : `<p class="muted">${tr('Setting up…', 'Preparazione…')}</p>`;
      body += `<button class="btn" data-action="leave">${tr('Cancel', 'Annulla')}</button>`;
    } else {
      body = `<p class="muted">${net.conn ? tr('Connected. Waiting for the game…', 'Connesso. In attesa della partita…') : netText(net.note) || tr(`Joining game ${net.code}…`, `Ingresso nella partita ${net.code}…`)}</p><button class="btn" data-action="leave">${tr('Cancel', 'Annulla')}</button>`;
    }
  }
  if (net.status && !['waiting', 'playing', ''].includes(net.status)) body += `<p class="net-error">${netText(net.status)}</p>`;
  const start = lobby.mode === 'online' ? '' : `<button class="btn primary big" data-action="start">${tr('Start', 'Inizia')}</button>`;
  el.innerHTML = `
    <div class="dialog lobby-card" role="dialog" aria-modal="true" aria-labelledby="lobby-title">
      <img class="lobby-sticker" src="art/title-sticker.png" alt="">
      <h2 id="lobby-title" class="lobby-title visually-hidden">GoldRush</h2>
      <p class="lobby-sub"><span class="orn" aria-hidden="true"></span>${tr('A gold-rush race for 2 players', 'Una corsa all\u2019oro per 2 giocatori')}<span class="orn" aria-hidden="true"></span></p>
      <label class="field">${tr('Your name', 'Il tuo nome')}<input id="name-1" maxlength="16" autocomplete="off" value="${settings.name}" placeholder="${tr('Your name', 'Il tuo nome')}"></label>
      <p class="field-label">${tr('Play against', 'Gioca contro')}</p>
      <div class="segs">${opt('computer', tr('The computer', 'Il computer'))}${opt('local', tr('A friend here', 'Un amico qui'))}${opt('online', tr('A friend online', 'Un amico online'))}</div>
      <div class="lobby-body">${body}</div>
      <div class="lobby-buttons">${start}${lobby.played && (!net.role || net.conn) ? `<button class="btn" data-action="back">${tr('Back to game', 'Torna alla partita')}</button>` : ''}</div>
    </div>`;
  const name = document.getElementById('name-1');
  if (name && !settings.name) name.focus();   // first visit: ask for a name straight away
}

// Online messages are kept in English (the code compares some of them) and shown translated.
function netText(s) {
  if (!s || lang !== 'it') return s;
  const fixed = {
    [NO_SERVICE]: 'Impossibile raggiungere il servizio online. Controlla la connessione a internet e riprova.',
    'Enter the 5-letter code from your friend.': 'Inserisci il codice di 5 lettere del tuo amico.',
    'Connecting…': 'Connessione…',
    'Looking for the game…': 'Ricerca della partita…',
    'That game already has two players.': 'Quella partita ha già due giocatori.',
    'The connection to the host was lost.': 'La connessione con chi ospita è stata persa.',
  };
  if (fixed[s]) return fixed[s];
  const m = /^No game with the code (\w+)\./.exec(s);
  if (m) return `Nessuna partita con il codice ${m[1]}. Controlla il codice e che il tuo amico abbia ancora la partita aperta.`;
  return s;
}

// Little line drawings on the start screen's "Play against" choices.
const LOBBY_ICONS = {
  computer: '<rect x="6" y="3" width="20" height="13" rx="2"/><path d="M12 20h8M16 16v4"/><path d="M11 9.5h2M19 9.5h2"/>',
  local: '<circle cx="10" cy="7" r="3.5"/><circle cx="22" cy="7" r="3.5"/><path d="M3 21c0-4 3-7 7-7s7 3 7 7M15 21c0-4 3-7 7-7s7 3 7 7"/>',
  online: '<circle cx="16" cy="12" r="9"/><path d="M7 12h18M16 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z"/>',
};

// Leave an online game (or stop hosting / joining) and stay on the start screen.
function leaveGame() {
  const wasPlaying = !!net.conn;
  leaveOnline();
  if (wasPlaying) lobby.played = false;   // that game can't be carried on alone
  lobby.key = '';
}

// While connecting, keep the start screen's relay count up to date.
setInterval(() => { if (lobby.open && net.role) renderLobby(); }, 1000);

// Typing in the start screen updates the settings straight away (cleaned as you type).
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'name-1') settings.name = cleanName(t.value);
  else if (t.id === 'name-2') settings.name2 = cleanName(t.value);
  else if (t.id === 'join-code') { t.value = t.value.toUpperCase().replace(/[^A-Z]/g, ''); settings.joinCode = t.value; }
});

// ---------------------------------------------------------------- online play

// Two computers play through free public message relays: no account, and they are reached
// over ordinary secure web connections, so almost any network works. Every message goes
// out on every relay this computer can reach (MQTT brokers and Nostr relays), and copies
// that arrive twice are dropped, so the two players only need one relay in common.
// Each game talks on its own channels, named after its code: one for messages to the host,
// one for messages to the guest. The host's game is the real one: the guest sends its
// clicks to the host, and the host sends the whole game back after every change.
const MQTT_URL = 'https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js';
const NOSTR_URL = 'https://unpkg.com/nostr-tools@2.7.2/lib/nostr.bundle.js';
const RELAYS = window.GOLDRUSH_RELAYS || {
  mqtt: ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'],
  nostr: ['wss://nos.lol', 'wss://relay.primal.net', 'wss://relay.snort.social', 'wss://nostr.mom',
    'wss://offchain.pub', 'wss://relay.nostr.net', 'wss://relay.damus.io'],
};
const NOSTR_KIND = 25913;      // a short-lived message: Nostr relays pass it on without keeping it
const TOPIC = 'gold-rush/v2/';
const JOIN_TIMEOUT = 15000;    // ms the guest keeps knocking before saying there's no such game
const KNOCK_EVERY = 1500;
const PING_EVERY = 5000;       // both sides say "still here" this often...
const SILENCE = 30000;         // ...and give up on the other after this long without a word
const RETRY_EVERY = 4000;      // dropped relays are reconnected this often
const NO_SERVICE = 'Couldn’t reach the online service. Check your internet connection and try again.';
// What a guest may ask the host to do (and only on the guest's own turn, except surrender).
const GUEST_ACTIONS = new Set(['mine', 'sell', 'deed', 'blast', 'detonate', 'select', 'end', 'surrender']);

function loadScript(src, ready) {
  if (ready()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => (ready() ? resolve() : reject(new Error(NO_SERVICE)));
    s.onerror = () => reject(new Error(NO_SERVICE));
    document.head.appendChild(s);
  });
}
async function loadRelays() {
  await Promise.allSettled([
    RELAYS.mqtt.length ? loadScript(MQTT_URL, () => window.mqtt) : null,
    RELAYS.nostr.length ? loadScript(NOSTR_URL, () => window.NostrTools) : null,
  ]);
  if (!window.mqtt && !window.NostrTools) throw new Error(NO_SERVICE);
}

function makeCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';   // no I or O, easy to read out
  return Array.from({ length: 5 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
}
const makeId = () => Math.random().toString(36).slice(2, 12).padEnd(10, '0');
const nowSecs = () => Math.floor(Date.now() / 1000);

function setNet(status) { net.status = status; render(); }

// ---- the relay bus: one message, sent on every relay; duplicates dropped on arrival

function openBus(code, listen, id, onMessage) {
  const bus = { code, listen, id, links: [], seq: 0, seen: new Set(), closed: false, timer: null };
  bus.sk = window.NostrTools ? window.NostrTools.generateSecretKey() : null;
  const deliver = text => {
    if (bus.closed) return;
    let d;
    try { d = JSON.parse(text); } catch (e) { return; }
    if (!d || typeof d !== 'object' || typeof d.from !== 'string' || d.from === id || !Number.isInteger(d.seq)) return;
    const key = d.from + ':' + d.seq;
    if (bus.seen.has(key)) return;
    bus.seen.add(key);
    if (bus.seen.size > 4000) bus.seen = new Set([...bus.seen].slice(-1000));
    onMessage(d);
  };
  const connectAll = () => {
    if (window.mqtt) RELAYS.mqtt.forEach(url => connectMqtt(bus, url, deliver));
    if (window.NostrTools) RELAYS.nostr.forEach(url => connectNostr(bus, url, deliver));
  };
  connectAll();
  bus.timer = setInterval(() => { if (!bus.closed) connectAll(); }, RETRY_EVERY);
  return bus;
}
const readyLinks = bus => (bus ? bus.links.filter(l => l.ready).length : 0);

function addLink(bus, url) {
  if (bus.closed || bus.links.some(l => l.url === url)) return null;
  const link = { url, ready: false, send() {}, close() {} };
  bus.links.push(link);
  link.drop = () => { link.ready = false; bus.links = bus.links.filter(l => l !== link); };
  return link;
}

function connectMqtt(bus, url, deliver) {
  const link = addLink(bus, url);
  if (!link) return;
  const topic = part => TOPIC + bus.code + '/' + part;
  let client;
  try { client = window.mqtt.connect(url, { keepalive: 20, reconnectPeriod: 0, connectTimeout: 7000, clean: true }); } catch (e) { link.drop(); return; }
  client.on('connect', () => client.subscribe(topic(bus.listen), { qos: 0 }, () => { link.ready = true; }));
  client.on('message', (t, payload) => deliver(String(payload)));
  client.on('close', link.drop);
  client.on('error', () => { try { client.end(true); } catch (e) { /* closed */ } });
  link.send = (to, text) => client.publish(topic(to), text, { qos: 0 });
  link.close = () => { try { client.end(true); } catch (e) { /* closed */ } link.drop(); };
}

function connectNostr(bus, url, deliver) {
  const link = addLink(bus, url);
  if (!link) return;
  const tag = part => 'gold-rush-v2-' + bus.code + '-' + part;
  let ws;
  try { ws = new WebSocket(url); } catch (e) { link.drop(); return; }
  ws.onopen = () => {
    ws.send(JSON.stringify(['REQ', 'game', { kinds: [NOSTR_KIND], '#t': [tag(bus.listen)], since: nowSecs() - 30 }]));
    link.ready = true;
  };
  ws.onmessage = m => {
    let d;
    try { d = JSON.parse(m.data); } catch (e) { return; }
    if (Array.isArray(d) && d[0] === 'EVENT' && d[2] && typeof d[2].content === 'string') deliver(d[2].content);
  };
  ws.onclose = link.drop;
  ws.onerror = () => { try { ws.close(); } catch (e) { /* closed */ } };
  setTimeout(() => { if (!link.ready) { try { ws.close(); } catch (e) { /* closed */ } link.drop(); } }, 8000);
  link.send = (to, text, event) => ws.send(JSON.stringify(['EVENT', event(to)]));
  link.close = () => { try { ws.close(); } catch (e) { /* closed */ } link.drop(); };
}

// Sends one message (to the host's or the guest's channel) on every relay that is up.
function busSend(bus, to, d) {
  if (!bus || bus.closed) return;
  const text = JSON.stringify({ ...d, from: bus.id, seq: ++bus.seq });
  const events = {};
  const event = channel => events[channel] || (events[channel] = window.NostrTools.finalizeEvent({
    kind: NOSTR_KIND, created_at: nowSecs(), tags: [['t', 'gold-rush-v2-' + bus.code + '-' + channel]], content: text,
  }, bus.sk));
  for (const link of bus.links) {
    if (!link.ready) continue;
    try { link.send(to, text, event); } catch (e) { /* that relay is going; the others carry it */ }
  }
}

function closeBus(bus) {
  if (!bus || bus.closed) return;
  bus.closed = true;
  clearInterval(bus.timer);
  bus.links.slice().forEach(l => l.close());
}

// The other player, as seen from here: send() posts to their channel, addressed to them.
function peerLink(bus, channel, peer) {
  return { open: true, peer, send(d) { busSend(bus, channel, { ...d, to: peer }); }, close() { this.open = false; } };
}

function leaveOnline() {
  const { bus, conn, role } = net;
  if (bus && conn && conn.open) conn.send({ t: 'bye' });   // say goodbye, so the other side knows at once
  if (bus) setTimeout(() => closeBus(bus), 600);
  clearInterval(net.pinger);
  clearTimeout(net.sendTimer);
  Object.assign(net, { role: null, seat: 0, bus: null, conn: null, code: '', id: '', hostId: '', status: '', note: '',
    started: false, pinger: null, heard: 0, lastState: 0, sendTimer: null, pendingFx: null });
  return role;
}

// Both sides: "still here" every few seconds, and notice when the other side goes quiet.
// A phone that was asleep gets a fresh start rather than being thrown out on waking.
function startPinger() {
  clearInterval(net.pinger);
  let lastTick = Date.now();
  net.heard = Date.now();
  net.pinger = setInterval(() => {
    const now = Date.now();
    if (now - lastTick > PING_EVERY * 2) { net.heard = now; wokeUp(); }   // this page was asleep
    lastTick = now;
    if (net.conn && net.conn.open) {
      net.conn.send({ t: 'ping' });
      if (now - net.heard > SILENCE) onNetClosed(net.conn);
    }
  }, PING_EVERY);
}
function wokeUp() {
  if (!net.role) return;
  net.heard = Date.now();
  if (net.role === 'guest' && net.conn) net.conn.send({ t: 'hello', name: settings.name });   // "send me the game again"
  if (net.role === 'host') sendState(true);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wokeUp(); });

async function hostGame() {
  leaveOnline();
  const code = makeCode(), id = makeId();
  Object.assign(net, { role: 'host', seat: 0, code, id, status: '' });
  render();
  try { await loadRelays(); } catch (e) { leaveOnline(); setNet(e.message); return; }
  if (net.id !== id) return;   // cancelled meanwhile
  net.bus = openBus(code, 'host', id, onHostMessage);
  startPinger();
  const t0 = Date.now();
  const ready = () => {
    if (net.id !== id) return;
    if (readyLinks(net.bus)) { if (!net.status) setNet('waiting'); return; }
    if (Date.now() - t0 > 10000) { leaveOnline(); setNet(NO_SERVICE); return; }
    setTimeout(ready, 250);
  };
  ready();
}

// The host hears from a guest.
function onHostMessage(d) {
  if (!/^[a-z0-9]{6,20}$/.test(d.from)) return;
  const busy = net.conn && net.conn.open && net.conn.peer !== d.from;
  if (d.t === 'hello') {
    if (busy) { busSend(net.bus, 'guest', { t: 'full', to: d.from }); return; }   // two players already
    if (!net.conn || net.conn.peer !== d.from) net.conn = peerLink(net.bus, 'guest', d.from);
    net.conn.open = true;
  }
  if (!net.conn || net.conn.peer !== d.from) return;
  net.heard = Date.now();
  if (d.t === 'ping') return;
  if (d.t === 'bye') { onNetClosed(net.conn); return; }
  onHostData(net.conn, d);
}

async function joinGame() {
  const code = (settings.joinCode || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 5) { net.status = 'Enter the 5-letter code from your friend.'; lobby.key = ''; render(); return; }
  leaveOnline();
  const id = makeId();
  Object.assign(net, { role: 'guest', seat: 1, code, id, status: '', note: 'Connecting…' });
  render();
  try { await loadRelays(); } catch (e) { leaveOnline(); setNet(e.message); return; }
  if (net.id !== id) return;
  net.bus = openBus(code, 'guest', id, onGuestMessage);
  const t0 = Date.now();
  // Knock until the host answers (it answers with the game).
  const knock = () => {
    if (net.id !== id || net.hostId) return;
    const up = readyLinks(net.bus);
    if (up) {
      const note = 'Looking for the game…';
      if (net.note !== note) { net.note = note; lobby.key = ''; render(); }
      busSend(net.bus, 'host', { t: 'hello', name: settings.name });
    }
    if (Date.now() - t0 > JOIN_TIMEOUT) {
      leaveOnline();
      lobby.key = '';
      setNet(up ? `No game with the code ${code}. Check the code, and that your friend still has the game open on their screen.` : NO_SERVICE);
      return;
    }
    setTimeout(knock, up ? KNOCK_EVERY : 250);   // quick checks until a relay is up
  };
  knock();
}

// The guest hears from the host.
function onGuestMessage(d) {
  if (d.to !== net.id) return;
  if (d.t === 'full' && !net.hostId) { leaveOnline(); lobby.key = ''; setNet('That game already has two players.'); return; }
  if (!net.hostId) {
    // The host answered: from now on, talk only to it.
    net.hostId = d.from;
    net.conn = peerLink(net.bus, 'host', d.from);
    startPinger();
    sound.play('join');
    store('goldrush-name', settings.name);
    net.note = '';
    lobby.key = '';
  }
  if (d.from !== net.hostId) return;
  net.heard = Date.now();
  if (d.t === 'bye') { onNetClosed(net.conn); return; }
  if (d.t === 'state') {
    if (d.seq <= net.lastState) return;   // an older copy that arrived late
    net.lastState = d.seq;
    onGuestData(d);
  }
}

// The host hears from the guest: a hello (with their name), a click, or a surrender.
function onHostData(conn, d) {
  if (conn !== net.conn || !d || typeof d !== 'object') return;
  if (d.t === 'hello') {
    const guest = cleanName(d.name);
    sound.play('join');
    store('goldrush-name', settings.name);
    settings.vsComputer = false;
    lobby.open = false;
    lobby.played = true;
    net.status = 'playing';
    if (!net.started) { net.started = true; newGame([settings.name, guest]); }
    else { state.names[1] = guest; render(); }   // the same friend coming back: carry on
    return;
  }
  if (d.t === 'act' && GUEST_ACTIONS.has(d.a)) {
    if (d.a === 'surrender') surrender(1);
    else if (state.current === 1 && !state.over) ACTIONS[d.a](d.a === 'select' ? String(Number(d.k) || 0) : undefined);
    render();
    return;
  }
  if (d.t === 'tile' && state.current === 1 && !state.over) {
    const r = Number(d.r), c = Number(d.c), N = CONFIG.boardSize;
    if (Number.isInteger(r) && Number.isInteger(c) && r >= 0 && c >= 0 && r < N && c < N) playTile(r, c);
  }
}

// Text that came from the other computer must never hold markup.
function plainText(value) {
  if (typeof value === 'string') return !/[<>"&`]/.test(value);
  if (Array.isArray(value)) return value.every(plainText);
  if (value && typeof value === 'object') return Object.keys(value).every(k => plainText(k) && plainText(value[k]));
  return true;
}

// The guest hears from the host: the whole game, after every change.
function onGuestData(d) {
  if (!d || d.t !== 'state' || !d.s || typeof d.s !== 'object' || !plainText(d.s)) return;
  const known = p => p && ((p.kind === 'shop' && CONFIG.buildings[p.shop] && CONFIG.players[p.buyer])
    || ((p.kind === 'event' || p.kind === 'eventEnd') && CONFIG.events[p.event])
    || (p.kind === 'rumour' && RUMOUR_WHERE.includes(p.where) && Number.isInteger(p.rounds)));
  const popups = ((d.s.fx && Array.isArray(d.s.fx.popups)) ? d.s.fx.popups : []).filter(known);
  Object.assign(state, d.s);
  state.names = (state.names || []).map(cleanName);
  if (!state.fx || typeof state.fx !== 'object') state.fx = freshFx();
  state.fx.popups = [];
  popups.forEach(p => showPopup(p, false));   // this screen shows them, and closes its own
  lobby.open = false;
  lobby.played = true;
  render();
}

function onNetClosed(conn) {
  if (conn !== net.conn) return;
  net.conn = null;
  if (net.role === 'guest') {
    // The game lives on the host's computer: without it there is nothing to play.
    leaveOnline();
    lobby.mode = 'online';
    lobby.played = false;
    openLobby();
    net.status = 'The connection to the host was lost.';
  } else {
    // The host keeps the game; the friend can join again with the same code.
    net.status = 'waiting';
    if (lobby.played) showPopup({ kind: 'net', title: tr('Your friend left', 'Il tuo amico è uscito'), text: tr(`They can rejoin with the code ${net.code}.`, `Può rientrare con il codice ${net.code}.`) }, false);
  }
  render();
}

// The host sends the game to the guest after every change (with this change's effects,
// so the guest hears the same sounds and sees the same popups).
// Changes that come in a quick burst go out as one message (with all their sounds and
// popups), so the relays aren't flooded. `again` resends the game as it is now.
function sendState(again = false) {
  if (net.role !== 'host' || !net.conn || !net.conn.open) return;
  const p = net.pendingFx || (net.pendingFx = freshFx());
  const fx = again ? freshFx() : state.fx;
  p.sounds.push(...fx.sounds);
  p.popups.push(...fx.popups);
  p.floats.push(...fx.floats);
  Object.assign(p.tiles, fx.tiles);
  Object.assign(p.miners, fx.miners || {});
  p.shake = p.shake || fx.shake;
  if (fx.cash) p.cash = fx.cash;
  if (net.sendTimer) return;
  net.sendTimer = setTimeout(() => {
    net.sendTimer = null;
    const merged = net.pendingFx;
    net.pendingFx = null;
    if (!net.conn || !net.conn.open) return;
    const s = JSON.parse(JSON.stringify(state));
    s.fx = merged;
    net.conn.send({ t: 'state', s });
  }, 80);
}

const ACTIONS = {
  mine, sell, deed: buyDeed, blast: toggleBlast, detonate, info: showInfo, select: selectMiner, end: endTurn,
  surrender: askSurrender, closepopup: closePopup, new: openLobby, mute: toggleMute, music: toggleMusic, lang: toggleLang,
  tutorial: startTutorial, credits: showCredits, tutnext: nextTutorial, tutskip: skipTutorial,
  lobbymode: setLobbyMode, start: startLocal, host: hostGame, join: joinGame, leave: leaveGame, back: backToGame,
  rematch, menu: toMenu,
};
// Moves in the game: only on your own turn. Online, the guest's go to the host.
const GAME_ACTIONS = new Set(['mine', 'sell', 'deed', 'blast', 'detonate', 'select', 'end']);

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  const action = btn && btn.dataset.action;
  if (!btn || btn.disabled || !ACTIONS[action]) return;
  if (GAME_ACTIONS.has(action)) {
    if (!myTurn()) return;
    if (net.role === 'guest') { net.conn.send({ t: 'act', a: action, k: btn.dataset.key }); return; }
  }
  ACTIONS[action](btn.dataset.key);
  render();
});

// Escape cancels a blast (Enter in the start screen's code box joins).
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'join-code') { joinGame(); return; }
  if (e.key === 'Escape' && state.mode && myTurn()) {
    if (net.role === 'guest') net.conn.send({ t: 'act', a: 'blast' });
    else { state.mode = null; state.aim = null; render(); }
  }
});

newGame();
loadArt();
