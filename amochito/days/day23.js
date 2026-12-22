export const BINGO = {
  cells: [
    'A las 10:15 estamos juntitos',
    'Comemos juntos',
    'Paseamos de la mano',
    'Me haces reír',
    'Nos hacemos una foto',
    'Te llamo pinguinita',
    'Compartimos postre',
    'Me robas un beso',
    'Me das mimitos',
    'Te digo que yo te quiero más',
    'Te doy un cumplido',
    'Vemos un vídeo en YouTube',
    'Nos enviamos un vídeo bonito',
    'Me abrazas por detrás',
    'Me haces una pandereta',
    'Me sacas una sonrisa',
    'Me cuentas algo',
    'Tomamos algo rico',
    'Me ganas en la guerra de cosquillas',
    'Nos reímos juntos',
    'Consigues que yo admita que tienes razón en algo',
    'Me sorprendes con algo',
    'Intento elegir algo y a ti no te gusta',
    'Me das un abrazo',
    'Te digo yo antes que te echo de menos'
  ]
};

const DEV = (() => {
  try { return new URLSearchParams(location.search).has('dev'); }
  catch { return false; }
})();
const KEY = `amochito-2026-bingo${DEV ? '-dev' : ''}`;
const SIZE = 5;

const LINES = (() => {
  const lines = [];
  for (let r = 0; r < SIZE; r++) lines.push(Array.from({ length: SIZE }, (_, c) => r * SIZE + c));
  for (let c = 0; c < SIZE; c++) lines.push(Array.from({ length: SIZE }, (_, r) => r * SIZE + c));
  lines.push(Array.from({ length: SIZE }, (_, i) => i * SIZE + i));
  lines.push(Array.from({ length: SIZE }, (_, i) => i * SIZE + (SIZE - 1 - i)));
  return lines;
})();

let activeCleanup = null;

function blank() {
  return { v: 1, marked: [], won: false };
}

function hasBingo(markedSet) {
  return BINGO.cells.every((_, index) => markedSet.has(index));
}

function completedLines(markedSet) {
  return LINES.filter(line => line.every(index => markedSet.has(index)));
}

function lineCells(markedSet) {
  const cells = new Set();
  for (const line of completedLines(markedSet)) {
    for (const index of line) cells.add(index);
  }
  return cells;
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved || saved.v !== 1 || !Array.isArray(saved.marked)) throw new Error('bad');
    const marked = [...new Set(saved.marked.filter(index => Number.isInteger(index) && index >= 0 && index < BINGO.cells.length))];
    const won = hasBingo(new Set(marked));
    return { v: 1, marked, won };
  } catch {
    return blank();
  }
}

function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { /* Se puede jugar en memoria. */ }
}

export function hasBingoVoucher() {
  return load().won === true;
}

export function renderBingoVoucher(root) {
  if (!hasBingoVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket bingo-ticket"><small>DÍA 23 · BINGO</small><strong>Vale por una tarde de compras</strong>Tú eliges las tiendas; yo te acompaño y llevo las bolsas.<br>Sin fecha de caducidad · 1 uso</div>');
}

function renderGame(root) {
  activeCleanup?.();
  const controller = new AbortController();
  const dialog = root.closest('dialog');
  dialog?.classList.add('bingo-dialog');

  const state = load();

  function cleanup() {
    controller.abort();
    dialog?.classList.remove('bingo-dialog');
    if (activeCleanup === cleanup) activeCleanup = null;
  }
  activeCleanup = cleanup;
  dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

  const cellsMarkup = BINGO.cells.map((text, index) => (
    `<button class="bingo-cell" type="button" data-index="${index}" aria-pressed="false">${text}</button>`
  )).join('');

  root.innerHTML = `<section class="bingo-day">
    <span class="eyebrow">DÍA 23 · NUESTRO DÍA</span>
    <h2>Bingo de nuestro día</h2>
    <p class="bingo-intro">Ve marcando las cosas que vayan pasando. Cada línea se lleva un besito; cuando completes el cartón entero, ¡BINGO y vale!</p>
    <div class="bingo-meta">
      <span>DE 10 A 4</span>
      <span class="bingo-progress">0/25 casillas</span>
    </div>
    <p class="bingo-status" aria-live="polite">Toca una casilla cuando pase.</p>
    <div class="bingo-kiss-wrap">
      <p class="bingo-kiss" aria-live="polite" hidden></p>
    </div>
    <div class="bingo-letters" aria-hidden="true"><span>B</span><span>I</span><span>N</span><span>G</span><span>O</span></div>
    <div class="bingo-card" role="group" aria-label="Cartón de bingo de 5 por 5">${cellsMarkup}</div>
    <div class="bingo-win" hidden>
      <span class="eyebrow">¡BINGO!</span>
      <h3>Cartón completo</h3>
      <p>Has completado todo el cartón. Tu premio es:</p>
      <div class="ticket bingo-ticket"><small>DÍA 23 · BINGO</small><strong>Vale por una tarde de compras</strong>Tú eliges las tiendas; yo te acompaño y llevo las bolsas.<br>Sin fecha de caducidad · 1 uso</div>
      <button class="action bingo-vouchers" type="button">Ver mis vales</button>
    </div>
    ${DEV ? '<button class="bingo-reset" type="button">Reiniciar bingo de prueba</button>' : ''}
  </section>`;

  const board = root.querySelector('.bingo-card');
  const progress = root.querySelector('.bingo-progress');
  const status = root.querySelector('.bingo-status');
  const kissNotice = root.querySelector('.bingo-kiss');
  const winPanel = root.querySelector('.bingo-win');
  const cells = [...root.querySelectorAll('.bingo-cell')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const numbers = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco'];

  function showKiss(count) {
    const word = numbers[count] ?? String(count);
    const text = count === 1
      ? '¡Línea! Te doy un besito'
      : `¡${word.charAt(0).toUpperCase() + word.slice(1)} líneas! Te doy ${word} besitos`;
    kissNotice.innerHTML = `<span class="bingo-kiss-mark" aria-hidden="true">♡</span><span>${text}</span>`;
    kissNotice.hidden = false;
  }

  function hideKiss() {
    kissNotice.hidden = true;
    kissNotice.replaceChildren();
  }

  function paint() {
    const markedSet = new Set(state.marked);
    const inLine = lineCells(markedSet);

    for (const cell of cells) {
      const index = Number(cell.dataset.index);
      cell.setAttribute('aria-pressed', markedSet.has(index) ? 'true' : 'false');
      cell.classList.toggle('is-line', inLine.has(index));
      cell.disabled = state.won;
    }

    progress.textContent = `${state.marked.length}/${BINGO.cells.length} casillas`;
    winPanel.hidden = !state.won;
    board.classList.toggle('is-won', state.won);

    if (state.won) status.textContent = '¡Bingo! Ya tienes tu vale.';
    else if (state.marked.length) status.textContent = `Llevas ${state.marked.length} casillas marcadas.`;
    else status.textContent = 'Toca una casilla cuando pase.';
  }

  board.addEventListener('click', event => {
    const button = event.target.closest('.bingo-cell');
    if (!button || state.won) return;

    const index = Number(button.dataset.index);
    const beforeLines = completedLines(new Set(state.marked)).length;
    const markedSet = new Set(state.marked);
    if (markedSet.has(index)) markedSet.delete(index);
    else markedSet.add(index);

    state.marked = [...markedSet].sort((a, b) => a - b);
    const afterLines = completedLines(markedSet).length;
    const newLines = Math.max(0, afterLines - beforeLines);
    const justWon = hasBingo(markedSet) && !state.won;
    state.won = hasBingo(markedSet);
    save(state);
    paint();

    if (newLines > 0) showKiss(newLines);
    else hideKiss();

    if (justWon) {
      winPanel.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest'
      });
    }
  }, { signal: controller.signal });

  root.querySelector('.bingo-vouchers').addEventListener('click', () => {
    dialog?.close();
    document.querySelector('#vouchers')?.click();
  }, { signal: controller.signal });

  root.querySelector('.bingo-reset')?.addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch { /* Sin storage. */ }
    renderGame(root);
  }, { signal: controller.signal });

  paint();
}

export default {
  title: 'Bingo de nuestro día',
  render: renderGame
};
