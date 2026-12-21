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
    // color: the ore drawn on dark tiles. ink: the ore's name printed on paper.
    copper: { label: 'Copper', price: 15, spreadEvery: 1, color: '#E08A4F', ink: '#9A4318' },
    silver: { label: 'Silver', price: 40, spreadEvery: 1, color: '#D3DAE0', ink: '#4F5B66' },
    gold:   { label: 'Gold',   price: 90, spreadEvery: 1, color: '#F2C14E', ink: '#8A5F0C' },
  },

  upgrades: {
    pick:     { label: 'Steel Pick',   price: 60,  text: 'Mine 2 ore per action instead of 1.' },
    cart:     { label: 'Mine Cart',    price: 80,  text: 'Each miner carries 6 ore instead of 2.' },
    miner:    { label: 'Second Miner', price: 120, text: 'Another miner in your camp. Adds $10 wages.' },
    dynamite: { label: 'Dynamite',     price: 40,  text: 'Blast open a 3×3 area, or send a rival miner home.' },
  },

  // One event card is drawn at the start of each round and lasts for that round.
  // The deck is shuffled, and reshuffled once every card has been drawn.
  events: {
    fever:     { title: 'Gold Fever',     tint: '#C9962B', prices: { gold: 135 },
                 text: 'Prospectors flood into town. Gold sells for $135 this round.' },
    glut:      { title: 'Copper Glut',    tint: '#B0582A', prices: { copper: 7 },
                 text: 'The smelters are full up. Copper sells for only $7 this round.' },
    silver:    { title: 'Silver Rush',    tint: '#7D8A96', prices: { silver: 60 },
                 text: 'The San Francisco mint is buying. Silver sells for $60 this round.' },
    strike:    { title: 'Miners’ Strike', tint: '#A8321E', wageFactor: 2,
                 text: 'The crews want a raise. Wages are doubled this round.' },
    tax:       { title: 'Tax Collector',  tint: '#6B5036', taxRate: 0.1,
                 text: 'The territorial tax man rides in. Each camp pays 10% of its cash now.' },
    assayer:   { title: 'Assayer’s Tip',  tint: '#2F5F8A', reveal: 2,
                 text: 'A friendly assayer marks the ground. Two face-down tiles are flipped.' },
    rockslide: { title: 'Rockslide',      tint: '#6F665A',
                 text: 'Loose rock comes down. One dug-out tile fills with stone.' },
    quiet:     { title: 'Quiet Day',      tint: '#5F7346',
                 text: 'Nothing but birdsong in the hills. No event this round.' },
  },

  players: [
    { name: 'Player 1', camp: 'Red Camp',  color: '#A8321E', tent: '#E9B9A6', chip: '#F0CDBF', start: { r: 0, c: 0 } },
    { name: 'Player 2', camp: 'Blue Camp', color: '#2F5F8A', tent: '#B9CDE0', chip: '#CFDCE8', start: { r: 7, c: 7 } },
  ],
};

const LETTERS = 'ABCDEFGH';
const tileName = (r, c) => LETTERS[c] + (r + 1);
const isOre = type => type in CONFIG.ore;

// ---------------------------------------------------------------- state

const state = {
  board: [],      // board[r][c] = { type, revealed, uses, owner? }
  players: [],    // { cash, miners: [{ r, c, ore: {copper, silver, gold} }], upgrades }
  current: 0,     // whose turn: 0 or 1
  ap: CONFIG.actionPoints,
  round: 1,
  selected: 0,    // index of the current player's selected miner
  log: [],
  over: null,     // when the game ends: { winner: 0 | 1 | null, reason }
  spreads: [],    // veins that grow at the end of this round: { r, c, type, from: { r, c } }
  mode: null,     // 'blast' while choosing where to use Dynamite
  event: 'quiet', // this round's event card (a key of CONFIG.events)
  deck: [],       // event cards still to draw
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

// Random board, mirrored through the centre so both camps face the same mountain.
function generateBoard() {
  const N = CONFIG.boardSize;
  const board = Array.from({ length: N }, () => Array(N).fill(null));
  const setPair = (r, c, type) => {
    board[r][c] = { type, revealed: false, uses: 0 };
    board[N - 1 - r][N - 1 - c] = { type, revealed: false, uses: 0 };
  };

  CONFIG.players.forEach((p, i) => {
    board[p.start.r][p.start.c] = { type: 'camp', owner: i, revealed: true, uses: 0 };
  });

  // Half of every tile count goes in the bag; each draw fills a mirrored pair.
  const bag = [];
  for (const [type, count] of Object.entries(CONFIG.tileCounts)) {
    for (let i = 0; i < count / 2; i++) bag.push(type);
  }

  // Tiles next to the camps are always dirt.
  const start = CONFIG.players[0].start;
  for (const n of neighbours(start.r, start.c)) {
    setPair(n.r, n.c, 'dirt');
    bag.splice(bag.indexOf('dirt'), 1);
  }

  shuffle(bag);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (!board[r][c]) setPair(r, c, bag.pop());
    }
  }
  return board;
}

function newGame() {
  state.board = generateBoard();
  state.players = CONFIG.players.map(p => ({
    cash: CONFIG.startCash,
    miners: [{ r: p.start.r, c: p.start.c, ore: { copper: 0, silver: 0, gold: 0 } }],
    upgrades: { pick: false, cart: false, dynamite: 0 },
  }));
  state.current = 0;
  state.ap = CONFIG.actionPoints;
  state.round = 1;
  state.selected = 0;
  state.log = [];
  state.over = null;
  state.mode = null;
  state.fx = freshFx();
  state.deck = [];
  chooseSpreads();
  addLog('Round 1. Player 1 goes first.');
  startEvent();
  render();
}

function addLog(text) {
  state.log.unshift(text);
  state.log.length = Math.min(state.log.length, 8);
}

// ---------------------------------------------------------------- rules

const me = () => state.players[state.current];
const selectedMiner = () => me().miners[state.selected];
const playerName = i => CONFIG.players[i].name;

const currentEvent = () => CONFIG.events[state.event] || {};
const price = type => (currentEvent().prices || {})[type] || CONFIG.ore[type].price;
const capacity = player => player.upgrades.cart ? CONFIG.carry.withCart : CONFIG.carry.base;
const carried = miner => miner.ore.copper + miner.ore.silver + miner.ore.gold;
const cargoValue = miner => Object.entries(miner.ore).reduce((sum, [type, n]) => sum + n * price(type), 0);
const wages = player => player.miners.length * CONFIG.wagePerMiner * (currentEvent().wageFactor || 1);

// How much ore a Mine action would take right now (0 = can't mine).
function mineAmount() {
  if (state.over || state.ap <= 0) return 0;
  const m = selectedMiner();
  const tile = state.board[m.r][m.c];
  if (!isOre(tile.type)) return 0;
  const perAction = me().upgrades.pick ? 2 : 1;
  return Math.max(0, Math.min(perAction, capacity(me()) - carried(m)));
}

function canHaul() {
  if (state.over || state.ap <= 0) return false;
  const m = selectedMiner();
  const tile = state.board[m.r][m.c];
  return tile.type === 'camp' && tile.owner === state.current && carried(m) > 0;
}

// What the selected miner can do to each neighbouring tile: 'move' or 'dig'.
function targets() {
  const result = {};
  if (state.over || state.ap <= 0 || state.mode) return result;
  const m = selectedMiner();
  for (const n of neighbours(m.r, m.c)) {
    const tile = state.board[n.r][n.c];
    if (!tile.revealed || tile.type === 'stone') result[n.r + ',' + n.c] = 'dig';
    else if (tile.type === 'camp' && tile.owner !== state.current) continue;
    else result[n.r + ',' + n.c] = 'move';
  }
  return result;
}

function move(r, c) {
  const m = selectedMiner();
  m.r = r;
  m.c = c;
  state.ap--;
  fx.sound('step');
}

function dig(r, c) {
  const tile = state.board[r][c];
  const where = tileName(r, c);
  const who = CONFIG.players[state.current].name;
  state.ap--;
  fx.tile(r, c, 'flip');

  if (tile.revealed && tile.type === 'stone') {
    tile.type = 'dirt';
    fx.sound('clank');
    addLog(`${who} broke through the stone at ${where}.`);
    return;
  }

  tile.revealed = true;
  if (tile.type === 'cavein') {
    tile.type = 'dirt';
    fx.tile(r, c, 'cave');
    fx.sound('cave');
    state.fx.shake = true;
    addLog(`Cave-in at ${where}! ${who}'s turn ends.`);
    endTurn();
  } else if (tile.type === 'stone') {
    fx.sound('clank');
    addLog(`${who} hit stone at ${where}. Dig again to clear it.`);
  } else if (isOre(tile.type)) {
    fx.sound('strike');
    fx.float(r, c, `${CONFIG.ore[tile.type].label}!`, tile.type);
    addLog(`${who} struck ${CONFIG.ore[tile.type].label.toLowerCase()} at ${where}!`);
  } else {
    fx.sound('dig');
    addLog(`${who} dug out dirt at ${where}.`);
  }
}

function mine() {
  const amount = mineAmount();
  if (!amount) return;
  const m = selectedMiner();
  const tile = state.board[m.r][m.c];
  const where = tileName(m.r, m.c);
  const metal = tile.type;
  m.ore[metal] += amount;
  tile.uses++;
  state.ap--;
  fx.sound('mine');
  fx.float(m.r, m.c, `+${amount} ${metal}`, metal);
  addLog(`${playerName(state.current)} mined ${amount} ${metal} at ${where}.`);
  if (tile.uses >= CONFIG.veinUses) {
    tile.type = 'dirt';
    tile.uses = 0;
    addLog(`The ${metal} vein at ${where} has run dry.`);
  }
}

function haul() {
  if (!canHaul()) return;
  const m = selectedMiner();
  const value = cargoValue(m);
  const count = carried(m);
  me().cash += value;
  m.ore = { copper: 0, silver: 0, gold: 0 };
  state.ap--;
  fx.sound('sell');
  fx.float(m.r, m.c, `+$${value}`, 'cash');
  state.fx.cash = state.current;
  addLog(`${playerName(state.current)} sold ${count} ore for $${value}.`);
  if (me().cash >= CONFIG.winCash) {
    gameOver(state.current, `${playerName(state.current)} reached $${me().cash.toLocaleString()}.`);
  }
}

// ---------------------------------------------------------------- veins

// At the start of each round, every face-up vein picks a neighbour to grow into.
function chooseSpreads() {
  const N = CONFIG.boardSize;
  const taken = new Set();
  state.spreads = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const tile = state.board[r][c];
      if (!tile.revealed || !isOre(tile.type)) continue;
      if (state.round % CONFIG.ore[tile.type].spreadEvery !== 0) continue;
      const options = neighbours(r, c).filter(n => {
        const t = state.board[n.r][n.c];
        return !taken.has(n.r + ',' + n.c) && t.type !== 'camp' && !isOre(t.type) &&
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
    if (target.type === 'camp' || isOre(target.type)) continue;
    target.type = s.type;
    target.uses = 0;
    fx.tile(s.r, s.c, 'grow');
    addLog(`${CONFIG.ore[s.type].label} spread to ${tileName(s.r, s.c)}${target.revealed ? '' : ' (still face-down)'}.`);
  }
  state.spreads = [];
}

// ---------------------------------------------------------------- shop

function canBuy(key) {
  if (state.over) return false;
  const p = me();
  if (p.cash < CONFIG.upgrades[key].price) return false;
  if (key === 'pick') return !p.upgrades.pick;
  if (key === 'cart') return !p.upgrades.cart;
  if (key === 'miner') return p.miners.length < CONFIG.maxMiners;
  return true;
}

function buy(key) {
  if (!canBuy(key)) return;
  const p = me();
  const start = CONFIG.players[state.current].start;
  p.cash -= CONFIG.upgrades[key].price;
  if (key === 'pick') p.upgrades.pick = true;
  if (key === 'cart') p.upgrades.cart = true;
  if (key === 'dynamite') p.upgrades.dynamite++;
  if (key === 'miner') p.miners.push({ r: start.r, c: start.c, ore: { copper: 0, silver: 0, gold: 0 } });
  fx.sound('buy');
  addLog(`${playerName(state.current)} bought ${key === 'dynamite' ? 'a stick of Dynamite' : 'a ' + CONFIG.upgrades[key].label}.`);
}

// ---------------------------------------------------------------- dynamite

// Tiles that can be the centre of a blast: up to 2 steps from one of your miners.
function blastCentres() {
  const result = {};
  if (state.over || state.ap <= 0 || !me().upgrades.dynamite) return result;
  const N = CONFIG.boardSize;
  for (const m of me().miners) {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (Math.abs(r - m.r) + Math.abs(c - m.c) <= 2) result[r + ',' + c] = true;
      }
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

function blast(r, c) {
  if (!blastCentres()[r + ',' + c]) return;
  const rival = 1 - state.current;
  const area = blastArea(r, c);
  let sentHome = 0;
  for (const { r: y, c: x } of area) {
    const tile = state.board[y][x];
    if (tile.type === 'camp') continue;
    fx.tile(y, x, 'blast');
    tile.revealed = true;
    if (tile.type === 'stone' || tile.type === 'cavein') tile.type = 'dirt';
  }
  const camp = CONFIG.players[rival].start;
  for (const m of state.players[rival].miners) {
    if (state.board[m.r][m.c].type === 'camp') continue;
    if (area.some(a => a.r === m.r && a.c === m.c)) {
      m.r = camp.r;
      m.c = camp.c;
      m.ore = { copper: 0, silver: 0, gold: 0 };
      sentHome++;
    }
  }
  me().upgrades.dynamite--;
  state.ap--;
  state.mode = null;
  state.fx.shake = true;
  fx.sound('blast');
  fx.float(r, c, 'BOOM!', 'boom');
  addLog(`BOOM! ${playerName(state.current)} blasted around ${tileName(r, c)}.` +
    (sentHome ? ` ${playerName(rival)}'s miner was sent home and lost its load.` : ''));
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

// Runs at the start of every round, after the vein spreads are chosen.
function startEvent() {
  state.event = drawEvent();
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
      addLog(`The assayer marked ${tileName(r, c)}: ${tileLabel(t)}.`);
    });
  }

  if (state.event === 'rockslide') {
    const open = [];
    state.board.forEach((row, r) => row.forEach((t, c) => {
      const occupied = state.players.some(p => p.miners.some(m => m.r === r && m.c === c));
      if (t.revealed && t.type === 'dirt' && !occupied) open.push({ r, c });
    }));
    if (open.length) {
      const { r, c } = open[Math.floor(Math.random() * open.length)];
      state.board[r][c].type = 'stone';
      fx.tile(r, c, 'cave');
      addLog(`Rocks filled ${tileName(r, c)}.`);
    } else {
      addLog('The rockslide missed every tunnel.');
    }
  }
}

// ---------------------------------------------------------------- end of game

function gameOver(winner, reason) {
  state.over = { winner, reason };
  state.ap = 0;
  fx.sound('win');
  addLog(winner === null ? `Game over: a draw. ${reason}` : `Game over: ${playerName(winner)} wins! ${reason}`);
}

// Runs after Player 2's turn: wages, bankruptcy and the round limit.
function endRound() {
  applySpreads();
  const before = state.players.map(p => p.cash);
  const broke = [];
  state.players.forEach((p, i) => {
    const due = wages(p);
    if (p.cash < due) broke.push(i);
    p.cash = Math.max(0, p.cash - due);
  });
  addLog(`Wages paid: Player 1 −$${wages(state.players[0])}, Player 2 −$${wages(state.players[1])}.`);

  if (broke.length === 1) {
    const loser = broke[0];
    gameOver(1 - loser, `${playerName(loser)} couldn't pay wages and went bankrupt.`);
  } else if (broke.length === 2) {
    if (before[0] === before[1]) gameOver(null, 'Both players went bankrupt with the same cash.');
    else {
      const winner = before[0] > before[1] ? 0 : 1;
      gameOver(winner, `Both went bankrupt, but ${playerName(winner)} had more cash before wages.`);
    }
  } else if (state.round >= CONFIG.maxRounds) {
    const [a, b] = state.players.map(p => p.cash);
    if (a === b) gameOver(null, `Round ${CONFIG.maxRounds} ended with both players on $${a}.`);
    else {
      const winner = a > b ? 0 : 1;
      gameOver(winner, `Round ${CONFIG.maxRounds} ended and ${playerName(winner)} had the most cash.`);
    }
  }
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
    startEvent();
  } else {
    fx.sound('turn');
  }
  state.ap = CONFIG.actionPoints;
  state.selected = 0;
  state.mode = null;
  addLog(`${CONFIG.players[state.current].name}'s turn.`);
}

function onTileClick(r, c) {
  if (state.over) return;
  if (state.mode === 'blast') {
    if (blastCentres()[r + ',' + c]) blast(r, c);
    else state.mode = null;   // clicking elsewhere cancels
    render();
    return;
  }
  // Clicking one of your own miners selects it.
  const own = me().miners.findIndex(m => m.r === r && m.c === c);
  if (own >= 0 && own !== state.selected) {
    state.selected = own;
    render();
    return;
  }
  const action = targets()[r + ',' + c];
  if (action === 'move') move(r, c);
  else if (action === 'dig') dig(r, c);
  else return;
  render();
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

function tileArt(tile) {
  if (!tile.revealed) {
    // Unexplored rock, in the dark.
    return '<rect width="60" height="60" fill="#3A2C20"/><rect width="60" height="60" fill="url(#hatch)"/>' +
      `<path d="M9 22 Q16 16 24 21 M36 44 Q44 38 52 43 M40 12 Q46 9 50 13" stroke="${INK}" stroke-opacity=".55" stroke-width="1.2" fill="none"/>`;
  }
  switch (tile.type) {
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

function tileLabel(tile) {
  if (!tile.revealed) return 'face-down';
  if (tile.type === 'camp') return CONFIG.players[tile.owner].camp;
  if (isOre(tile.type)) return CONFIG.ore[tile.type].label.toLowerCase() + ' vein';
  return tile.type;
}

// A painted wooden token with the player's number, so colour isn't the only clue.
function minerToken(playerIndex) {
  return `<span class="miner" style="background:${CONFIG.players[playerIndex].color}" aria-hidden="true">${playerIndex + 1}</span>`;
}

function renderBoard() {
  const N = CONFIG.boardSize;
  const tgt = targets();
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
      const isSel = sel.r === r && sel.c === c && !state.mode;
      let tokens = '';
      let who = [];
      state.players.forEach((p, i) => p.miners.forEach(m => {
        if (m.r === r && m.c === c) { tokens += minerToken(i); who.push(CONFIG.players[i].name + ' miner'); }
      }));

      let label = `${tileName(r, c)}, ${tileLabel(tile)}`;
      if (who.length) label += `, ${who.join(', ')}`;
      if (action === 'move') label += ', click to move here (1 AP)';
      if (action === 'dig') label += ', click to dig (1 AP)';
      if (action === 'blast') label += ', click to blast here (1 AP)';
      if (spread) label += `, ${spread} spreads here at the end of the round`;

      const effect = state.fx.tiles[key];
      const classes = ['tile', action ? 't-' + action : '', isSel ? 'sel' : '', effect ? 'fx-' + effect : ''].join(' ');
      const uses = isOre(tile.type) && tile.revealed && tile.uses > 0
        ? `<span class="uses">${tile.uses}/${CONFIG.veinUses}</span>` : '';
      const spreadArt = spread
        ? `<rect x="3" y="3" width="54" height="54" rx="5" fill="none" stroke="${CONFIG.ore[spread].color}" stroke-width="2.5" stroke-dasharray="5 4"/>`
        : '';

      tiles += `<button class="${classes}" data-r="${r}" data-c="${c}" aria-label="${label}" title="${label}">` +
        `<svg viewBox="0 0 60 60" aria-hidden="true">${tileArt(tile)}${spreadArt}</svg>${uses}` +
        (tokens ? `<span class="miners">${tokens}</span>` : '') + '</button>';
    }
  }

  // Floating text ("+2 gold", "+$90", "BOOM!") rises from the tile where it happened.
  // A tile's top-left corner sits 14px (frame + board padding) plus 64px per step.
  const floats = state.fx.floats.map(f =>
    `<span class="float float-${f.kind}" style="left:${14 + f.c * 64 + 30}px; top:${14 + f.r * 64 + 10}px">${f.text}</span>`).join('');

  document.getElementById('board-wrap').innerHTML = `
    <div class="col-labels"><span></span>${[...LETTERS].map(l => `<span>${l}</span>`).join('')}</div>
    <div class="board-row">
      <div class="row-labels">${Array.from({ length: N }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>
      <div class="board-frame${state.fx.shake ? ' fx-shake' : ''}">
        <div id="board" class="board">${tiles}</div>
        <div class="floats" aria-hidden="true">${floats}</div>
      </div>
    </div>
    <p class="legend muted">${state.mode === 'blast'
      ? 'Red outline: blast centre. Hover to see the 3×3 area. Click anywhere else to cancel.'
      : 'Gold outline: move there. Copper outline: dig it. Dashed outline: a vein grows here at the end of the round.'}</p>`;
}

// While choosing a blast, light up the 3×3 area under the pointer or keyboard focus.
function previewBlast(e) {
  if (state.mode !== 'blast') return;
  document.querySelectorAll('.tile.in-blast').forEach(t => t.classList.remove('in-blast'));
  const btn = e.target.closest && e.target.closest('.tile.t-blast');
  if (!btn) return;
  for (const { r, c } of blastArea(Number(btn.dataset.r), Number(btn.dataset.c))) {
    document.querySelector(`.tile[data-r="${r}"][data-c="${c}"]`).classList.add('in-blast');
  }
}

function cartText(player) {
  const totals = { copper: 0, silver: 0, gold: 0 };
  player.miners.forEach(m => { for (const k in totals) totals[k] += m.ore[k]; });
  const parts = Object.entries(totals).filter(([, n]) => n > 0)
    .map(([k, n]) => `<span style="color:${CONFIG.ore[k].ink}">${n} ${k}</span>`);
  return parts.length ? parts.join(' · ') : '<span class="muted">Empty</span>';
}

function renderPlayers() {
  document.getElementById('players').innerHTML = state.players.map((p, i) => {
    const info = CONFIG.players[i];
    const active = i === state.current && !state.over;
    const pct = Math.max(0, Math.min(100, Math.round(p.cash / CONFIG.winCash * 100)));
    const chips = [];
    if (p.upgrades.pick) chips.push('Steel Pick');
    if (p.upgrades.cart) chips.push('Mine Cart');
    if (p.upgrades.dynamite) chips.push(`Dynamite ×${p.upgrades.dynamite}`);
    return `
      <section class="card player-card${active ? ' active' : ''}" style="--pc:${info.color}">
        <div class="card-head">
          <h2 style="color:${info.color}">${info.name} · ${info.camp}</h2>
          ${active ? '<span class="stamp">Your turn</span>' : '<span class="waiting">Waiting</span>'}
        </div>
        <div class="cash${state.fx.cash === i ? ' fx-pop' : ''}">$${p.cash.toLocaleString()}</div>
        <div>
          <div class="bar"><div style="width:${pct}%"></div></div>
          <p class="muted small bar-note">${pct}% of the way to $${CONFIG.winCash.toLocaleString()}</p>
        </div>
        <dl class="stats">
          <div><dt>Miners</dt><dd>${p.miners.length}</dd></div>
          <div><dt>Wages</dt><dd>−$${wages(p)} / round${currentEvent().wageFactor ? ' (strike!)' : ''}</dd></div>
          <div class="wide"><dt>In cart (up to ${capacity(p)} per miner)</dt><dd>${cartText(p)}</dd></div>
        </dl>
        ${chips.length ? `<div class="chips">${chips.map(c => `<span style="background:${info.chip}">${c}</span>`).join('')}</div>` : ''}
      </section>`;
  }).join('');
}

function renderSide() {
  const info = CONFIG.players[state.current];
  const m = selectedMiner();
  const pips = Array.from({ length: CONFIG.actionPoints }, (_, i) =>
    `<span class="pip${i < state.ap ? ' on' : ''}"></span>`).join('');

  const here = state.board[m.r][m.c];
  const where = `<b>${tileName(m.r, m.c)}</b>`;
  const amount = mineAmount();
  const sticks = me().upgrades.dynamite;
  const canBlast = Object.keys(blastCentres()).length > 0;
  let hint;
  if (state.over) hint = 'Game over.';
  else if (state.mode === 'blast') hint = 'Choose where to blast: any tile up to 2 steps from one of your miners. The 3×3 area around it is blown open, and any rival miner caught in it is sent home.';
  else if (state.ap <= 0) hint = 'No action points left. You can still buy upgrades, then end your turn.';
  else if (amount) hint = `Your miner is on a ${here.type} vein at ${where}. Mine it for ${amount} ore, or move on.`;
  else if (isOre(here.type)) hint = `Your miner's load is full (${carried(m)}/${capacity(me())}). Head back to camp to haul it.`;
  else if (canHaul()) hint = `Your miner is home. Haul to sell ${carried(m)} ore for $${cargoValue(m)}.`;
  else hint = `Your miner is on ${where}. Click a highlighted tile next to it to move or dig.`;
  if (me().miners.length > 1 && !state.mode && !state.over) hint += ' Click your other miner to switch.';
  const haulLabel = canHaul() ? `Haul $${cargoValue(m)}` : 'Haul';
  const mineLabel = amount ? `Mine +${amount}` : 'Mine';
  const blastLabel = state.mode === 'blast' ? 'Cancel blast' : `Blast${sticks ? ' ×' + sticks : ''}`;

  document.getElementById('side').innerHTML = `
    <section class="card">
      <div class="card-head">
        <h2>${info.name}’s actions</h2>
        <div class="pips" aria-label="${state.ap} of ${CONFIG.actionPoints} action points left">${pips}</div>
      </div>
      <p class="muted small">${hint}</p>
      <div class="actions">
        <button class="btn${amount ? ' ready' : ''}" data-action="mine" ${amount ? '' : 'disabled'}>${mineLabel}</button>
        <button class="btn${canHaul() ? ' ready' : ''}" data-action="haul" ${canHaul() ? '' : 'disabled'}>${haulLabel}</button>
        <button class="btn${state.mode === 'blast' ? ' danger' : ''}" data-action="blast" ${canBlast || state.mode ? '' : 'disabled'} title="Buy Dynamite in the shop to blast">${blastLabel}</button>
        <button class="btn primary${state.ap === 0 && !state.over ? ' pulse' : ''}" data-action="end" ${state.over ? 'disabled' : ''}>End turn</button>
      </div>
    </section>
    ${eventCard()}
    <section class="card">
      <h2>Mine log</h2>
      <ol class="log">${state.log.map(l => `<li>${l}</li>`).join('')}</ol>
    </section>`;
}

// This round's event, printed like a playing card with an engraved picture.
function eventCard() {
  const ev = currentEvent();
  return `
    <section class="card event-card${state.fx.card ? ' fx-deal' : ''}" style="--tint:${ev.tint}" aria-label="Event this round: ${ev.title}">
      <div class="event-art">${EVENT_ICONS[state.event] || ''}</div>
      <p class="eyebrow">Event · Round ${state.round}</p>
      <h2 class="event-title">${ev.title}</h2>
      <p class="event-text">${ev.text}</p>
    </section>`;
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

function renderPrices() {
  document.getElementById('prices').innerHTML = Object.entries(CONFIG.ore).map(([type, o]) => {
    const now = price(type);
    const changed = now !== o.price;
    return `<span class="price-chip${changed ? ' changed' : ''}"><b style="color:${o.ink}">${o.label}</b> ` +
      (changed ? `<s>$${o.price}</s> $${now}` : `$${now}`) + '</span>';
  }).join('');
}

// Line drawings for the general store, in the style of old catalogue engravings.
const SHOP_ICONS = (() => {
  const svg = body => `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return {
    pick: svg('<path d="M6 13 Q20 2 34 13" fill="#B8BEC4"/><path d="M6 13 Q20 6 34 13"/><path d="M20 8 L20 37" stroke-width="3.2" stroke="#7A4E28"/><path d="M20 8 L20 37" stroke-width="1"/>'),
    cart: svg('<path d="M5 12 H35 L31 28 H9 Z" fill="#8C6640"/><path d="M8 12 L14 6 L20 10 L26 5 L32 12" fill="#F2C14E"/><circle cx="13" cy="32" r="4" fill="#5E4934"/><circle cx="27" cy="32" r="4" fill="#5E4934"/><path d="M2 37 H38"/>'),
    miner: svg('<path d="M7 27 Q7 11 20 10 Q33 11 33 27 Z" fill="#D8CFC0"/><path d="M4 27 H36 Q36 31 32 31 H8 Q4 31 4 27 Z" fill="#7A3A22"/><rect x="16" y="13" width="8" height="8" rx="2" fill="#C9962B"/><circle cx="20" cy="17" r="2.2" fill="#FFF3C4"/>'),
    dynamite: svg('<rect x="9" y="15" width="7" height="20" rx="1" fill="#B8381F"/><rect x="16.5" y="15" width="7" height="20" rx="1" fill="#B8381F"/><rect x="24" y="15" width="7" height="20" rx="1" fill="#B8381F"/><path d="M8 22 H32" stroke-width="2.4"/><path d="M20 15 Q20 8 26 7 Q30 6 31 3"/><path d="M31 3 l2 -1 M31 3 l1 2 M31 3 l-2 -1" stroke="#E2552F"/>'),
  };
})();

function renderShop() {
  const p = me();
  const who = playerName(state.current);
  document.getElementById('shop').innerHTML = Object.entries(CONFIG.upgrades).map(([key, u]) => {
    let status = '';
    if (key === 'pick' && p.upgrades.pick) status = 'Owned';
    if (key === 'cart' && p.upgrades.cart) status = 'Owned';
    if (key === 'miner' && p.miners.length >= CONFIG.maxMiners) status = `${CONFIG.maxMiners}/${CONFIG.maxMiners} miners`;
    if (key === 'dynamite' && p.upgrades.dynamite) status = `You have ${p.upgrades.dynamite}`;
    const ok = canBuy(key);
    return `<div class="shop-item">
        <div class="shop-head">
          <div class="shop-title">${SHOP_ICONS[key]}<b>${u.label}</b></div>
          ${status ? `<span class="owned" style="--pc:${CONFIG.players[state.current].color}">${status}</span>` : ''}
        </div>
        <span class="muted">${u.text}</span>
        <button class="btn buy" data-action="buy" data-key="${key}" ${ok ? '' : 'disabled'}
          aria-label="${who}: buy ${u.label} for $${u.price}">Buy $${u.price}</button>
      </div>`;
  }).join('');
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
      <p class="muted small">Final cash: Player 1 $${state.players[0].cash.toLocaleString()} · Player 2 $${state.players[1].cash.toLocaleString()}</p>
      <button class="btn primary" data-action="new">New game</button>
    </div>`;
  if (!wasOpen) el.querySelector('button').focus();
}

function render() {
  document.getElementById('round-info').textContent =
    `Round ${state.round} of ${CONFIG.maxRounds} · First to $${CONFIG.winCash.toLocaleString()} wins, or bankrupt your rival`;
  renderPrices();
  renderPlayers();
  renderBoard();
  renderSide();
  renderShop();
  renderOverlay();
  renderMute();

  // Play this action's sounds once, then clear its effects so they don't replay.
  state.fx.sounds.forEach(name => sound.play(name));
  state.fx = freshFx();
}

function renderMute() {
  const btn = document.getElementById('mute');
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(sound.muted));
  btn.textContent = sound.muted ? 'Sound off' : 'Sound on';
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

const ACTIONS = { mine, haul, buy, blast: toggleBlast, end: endTurn, new: newGame, mute: toggleMute };

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled || !ACTIONS[btn.dataset.action]) return;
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
