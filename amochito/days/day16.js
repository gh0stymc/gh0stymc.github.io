const DEV = (() => {
  try { return new URLSearchParams(location.search).has('dev'); }
  catch { return false; }
})();
const SIZE = 7;
const TOTAL = SIZE * SIZE;
const KEY = `amochito-2026-pipes${DEV ? '-dev' : ''}`;
const HINTS = 3;
const SOURCE = 0;
const STEPS = 4;

// dr, dc, bit propio, bit del vecino
const DIRS = [
  [-1, 0, 1, 4],
  [0, 1, 2, 8],
  [1, 0, 4, 1],
  [0, -1, 8, 2]
];

const PATHS = {
  1: 'M50 0V50',
  2: 'M50 50H100',
  4: 'M50 50V100',
  8: 'M0 50H50',
  5: 'M50 0V100',
  10: 'M0 50H100',
  3: 'M50 0V50H100',
  6: 'M100 50H50V100',
  12: 'M50 100V50H0',
  9: 'M0 50H50V0'
};

let activeCleanup = null;

function indexOf(row, col) {
  return row * SIZE + col;
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function rotate(mask, times) {
  let result = mask;
  for (let i = 0; i < times; i++) result = ((result << 1) & 15) | ((result >> 3) & 1);
  return result;
}

function isCorner(cell) {
  const row = Math.floor(cell / SIZE);
  const col = cell % SIZE;
  return (row === 0 || row === SIZE - 1) && (col === 0 || col === SIZE - 1);
}

// Camino hamiltoniano: recorre las 49 casillas sin repetir ninguna.
function buildPath() {
  for (let attempt = 0; attempt < 700; attempt++) {
    const seen = new Uint8Array(TOTAL);
    const path = [];
    let budget = 250000;

    const onward = (row, col) => {
      let count = 0;
      for (const [dr, dc] of DIRS) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && !seen[indexOf(nr, nc)]) count++;
      }
      return count;
    };

    const walk = (row, col) => {
      if (budget-- <= 0) return false;
      const cell = indexOf(row, col);
      seen[cell] = 1;
      path.push(cell);
      if (path.length === TOTAL) return true;

      const options = [];
      for (const [dr, dc] of DIRS) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE || seen[indexOf(nr, nc)]) continue;
        options.push([nr, nc, onward(nr, nc)]);
      }
      shuffle(options);
      options.sort((a, b) => a[2] - b[2]);

      for (const [nr, nc] of options) if (walk(nr, nc)) return true;
      path.pop();
      seen[cell] = 0;
      return false;
    };

    if (walk(0, 0) && isCorner(path[TOTAL - 1])) return path;
  }

  // Reserva: serpiente por filas. Siempre válida y siempre termina en esquina.
  const fallback = [];
  for (let row = 0; row < SIZE; row++) {
    for (let step = 0; step < SIZE; step++) {
      const col = row % 2 === 0 ? step : SIZE - 1 - step;
      fallback.push(indexOf(row, col));
    }
  }
  return fallback;
}

function generate() {
  const path = buildPath();
  const masks = new Array(TOTAL).fill(0);

  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const ar = Math.floor(a / SIZE);
    const ac = a % SIZE;
    const br = Math.floor(b / SIZE);
    const bc = b % SIZE;
    if (br === ar - 1) { masks[a] |= 1; masks[b] |= 4; }
    else if (br === ar + 1) { masks[a] |= 4; masks[b] |= 1; }
    else if (bc === ac + 1) { masks[a] |= 2; masks[b] |= 8; }
    else { masks[a] |= 8; masks[b] |= 2; }
  }

  const base = [];
  const sol = [];
  const rot = [];

  for (let i = 0; i < TOTAL; i++) {
    const mask = masks[i];
    let piece;
    let answer;
    if (mask === 1 || mask === 2 || mask === 4 || mask === 8) {
      piece = 1;
      answer = [1, 2, 4, 8].indexOf(mask);
    } else if (mask === 5 || mask === 10) {
      piece = 5;
      answer = mask === 5 ? 0 : 1;
    } else {
      piece = 3;
      answer = [3, 6, 12, 9].indexOf(mask);
      if (answer < 0) throw new Error(`Tubería imposible en la casilla ${i}`);
    }
    base.push(piece);
    sol.push(answer);
    const steps = piece === 5 ? 2 : STEPS;
    let start = Math.floor(Math.random() * steps);
    if (start === answer) start = (start + 1) % steps;
    rot.push(start);
  }

  return { v: 1, goal: path[TOTAL - 1], base, sol, rot, moves: 0, hints: 0, completed: false };
}

function flood(masks) {
  const wet = new Uint8Array(TOTAL);
  const stack = [SOURCE];
  wet[SOURCE] = 1;

  while (stack.length) {
    const cell = stack.pop();
    const row = Math.floor(cell / SIZE);
    const col = cell % SIZE;
    for (const [dr, dc, bit, opposite] of DIRS) {
      if (!(masks[cell] & bit)) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) continue;
      const next = indexOf(nr, nc);
      if (wet[next]) continue;
      if (masks[next] & opposite) {
        wet[next] = 1;
        stack.push(next);
      }
    }
  }

  return wet;
}

function currentMasks(state) {
  return state.base.map((piece, i) => rotate(piece, state.rot[i]));
}

function wetCount(wet) {
  let count = 0;
  for (const value of wet) count += value;
  return count;
}

function isValid(state) {
  if (!state || state.v !== 1) return false;
  if (!Number.isInteger(state.goal) || state.goal <= 0 || state.goal >= TOTAL || !isCorner(state.goal)) return false;
  if (![state.base, state.sol, state.rot].every(list => Array.isArray(list) && list.length === TOTAL)) return false;
  if (!Number.isInteger(state.moves) || state.moves < 0) return false;
  if (!Number.isInteger(state.hints) || state.hints < 0 || state.hints > HINTS) return false;

  const isStub = mask => (mask & (mask - 1)) === 0;
  if (!isStub(rotate(state.base[SOURCE], state.sol[SOURCE]))) return false;
  if (!isStub(rotate(state.base[state.goal], state.sol[state.goal]))) return false;

  for (let i = 0; i < TOTAL; i++) {
    if (state.base[i] !== 1 && state.base[i] !== 3 && state.base[i] !== 5) return false;
    if (!Number.isInteger(state.sol[i]) || state.sol[i] < 0 || state.sol[i] > 3) return false;
    if (!Number.isInteger(state.rot[i]) || state.rot[i] < 0 || state.rot[i] > 3) return false;
    if (state.base[i] === 5 && state.sol[i] > 1) return false;
    const mask = rotate(state.base[i], state.sol[i]);
    if (!PATHS[mask]) return false;
  }

  return wetCount(flood(state.base.map((piece, i) => rotate(piece, state.sol[i])))) === TOTAL;
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (isValid(saved)) {
      saved.completed = saved.completed === true &&
        wetCount(flood(currentMasks(saved))) === TOTAL;
      return saved;
    }
  } catch { /* Sin partida guardada. */ }
  return generate();
}

function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { /* Se puede jugar en memoria. */ }
}

export function hasPipesVoucher() {
  return load().completed === true;
}

export function renderPipesVoucher(root) {
  if (!hasPipesVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket pipes-ticket"><small>LA DUCHITA · DÍA 16</small><strong>Vale por una duchita juntitos 😋</strong>Sin fecha de caducidad · 1 uso</div>');
}

function svgMarkup(mask) {
  const d = PATHS[mask];
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <path class="pipe-shadow" d="${d}"></path>
    <path class="pipe-body" d="${d}"></path>
    <path class="pipe-shine" d="${d}"></path>
    <path class="pipe-water" d="${d}"></path>
  </svg>`;
}

function badgeMarkup(cell, goal) {
  if (cell === SOURCE) {
    return `<span class="pipe-badge pipe-badge-source" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d="M12 21C12 21 3 15 3 9.2 3 6 5.3 4 7.9 4c1.6 0 3.1 1 4.1 2.5C13 5 14.5 4 16.1 4 18.7 4 21 6 21 9.2 21 15 12 21 12 21Z" fill="currentColor"/></svg>
    </span>`;
  }
  if (cell === goal) {
    return `<span class="pipe-badge pipe-badge-goal" aria-hidden="true">
      <svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m4 8 8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </span>`;
  }
  return '';
}

function renderGame(root) {
  activeCleanup?.();
  const controller = new AbortController();
  const dialog = root.closest('dialog');
  dialog?.classList.add('pipes-dialog');

  let state = load();
  let wet = flood(currentMasks(state));

  function cleanup() {
    controller.abort();
    dialog?.classList.remove('pipes-dialog');
    if (activeCleanup === cleanup) activeCleanup = null;
  }
  activeCleanup = cleanup;
  dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

  root.innerHTML = `<section class="pipes-day">
    <span class="eyebrow">DÍA 16 · LA CITA SECRETA</span>
    <h2>Ni una tubería seca</h2>
    <p class="pipes-intro">El agua entra por el corazón y tiene que recorrer las ${TOTAL} tuberías. Gira las piezas tocándolas: cuando no quede ninguna seca, el sobre se abrirá.</p>
    <div class="pipes-meta">
      <span>DIFICULTAD: MUY ALTA</span>
      <span class="pipes-progress">${wetCount(wet)}/${TOTAL} con agua</span>
    </div>
    <div class="pipes-board" role="group" aria-label="Puzle de tuberías de ${SIZE} por ${SIZE}"></div>
    <p class="pipes-status" aria-live="polite"></p>
    <div class="pipes-actions">
      <button class="action pipes-hint" type="button">Pista · ${HINTS - state.hints}</button>
      <span class="pipes-moves">${state.moves} giros</span>
    </div>
    <div class="pipes-win" hidden>
      <span class="eyebrow">SOBRE ABIERTO</span>
      <h3>El agua ha llegado a todas</h3>
      <p>Dentro del sobre está tu vale: una duchita juntitos 😋. Yo pongo la toalla caliente.</p>
      <div class="ticket pipes-ticket"><small>LA DUCHITA · DÍA 16</small><strong>Vale por una duchita juntitos 😋</strong>Sin fecha de caducidad · 1 uso</div>
      <button class="action pipes-vouchers" type="button">Ver mis vales</button>
    </div>
    ${DEV ? '<button class="pipes-reset" type="button">Reiniciar puzle de prueba</button>' : ''}
  </section>`;

  const board = root.querySelector('.pipes-board');
  board.style.setProperty('--pipes-size', SIZE);
  const progress = root.querySelector('.pipes-progress');
  const status = root.querySelector('.pipes-status');
  const hintButton = root.querySelector('.pipes-hint');
  const movesLabel = root.querySelector('.pipes-moves');
  const winPanel = root.querySelector('.pipes-win');
  const tiles = [];

  for (let cell = 0; cell < TOTAL; cell++) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'pipe-tile';
    tile.dataset.cell = String(cell);
    tile.innerHTML = svgMarkup(rotate(state.base[cell], state.rot[cell])) + badgeMarkup(cell, state.goal);
    board.append(tile);
    tiles.push(tile);
  }

  function paintTile(cell) {
    const tile = tiles[cell];
    const mask = rotate(state.base[cell], state.rot[cell]);
    tile.querySelectorAll('.pipe-shadow, .pipe-body, .pipe-shine, .pipe-water')
      .forEach(path => path.setAttribute('d', PATHS[mask]));
    tile.classList.toggle('is-wet', wet[cell] === 1);
    tile.disabled = state.completed;
    tile.setAttribute('aria-label', `Tubería ${cell + 1}, ${state.rot[cell]} giros`);
  }

  function paint() {
    wet = flood(currentMasks(state));
    for (let cell = 0; cell < TOTAL; cell++) paintTile(cell);
    const count = wetCount(wet);
    progress.textContent = `${count}/${TOTAL} con agua`;
    movesLabel.textContent = `${state.moves} giros`;
    hintButton.textContent = `Pista · ${HINTS - state.hints}`;
    hintButton.disabled = state.completed || state.hints >= HINTS;
    if (state.completed) {
      status.textContent = 'El agua ha llegado a todas. El sobre está abierto.';
      winPanel.hidden = false;
      board.classList.add('is-solved');
    } else if (count > 1) {
      status.textContent = `${count} de ${TOTAL} tuberías con agua.`;
    } else {
      status.textContent = 'El agua aún no ha salido del corazón.';
    }
  }

  function checkWin() {
    if (state.completed) return;
    if (wetCount(wet) !== TOTAL) return;
    state.completed = true;
    save(state);
    paint();
    winPanel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
  }

  function turn(cell) {
    if (state.completed) return;
    const steps = state.base[cell] === 5 ? 2 : STEPS;
    state.rot[cell] = (state.rot[cell] + 1) % steps;
    state.moves += 1;
    save(state);
    paint();
    checkWin();
  }

  function useHint() {
    if (state.completed || state.hints >= HINTS) return;
    const options = [];
    for (let cell = 0; cell < TOTAL; cell++) {
      if (state.rot[cell] === state.sol[cell]) continue;
      const row = Math.floor(cell / SIZE);
      const col = cell % SIZE;
      let touchingWater = false;
      for (const [dr, dc] of DIRS) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) continue;
        if (wet[indexOf(nr, nc)]) touchingWater = true;
      }
      options.push({ cell, touchingWater });
    }
    const pool = options.filter(option => option.touchingWater);
    const chosen = (pool.length ? pool : options)[Math.floor(Math.random() * (pool.length || options.length))];
    if (!chosen) return;

    state.rot[chosen.cell] = state.sol[chosen.cell];
    state.hints += 1;
    save(state);
    paint();
    const tile = tiles[chosen.cell];
    tile.classList.remove('is-hinted');
    void tile.offsetWidth;
    tile.classList.add('is-hinted');
    checkWin();
  }

  board.addEventListener('click', event => {
    const tile = event.target.closest('.pipe-tile');
    if (!tile) return;
    turn(Number(tile.dataset.cell));
  }, { signal: controller.signal });

  hintButton.addEventListener('click', useHint, { signal: controller.signal });

  root.querySelector('.pipes-vouchers').addEventListener('click', () => {
    dialog?.close();
    document.querySelector('#vouchers')?.click();
  }, { signal: controller.signal });

  root.querySelector('.pipes-reset')?.addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch { /* Sin storage. */ }
    renderGame(root);
  }, { signal: controller.signal });

  paint();
  if (state.completed) winPanel.hidden = false;
}

export default {
  title: 'Ni una tubería seca',
  render: renderGame
};
