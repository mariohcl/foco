const LEVELS = {
  facil:   { name: 'Fácil',   size: 4, time: 40, noise: 0, marks: true },
  normal:  { name: 'Normal',  size: 5, time: 40, noise: 1, marks: false },
  dificil: { name: 'Difícil', size: 6, time: 35, noise: 2, marks: false }
};

const COLORS = [1, 2, 3, 4, 5, 6].map((i) => 'var(--num-' + i + ')');
const FLASH = 350;
const HURRY_AT = 10000;
const STORE_KEY = 'foco-records';

const $ = (sel) => document.querySelector(sel);

const el = {
  levels: document.querySelectorAll('.level'),
  info: $('#level-info'),
  hud: $('#hud'),
  target: $('#target'),
  time: $('#time'),
  progress: $('#progress'),
  bar: $('#bar'),
  fill: $('#bar-fill'),
  warn: $('#warn'),
  board: $('#board'),
  startScreen: $('#start-screen'),
  countScreen: $('#count-screen'),
  count: $('#count'),
  grid: $('#grid'),
  results: $('#results'),
  start: $('#start'),
  again: $('#again'),
  restart: $('#restart'),
  best: $('#best'),
  live: $('#live'),
  resTitle: $('#res-title'),
  newBest: $('#new-best'),
  rFound: $('#r-found'),
  rPct: $('#r-pct'),
  rErrors: $('#r-errors'),
  rTime: $('#r-time'),
  rAvg: $('#r-avg'),
  rSlow: $('#r-slow')
};

let level = 'facil';
let state = 'idle';
let game = null;
let run = 0;
let timers = [];
let tickId = null;

function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function saveRecords() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(records));
  } catch (e) {}
}

let records = loadRecords();

function isBetter(a, b) {
  if (!b || typeof b.found !== 'number') return true;
  if (a.found !== b.found) return a.found > b.found;
  if (a.errors !== b.errors) return a.errors < b.errors;
  return (a.last ?? Infinity) < (b.last ?? Infinity);
}

function secs(ms) {
  return (Math.max(0, ms) / 1000).toFixed(1).replace('.', ',') + ' s';
}

function secsLeft(ms) {
  const tenths = Math.ceil(Math.max(0, ms) / 100);
  return (tenths / 10).toFixed(1).replace('.', ',') + ' s';
}

function errorsText(n) {
  return n === 1 ? '1 error' : n + ' errores';
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function say(msg) {
  el.live.textContent = '';
  setTimeout(() => { el.live.textContent = msg; }, 50);
}

function later(fn, ms) {
  timers.push(setTimeout(fn, ms));
}

function stopTimers() {
  timers.forEach(clearTimeout);
  timers = [];
  clearInterval(tickId);
  tickId = null;
}

function cfg() {
  return LEVELS[level];
}

function total() {
  return cfg().size * cfg().size;
}

function drawTime(left) {
  const limit = cfg().time * 1000;
  el.time.textContent = secsLeft(left);
  el.fill.style.transform = 'scaleX(' + Math.min(1, Math.max(0, left / limit)) + ')';

  const hurry = state === 'playing' && left <= HURRY_AT;
  el.bar.classList.toggle('hurry', hurry);
  el.time.classList.toggle('hurry', hurry);
  el.warn.classList.toggle('show', hurry);

  if (hurry && !game.warned) {
    game.warned = true;
    say('Quedan 10 segundos');
  }
}

function drawHud() {
  if (state === 'playing') {
    el.target.textContent = game.next;
    el.progress.textContent = game.hits.length + '/' + game.total;
  } else if (state === 'idle') {
    el.target.textContent = '–';
    el.progress.textContent = '0/' + total();
  }
}

function drawLevel() {
  const c = cfg();
  const extra = [
    c.marks ? 'Los que encuentras quedan marcados.' : 'Los encontrados no quedan marcados.',
    c.noise === 2 ? 'Números girados, de distinto tamaño y color.' : ''
  ].join(' ');

  el.info.textContent = total() + ' números en ' + c.time + ' segundos. ' + extra;
  el.levels.forEach((b) => b.setAttribute('aria-pressed', b.dataset.level === level));
}

function drawBest() {
  const b = records[level];
  if (!b || typeof b.found !== 'number') {
    el.best.textContent = 'Todavía no tienes marca en ' + cfg().name + '.';
    return;
  }
  let txt = 'Tu mejor en ' + cfg().name + ': ' + b.found + '/' + total() + ', ' + errorsText(b.errors);
  if (b.completed) txt += ', en ' + secs(b.time);
  el.best.textContent = txt + '.';
}

function lockLevels(on) {
  el.levels.forEach((b) => { b.disabled = on; });
}

function styleCell(span, noise) {
  if (noise === 1) {
    span.style.setProperty('--s', rand(0.88, 1.1).toFixed(2));
    span.style.setProperty('--w', pick([500, 700]));
  }
  if (noise === 2) {
    span.style.setProperty('--r', rand(-12, 12).toFixed(1) + 'deg');
    span.style.setProperty('--s', rand(0.78, 1.15).toFixed(2));
    span.style.setProperty('--w', pick([400, 500, 800]));
  }
}

function buildGrid() {
  const c = cfg();
  const nums = [];
  for (let i = 1; i <= total(); i++) nums.push(i);
  shuffle(nums);

  el.grid.style.setProperty('--n', c.size);
  el.board.style.setProperty('--n', c.size);
  el.grid.innerHTML = '';

  nums.forEach((n) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cell';
    btn.dataset.n = n;
    if (c.noise === 1) btn.style.setProperty('--c', pick(COLORS.slice(0, 3)));
    if (c.noise === 2) btn.style.setProperty('--c', pick(COLORS));

    const span = document.createElement('span');
    span.textContent = n;
    styleCell(span, c.noise);

    btn.appendChild(span);
    el.grid.appendChild(btn);
  });
}

function flash(btn, cls) {
  btn.classList.remove('ok', 'bad');
  void btn.offsetWidth;
  btn.classList.add(cls);
  clearTimeout(btn._t);
  btn._t = setTimeout(() => btn.classList.remove(cls), FLASH);
}

function startCountdown() {
  if (state !== 'idle') return;
  state = 'countdown';
  const id = ++run;

  lockLevels(true);
  el.startScreen.hidden = true;
  el.results.hidden = true;
  el.countScreen.hidden = false;
  el.restart.hidden = false;

  if (el.board.getBoundingClientRect().bottom > window.innerHeight) {
    el.hud.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const steps = ['3', '2', '1', '¡Ya!'];
  steps.forEach((s, i) => {
    later(() => {
      if (id !== run) return;
      el.count.textContent = s;
      el.count.classList.remove('pop');
      void el.count.offsetWidth;
      el.count.classList.add('pop');
      say(s);
    }, i * 800);
  });

  later(() => { if (id === run) play(); }, steps.length * 800 - 200);
}

function play() {
  const c = cfg();
  buildGrid();

  const now = performance.now();
  game = {
    total: total(),
    limit: c.time * 1000,
    start: now,
    end: now + c.time * 1000,
    next: 1,
    hits: [],
    errors: 0,
    warned: false
  };
  state = 'playing';

  el.countScreen.hidden = true;
  el.grid.hidden = false;

  drawHud();
  drawTime(game.limit);

  tickId = setInterval(tick, 100);
  const id = run;
  later(() => { if (id === run) tick(); }, game.limit + 30);
  say('Busca el 1');
}

function tick() {
  if (state !== 'playing') return;
  const left = game.end - performance.now();
  if (left <= 0) {
    finish(false);
    return;
  }
  drawTime(left);
}

function pickCell(btn) {
  if (state !== 'playing') return;

  const now = performance.now();
  if (now >= game.end) {
    finish(false);
    return;
  }

  const n = Number(btn.dataset.n);
  if (n === game.next) {
    game.hits.push(now - game.start);
    game.next++;
    flash(btn, 'ok');
    if (cfg().marks) btn.classList.add('found');

    if (game.hits.length === game.total) {
      finish(true);
      return;
    }
    drawHud();
    say('Busca el ' + game.next);
  } else {
    game.errors++;
    flash(btn, 'bad');
    say('Ese no. Busca el ' + game.next);
  }
}

function finish(completed) {
  if (state !== 'playing') return;
  state = 'done';
  stopTimers();
  lockLevels(false);

  const hits = game.hits;
  const found = hits.length;
  const last = found ? hits[found - 1] : null;
  const time = completed ? last : game.limit;

  let slowIdx = -1;
  let slowMs = -1;
  hits.forEach((t, i) => {
    const gap = t - (i ? hits[i - 1] : 0);
    if (gap > slowMs) { slowMs = gap; slowIdx = i; }
  });

  const entry = {
    found: found,
    errors: game.errors,
    completed: completed,
    time: Math.round(time),
    last: last === null ? null : Math.round(last)
  };
  const newBest = found > 0 && isBetter(entry, records[level]);
  if (newBest) {
    records[level] = entry;
    saveRecords();
  }

  el.grid.hidden = true;
  el.grid.innerHTML = '';
  el.restart.hidden = true;
  el.results.hidden = false;

  el.target.textContent = '–';
  el.progress.textContent = found + '/' + game.total;
  el.time.textContent = secsLeft(game.limit - time);
  el.bar.classList.remove('hurry');
  el.time.classList.remove('hurry');
  el.warn.classList.remove('show');

  el.resTitle.textContent = completed ? '¡Los encontraste todos!' : 'Se acabó el tiempo';
  el.newBest.hidden = !newBest;
  el.rFound.textContent = found + ' de ' + game.total;
  el.rPct.textContent = Math.round(found / game.total * 100) + ' %';
  el.rErrors.textContent = game.errors;
  el.rTime.textContent = secs(time);
  el.rAvg.textContent = found ? secs(last / found) : 'Sin datos';
  el.rSlow.textContent = slowIdx < 0 ? 'Sin datos' : 'El ' + (slowIdx + 1) + ' (' + secs(slowMs) + ')';

  el.resTitle.focus();
  game = null;
}

function reset() {
  run++;
  stopTimers();
  state = 'idle';
  game = null;

  el.grid.hidden = true;
  el.grid.innerHTML = '';
  el.countScreen.hidden = true;
  el.results.hidden = true;
  el.restart.hidden = true;
  el.startScreen.hidden = false;
  el.newBest.hidden = true;
  el.bar.classList.remove('hurry');
  el.time.classList.remove('hurry');
  el.warn.classList.remove('show');

  lockLevels(false);
  drawLevel();
  drawHud();
  el.time.textContent = secsLeft(cfg().time * 1000);
  el.fill.style.transform = 'scaleX(1)';
  drawBest();
}

el.levels.forEach((b) => {
  b.addEventListener('click', () => {
    if (state !== 'idle' && state !== 'done') return;
    level = b.dataset.level;
    reset();
  });
});

el.start.addEventListener('click', startCountdown);
el.again.addEventListener('click', () => {
  reset();
  el.start.focus();
});
el.restart.addEventListener('click', () => {
  reset();
  el.start.focus();
});

el.grid.addEventListener('click', (e) => {
  const btn = e.target.closest('.cell');
  if (btn) pickCell(btn);
});
el.grid.addEventListener('dblclick', (e) => e.preventDefault());

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tick();
});

reset();
