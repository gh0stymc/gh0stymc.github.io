const DEV = (() => {
  try { return new URLSearchParams(location.search).has('dev'); }
  catch { return false; }
})();
const KEY = `amochito-2026-crossword${DEV ? '-dev' : ''}`;
const HINTS = 3;
const CHECKS = 3;

// Rejilla generada con las palabras del calendario. '.' = casilla negra.
const ROWS = [
  '..........M.N',
  'C....AMOCHITO',
  'I.M.......M.V',
  'TOALLA.V..O.I',
  'A.N...BESOS.E',
  '..T....I....M',
  '.PINGUINITA.B',
  '..T....T....R',
  'D.A.DICIEMBRE',
  'U..C...T.....',
  'CALENDARIO...',
  'H..N...E.....',
  'ABRAZO.SEVERO'
];

const ENTRIES = [
  { num: 1, dir: 'V', r: 0, c: 10, len: 5, clue: 'Lo que pides cuando quieres que no me mueva de tu lado.' },
  { num: 2, dir: 'V', r: 0, c: 12, len: 9, clue: 'El mes en el que empezó todo (23-N).' },
  { num: 3, dir: 'V', r: 1, c: 0, len: 4, clue: 'Lo que te pedí el 23 de noviembre.' },
  { num: 4, dir: 'H', r: 1, c: 5, len: 8, clue: 'Nuestro apodo, el de los dos.' },
  { num: 5, dir: 'V', r: 2, c: 2, len: 7, clue: 'Con ella y una peli, el plan es redondo.' },
  { num: 6, dir: 'H', r: 3, c: 0, len: 6, clue: 'La pongo caliente después de la ducha del día 16.' },
  { num: 7, dir: 'V', r: 3, c: 7, len: 10, clue: 'El día de noviembre que lo cambió todo (en letras).' },
  { num: 8, dir: 'H', r: 4, c: 6, len: 5, clue: 'El día 15 los contabas y salían poquitos.' },
  { num: 9, dir: 'H', r: 6, c: 1, len: 10, clue: 'La palabra secreta que abrió este calendario.' },
  { num: 10, dir: 'V', r: 8, c: 0, len: 5, clue: 'Lo que salió del sobre del día 16, juntitos.' },
  { num: 11, dir: 'H', r: 8, c: 4, len: 9, clue: 'El mes en el que estás abriendo esto.' },
  { num: 12, dir: 'V', r: 9, c: 3, len: 4, clue: 'Plan de invierno; el día 11 salió en la ruleta.' },
  { num: 13, dir: 'H', r: 10, c: 0, len: 10, clue: 'Lo que estás abriendo, casilla a casilla.' },
  { num: 14, dir: 'H', r: 12, c: 0, len: 6, clue: 'Lo primero que te doy cuando te veo.' },
  { num: 15, dir: 'H', r: 12, c: 7, len: 6, clue: 'El amigo que nos llamó justo cuando te pedí salir.' }
];

export const PUZZLE = { rows: ROWS, entries: ENTRIES };

const SIZE = ROWS.length;
const TOTAL = SIZE * SIZE;
const SOLUTION = ROWS.map(row => row.split(''));
const START = new Map();
const MEMBERSHIP = new Map();
const CELLS = [];

for (const entry of ENTRIES) {
  entry.cells = [];
  for (let i = 0; i < entry.len; i++) {
    const r = entry.r + (entry.dir === 'V' ? i : 0);
    const c = entry.c + (entry.dir === 'H' ? i : 0);
    entry.cells.push({ r, c });
    const key = `${r},${c}`;
    if (!MEMBERSHIP.has(key)) MEMBERSHIP.set(key, {});
    MEMBERSHIP.get(key)[entry.dir] = entry;
  }
  const startKey = `${entry.r},${entry.c}`;
  if (!START.has(startKey)) START.set(startKey, entry.num);
}

for (let r = 0; r < SIZE; r++) {
  for (let c = 0; c < SIZE; c++) {
    if (SOLUTION[r][c] !== '.') CELLS.push({ r, c });
  }
}

const PLAYABLE = CELLS.length;
const INDEX = (r, c) => r * SIZE + c;
let activeCleanup = null;

function blank() {
  return { v: 1, letters: Array(TOTAL).fill(''), hints: 0, checks: 0, completed: false };
}

function isLetter(ch) {
  return /^[A-ZÑ]$/.test(ch);
}

function normalize(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-ZÑ]/g, '')
    .slice(-1);
}

function solved(state) {
  return CELLS.every(({ r, c }) => state.letters[INDEX(r, c)] === SOLUTION[r][c]);
}

function filled(state) {
  let count = 0;
  for (const { r, c } of CELLS) if (state.letters[INDEX(r, c)]) count++;
  return count;
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved || saved.v !== 1 || !Array.isArray(saved.letters) || saved.letters.length !== TOTAL) throw new Error('bad');
    if (!saved.letters.every(ch => ch === '' || isLetter(ch))) throw new Error('bad');
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (SOLUTION[r][c] === '.' && saved.letters[INDEX(r, c)]) throw new Error('bad');
      }
    }
    saved.hints = Number.isInteger(saved.hints) ? Math.min(Math.max(0, saved.hints), HINTS) : 0;
    saved.checks = Number.isInteger(saved.checks) ? Math.min(Math.max(0, saved.checks), CHECKS) : 0;
    saved.completed = saved.completed === true && solved(saved);
    return saved;
  } catch {
    return blank();
  }
}

function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { /* Se puede jugar en memoria. */ }
}

export function hasCrosswordVoucher() {
  return load().completed === true;
}

export function renderCrosswordVoucher(root) {
  if (!hasCrosswordVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket cw-ticket"><small>PALABRA A PALABRA · DÍA 17</small><strong>Vale para 10 granitos</strong>Sin fecha de caducidad · 1 uso</div>');
}

function renderGame(root) {
  activeCleanup?.();
  const controller = new AbortController();
  const dialog = root.closest('dialog');
  dialog?.classList.add('crossword-dialog');

  const state = load();
  let active = { r: ENTRIES[0].cells[0].r, c: ENTRIES[0].cells[0].c, dir: ENTRIES[0].dir };
  let wrongTimer = 0;

  function cleanup() {
    controller.abort();
    clearTimeout(wrongTimer);
    dialog?.classList.remove('crossword-dialog');
    if (activeCleanup === cleanup) activeCleanup = null;
  }
  activeCleanup = cleanup;
  dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

  const across = ENTRIES.filter(entry => entry.dir === 'H');
  const down = ENTRIES.filter(entry => entry.dir === 'V');
  const clueMarkup = entry =>
    `<button class="cw-clue" type="button" data-entry="${entry.num}${entry.dir}"><b>${entry.num}</b>${entry.clue}</button>`;

  root.innerHTML = `<section class="cw-day">
    <span class="eyebrow">DÍA 17 · PALABRA A PALABRA</span>
    <h2>El crucigrama de nosotros</h2>
    <p class="cw-intro">15 palabras, ninguna regalada. Tómate tu tiempo: el vale solo aparece cuando esté entero y bien.</p>
    <div class="cw-meta">
      <span>DIFICULTAD: ALTA</span>
      <span class="cw-progress"></span>
    </div>
    <p class="cw-current" aria-live="polite"></p>
    <div class="cw-board" role="group" aria-label="Crucigrama de 13 por 13"></div>
    <div class="cw-actions">
      <button class="action cw-check" type="button">Comprobar · ${CHECKS}</button>
      <button class="action cw-hint" type="button">Pista · ${HINTS}</button>
    </div>
    <div class="cw-clues">
      <section><h3>Horizontales</h3>${across.map(clueMarkup).join('')}</section>
      <section><h3>Verticales</h3>${down.map(clueMarkup).join('')}</section>
    </div>
    <div class="cw-win" hidden>
      <span class="eyebrow">CRUCIGRAMA COMPLETO</span>
      <h3>Palabra a palabra, hasta el final</h3>
      <p>Lo has resuelto entero. Dentro del sobre: un vale para 10 granitos. Sin fecha de caducidad y sin excusas.</p>
      <div class="ticket cw-ticket"><small>PALABRA A PALABRA · DÍA 17</small><strong>Vale para 10 granitos</strong>Sin fecha de caducidad · 1 uso</div>
      <button class="action cw-vouchers" type="button">Ver mis vales</button>
    </div>
    ${DEV ? '<button class="cw-reset" type="button">Reiniciar crucigrama de prueba</button>' : ''}
  </section>`;

  const board = root.querySelector('.cw-board');
  const progress = root.querySelector('.cw-progress');
  const current = root.querySelector('.cw-current');
  const checkButton = root.querySelector('.cw-check');
  const hintButton = root.querySelector('.cw-hint');
  const winPanel = root.querySelector('.cw-win');
  const status = current;
  const inputs = new Map();

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (SOLUTION[r][c] === '.') {
        const black = document.createElement('div');
        black.className = 'cw-black';
        board.append(black);
        continue;
      }
      const slot = document.createElement('div');
      slot.className = 'cw-slot';
      const input = document.createElement('input');
      input.className = 'cw-cell';
      input.type = 'text';
      input.maxLength = 1;
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('autocapitalize', 'characters');
      input.setAttribute('inputmode', 'text');
      input.dataset.r = String(r);
      input.dataset.c = String(c);
      input.setAttribute('aria-label', `Fila ${r + 1}, columna ${c + 1}`);
      slot.append(input);
      const num = START.get(`${r},${c}`);
      if (num) {
        const badge = document.createElement('span');
        badge.className = 'cw-num';
        badge.textContent = String(num);
        badge.setAttribute('aria-hidden', 'true');
        slot.append(badge);
      }
      board.append(slot);
      inputs.set(`${r},${c}`, input);
    }
  }

  function entryOf(r, c, dir) {
    return MEMBERSHIP.get(`${r},${c}`)?.[dir];
  }

  function activeEntry() {
    return entryOf(active.r, active.c, active.dir);
  }

  function focusCell(r, c) {
    const input = inputs.get(`${r},${c}`);
    input?.focus({ preventScroll: true });
    input?.select();
  }

  function select(r, c, dir) {
    if (!MEMBERSHIP.has(`${r},${c}`)) return;
    let nextDir = dir;
    if (!nextDir) {
      nextDir = entryOf(r, c, active.dir) ? active.dir : (entryOf(r, c, 'H') ? 'H' : 'V');
    }
    active = { r, c, dir: nextDir };
    paint();
  }

  function toggleDir() {
    if (entryOf(active.r, active.c, 'H') && entryOf(active.r, active.c, 'V')) {
      active = { ...active, dir: active.dir === 'H' ? 'V' : 'H' };
      paint();
    }
  }

  function paint() {
    for (const { r, c } of CELLS) {
      const input = inputs.get(`${r},${c}`);
      const value = state.letters[INDEX(r, c)];
      if (input.value !== value) input.value = value;
      input.disabled = state.completed;
    }

    const entry = activeEntry();
    for (const { r, c } of CELLS) {
      const input = inputs.get(`${r},${c}`);
      input.classList.remove('is-word', 'is-active');
    }
    if (entry) {
      for (const { r, c } of entry.cells) inputs.get(`${r},${c}`)?.classList.add('is-word');
    }
    inputs.get(`${active.r},${active.c}`)?.classList.add('is-active');

    root.querySelectorAll('.cw-clue').forEach(button => {
      button.classList.toggle('is-active', !!entry && button.dataset.entry === `${entry.num}${entry.dir}`);
    });

    if (entry) current.innerHTML = `<b>${entry.num}${entry.dir === 'H' ? 'H' : 'V'}</b> ${entry.clue}`;

    progress.textContent = `${filled(state)}/${PLAYABLE} casillas`;
    checkButton.textContent = `Comprobar · ${CHECKS - state.checks}`;
    hintButton.textContent = `Pista · ${HINTS - state.hints}`;
    checkButton.disabled = state.completed || state.checks >= CHECKS;
    hintButton.disabled = state.completed || state.hints >= HINTS;

    if (state.completed) {
      winPanel.hidden = false;
      board.classList.add('is-solved');
    }
  }

  function afterChange() {
    save(state);
    paint();
    if (state.completed) return;
    if (filled(state) === PLAYABLE) {
      if (solved(state)) {
        state.completed = true;
        save(state);
        paint();
        winPanel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
      } else {
        current.textContent = 'Está todo lleno, pero algo no cuadra. Toca «Comprobar».';
      }
    }
  }

  function setLetter(r, c, ch) {
    state.letters[INDEX(r, c)] = ch;
    afterChange();
  }

  function advance() {
    const entry = activeEntry();
    if (!entry) return;
    const index = entry.cells.findIndex(cell => cell.r === active.r && cell.c === active.c);
    const next = entry.cells[index + 1];
    if (next) {
      select(next.r, next.c, active.dir);
      focusCell(next.r, next.c);
    }
  }

  function retreat() {
    const entry = activeEntry();
    if (!entry) return;
    const index = entry.cells.findIndex(cell => cell.r === active.r && cell.c === active.c);
    const previous = entry.cells[index - 1];
    if (previous) {
      select(previous.r, previous.c, active.dir);
      focusCell(previous.r, previous.c);
    }
  }

  function move(dr, dc) {
    let r = active.r + dr;
    let c = active.c + dc;
    while (r >= 0 && r < SIZE && c >= 0 && c < SIZE) {
      if (MEMBERSHIP.has(`${r},${c}`)) {
        select(r, c);
        focusCell(r, c);
        return;
      }
      r += dr;
      c += dc;
    }
  }

  function useHint() {
    if (state.completed || state.hints >= HINTS) return;
    const entry = activeEntry();
    let target = null;
    if (entry) {
      target = entry.cells.find(cell => !state.letters[INDEX(cell.r, cell.c)]) || null;
    }
    if (!target) {
      target = CELLS.find(({ r, c }) => !state.letters[INDEX(r, c)]) || null;
    }
    if (!target) return;

    state.hints += 1;
    state.letters[INDEX(target.r, target.c)] = SOLUTION[target.r][target.c];
    select(target.r, target.c, active.dir);
    const input = inputs.get(`${target.r},${target.c}`);
    input?.classList.add('is-hinted');
    setTimeout(() => input?.classList.remove('is-hinted'), 1200);
    afterChange();
  }

  function useCheck() {
    if (state.completed || state.checks >= CHECKS) return;
    state.checks += 1;
    const wrong = CELLS.filter(({ r, c }) => {
      const value = state.letters[INDEX(r, c)];
      return value && value !== SOLUTION[r][c];
    });
    save(state);
    paint();

    if (!wrong.length) {
      current.textContent = filled(state) === PLAYABLE
        ? 'Todo correcto. Abriendo el sobre…'
        : 'Lo que hay escrito está bien. Sigue así.';
      return;
    }

    for (const { r, c } of wrong) inputs.get(`${r},${c}`)?.classList.add('is-wrong');
    clearTimeout(wrongTimer);
    wrongTimer = setTimeout(() => {
      for (const { r, c } of wrong) inputs.get(`${r},${c}`)?.classList.remove('is-wrong');
    }, 2200);
    current.textContent = wrong.length === 1
      ? 'Hay una casilla mal.'
      : `Hay ${wrong.length} casillas mal.`;
  }

  board.addEventListener('pointerdown', event => {
    const input = event.target.closest('.cw-cell');
    if (!input || state.completed) return;
    const r = Number(input.dataset.r);
    const c = Number(input.dataset.c);
    if (active.r === r && active.c === c) toggleDir();
    else select(r, c);
    focusCell(r, c);
  }, { signal: controller.signal });

  board.addEventListener('focusin', event => {
    const input = event.target.closest('.cw-cell');
    if (!input || state.completed) return;
    const r = Number(input.dataset.r);
    const c = Number(input.dataset.c);
    if (active.r !== r || active.c !== c) select(r, c);
    input.select();
  }, { signal: controller.signal });

  board.addEventListener('keydown', event => {
    if (state.completed) return;
    const r = Number(event.target.dataset.r);
    const c = Number(event.target.dataset.c);
    if (Number.isNaN(r)) return;

    if (event.key === 'Backspace') {
      event.preventDefault();
      if (state.letters[INDEX(r, c)]) setLetter(r, c, '');
      else {
        retreat();
        setLetter(active.r, active.c, '');
      }
      return;
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      setLetter(r, c, '');
      return;
    }
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(0, -1); return; }
    if (event.key === 'ArrowRight') { event.preventDefault(); move(0, 1); return; }
    if (event.key === 'ArrowUp') { event.preventDefault(); move(-1, 0); return; }
    if (event.key === 'ArrowDown') { event.preventDefault(); move(1, 0); return; }
    if (event.key === ' ') { event.preventDefault(); toggleDir(); return; }

    const ch = normalize(event.key);
    if (ch) {
      event.preventDefault();
      setLetter(r, c, ch);
      advance();
    }
  }, { signal: controller.signal });

  board.addEventListener('input', event => {
    const input = event.target.closest('.cw-cell');
    if (!input || state.completed) return;
    const r = Number(input.dataset.r);
    const c = Number(input.dataset.c);
    const ch = normalize(input.value);
    input.value = state.letters[INDEX(r, c)] || '';
    if (!ch || ch === state.letters[INDEX(r, c)]) return;
    setLetter(r, c, ch);
    advance();
  }, { signal: controller.signal });

  root.querySelectorAll('.cw-clue').forEach(button => {
    button.addEventListener('click', () => {
      const entry = ENTRIES.find(item => `${item.num}${item.dir}` === button.dataset.entry);
      if (!entry) return;
      const first = entry.cells[0];
      select(first.r, first.c, entry.dir);
      focusCell(first.r, first.c);
    }, { signal: controller.signal });
  });

  checkButton.addEventListener('click', useCheck, { signal: controller.signal });
  hintButton.addEventListener('click', useHint, { signal: controller.signal });

  root.querySelector('.cw-vouchers').addEventListener('click', () => {
    dialog?.close();
    document.querySelector('#vouchers')?.click();
  }, { signal: controller.signal });

  root.querySelector('.cw-reset')?.addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch { /* Sin storage. */ }
    renderGame(root);
  }, { signal: controller.signal });

  paint();
  if (state.completed) winPanel.hidden = false;
}

export default {
  title: 'El crucigrama de nosotros',
  render: renderGame
};
