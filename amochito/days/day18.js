const DEV = (() => {
  try { return new URLSearchParams(location.search).has('dev'); }
  catch { return false; }
})();
const KEY = `amochito-2026-wordsearch${DEV ? '-dev' : ''}`;
const SIZE = 15;

const ROWS = [
  'LBDTIBMHLZQXOUF',
  'HUOIEIADOOBDVCY',
  'KKPGMQYKPXDSFOG',
  'LLMINVUFVJOWQDN',
  'KCTANAVIDADWLKP',
  'DOICFGLUEBMEAGT',
  'SOTITNUJERPMEIS',
  'RWEVGLCIYAO4RLC',
  'ONVXRZBDNCQ5BHA',
  'FHSUWYESHIIABGV',
  'BAENKGNIGTTLKEZ',
  'UZMTBKTJAONAEGI',
  'OGWQFOSSJSLCCEF',
  'NXLQNUMPRQFLQWR',
  'GTXTSJVJKDCAIAA'
];

const WORDS = [
  { id: 'MIMITOS', phrase: 'Los que te pido siempre.' },
  { id: 'ABRACITOS', phrase: 'Los que nunca sobran.' },
  { id: 'AMOCHITO', phrase: 'Nuestro apodo, el de los dos.' },
  { id: 'PINGUINITA', phrase: 'Tu palabra secreta.' },
  { id: 'ALCALA54', phrase: 'La farola donde empezó todo.' },
  { id: 'SIEMPREJUNTITOS', phrase: 'Como quiero estar contigo.' },
  { id: 'NAVIDAD', phrase: 'Lo que viene y me gusta.' },
  { id: 'TEQUIERO', phrase: 'Lo que te digo todo el rato.' }
];

export const PUZZLE = { size: SIZE, rows: ROWS, words: WORDS };

const SOLUTION = ROWS.map(row => row.split(''));
const INDEX = (r, c) => r * SIZE + c;
const DIRS = [];
for (const dr of [-1, 0, 1]) for (const dc of [-1, 0, 1]) if (dr || dc) DIRS.push([dr, dc]);

let activeCleanup = null;

function blank() {
  return { v: 1, found: [], completed: false };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved || saved.v !== 1 || !Array.isArray(saved.found)) throw new Error('bad');
    const ids = new Set(WORDS.map(word => word.id));
    const found = [...new Set(saved.found.filter(id => typeof id === 'string' && ids.has(id)))];
    const completed = found.length === WORDS.length;
    return { v: 1, found, completed };
  } catch {
    return blank();
  }
}

function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { /* Se puede jugar en memoria. */ }
}

function reverse(text) {
  return [...text].reverse().join('');
}

function findWordCells(word) {
  for (const [dr, dc] of DIRS) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const endR = r + dr * (word.length - 1);
        const endC = c + dc * (word.length - 1);
        if (endR < 0 || endR >= SIZE || endC < 0 || endC >= SIZE) continue;
        let ok = true;
        for (let i = 0; i < word.length; i++) {
          if (SOLUTION[r + dr * i][c + dc * i] !== word[i]) { ok = false; break; }
        }
        if (!ok) continue;
        return Array.from({ length: word.length }, (_, i) => ({ r: r + dr * i, c: c + dc * i }));
      }
    }
  }
  return [];
}

export function hasWordsearchVoucher() {
  return load().completed === true;
}

export function renderWordsearchVoucher(root) {
  if (!hasWordsearchVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket ws-ticket"><small>SIEMPRE JUNTITOS · DÍA 18</small><strong>Vale por un picnic</strong>Sin fecha de caducidad · 1 uso</div>');
}

function renderGame(root) {
  activeCleanup?.();
  const controller = new AbortController();
  const dialog = root.closest('dialog');
  dialog?.classList.add('wordsearch-dialog');

  const state = load();
  let start = null;
  let flashTimer = 0;

  function cleanup() {
    controller.abort();
    clearTimeout(flashTimer);
    dialog?.classList.remove('wordsearch-dialog');
    if (activeCleanup === cleanup) activeCleanup = null;
  }
  activeCleanup = cleanup;
  dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

  const wordMarkup = WORDS.map(word =>
    `<div class="ws-word" data-word="${word.id}"><span class="ws-check" aria-hidden="true">✓</span><span>${word.id}</span></div>`
  ).join('');

  root.innerHTML = `<section class="ws-day">
    <span class="eyebrow">DÍA 18 · SIEMPRE JUNTITOS</span>
    <h2>La sopa de nosotros</h2>
    <p class="ws-intro">8 palabras escondidas en horizontal, vertical y diagonal (también al revés). Toca la primera letra y luego la última.</p>
    <div class="ws-meta">
      <span>DIFICULTAD: MEDIA</span>
      <span class="ws-progress"></span>
    </div>
    <p class="ws-status" aria-live="polite">Toca la primera letra de una palabra.</p>
    <div class="ws-board" role="group" aria-label="Sopa de letras de 15 por 15"></div>
    <div class="ws-words" aria-label="Palabras que hay que encontrar">${wordMarkup}</div>
    <div class="ws-win" hidden>
      <span class="eyebrow">SOPA COMPLETADA</span>
      <h3>Siempre juntitos</h3>
      <p>Has encontrado las 8 palabras. Dentro del sobre: un vale por un picnic.</p>
      <div class="ticket ws-ticket"><small>SIEMPRE JUNTITOS · DÍA 18</small><strong>Vale por un picnic</strong>Sin fecha de caducidad · 1 uso</div>
      <button class="action ws-vouchers" type="button">Ver mis vales</button>
    </div>
    ${DEV ? '<button class="ws-reset" type="button">Reiniciar sopa de prueba</button>' : ''}
  </section>`;

  const board = root.querySelector('.ws-board');
  const progress = root.querySelector('.ws-progress');
  const status = root.querySelector('.ws-status');
  const winPanel = root.querySelector('.ws-win');
  const cells = new Map();

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ws-cell';
      button.dataset.r = String(r);
      button.dataset.c = String(c);
      button.textContent = SOLUTION[r][c];
      button.setAttribute('aria-label', `Fila ${r + 1}, columna ${c + 1}: ${SOLUTION[r][c]}`);
      board.append(button);
      cells.set(`${r},${c}`, button);
    }
  }

  function clearStart() {
    if (!start) return;
    cells.get(`${start.r},${start.c}`)?.classList.remove('is-start');
    start = null;
  }

  function lineBetween(a, b) {
    const dr = Math.sign(b.r - a.r);
    const dc = Math.sign(b.c - a.c);
    const rowSpan = Math.abs(b.r - a.r);
    const colSpan = Math.abs(b.c - a.c);
    if (!(rowSpan === 0 || colSpan === 0 || rowSpan === colSpan)) return null;
    const length = Math.max(rowSpan, colSpan) + 1;
    return Array.from({ length }, (_, i) => ({ r: a.r + dr * i, c: a.c + dc * i }));
  }

  function paint() {
    root.querySelectorAll('.ws-word').forEach(item => {
      item.classList.toggle('is-found', state.found.includes(item.dataset.word));
    });

    root.querySelectorAll('.ws-cell.is-found').forEach(cell => cell.classList.remove('is-found'));
    for (const id of state.found) {
      for (const { r, c } of findWordCells(id)) {
        cells.get(`${r},${c}`)?.classList.add('is-found');
      }
    }

    progress.textContent = `${state.found.length}/${WORDS.length} palabras`;

    for (const cell of cells.values()) {
      cell.disabled = state.completed;
    }

    if (state.completed) {
      winPanel.hidden = false;
      board.classList.add('is-solved');
    }
  }

  function flash(cellsToFlash, found) {
    const className = found ? 'is-just-found' : 'is-invalid';
    for (const { r, c } of cellsToFlash) cells.get(`${r},${c}`)?.classList.add(className);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      for (const { r, c } of cellsToFlash) cells.get(`${r},${c}`)?.classList.remove(className);
    }, found ? 900 : 650);
  }

  function choose(r, c) {
    if (state.completed) return;
    const cell = cells.get(`${r},${c}`);

    if (!start) {
      start = { r, c };
      cell.classList.add('is-start');
      status.textContent = 'Ahora toca la última letra.';
      return;
    }

    if (start.r === r && start.c === c) {
      clearStart();
      status.textContent = 'Toca la primera letra de una palabra.';
      return;
    }

    const line = lineBetween(start, { r, c });
    if (!line) {
      flash([{ r, c }], false);
      clearStart();
      status.textContent = 'Tiene que ser en línea recta. Prueba otra vez.';
      return;
    }

    const text = line.map(({ r, c }) => SOLUTION[r][c]).join('');
    const found = WORDS.find(word => !state.found.includes(word.id) && (word.id === text || word.id === reverse(text)));

    clearStart();

    if (!found) {
      flash(line, false);
      status.textContent = 'Esa no es. Prueba otra vez.';
      return;
    }

    state.found.push(found.id);
    state.completed = state.found.length === WORDS.length;
    save(state);
    flash(line, true);
    status.textContent = `¡${found.id}! ${found.phrase}`;
    paint();

    if (state.completed) {
      winPanel.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'nearest'
      });
    }
  }

  board.addEventListener('click', event => {
    const cell = event.target.closest('.ws-cell');
    if (!cell) return;
    choose(Number(cell.dataset.r), Number(cell.dataset.c));
  }, { signal: controller.signal });

  root.querySelector('.ws-vouchers').addEventListener('click', () => {
    dialog?.close();
    document.querySelector('#vouchers')?.click();
  }, { signal: controller.signal });

  root.querySelector('.ws-reset')?.addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch { /* Sin storage. */ }
    renderGame(root);
  }, { signal: controller.signal });

  paint();
  if (state.completed) winPanel.hidden = false;
}

export default {
  title: 'La sopa de nosotros',
  render: renderGame
};
