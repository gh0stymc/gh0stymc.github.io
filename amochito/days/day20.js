const DEV = (() => {
  try { return new URLSearchParams(location.search).has('dev'); }
  catch { return false; }
})();
const KEY = `amochito-2026-cipher${DEV ? '-dev' : ''}`;
const HINTS = 3;
const CHECKS = 3;

// Mensaje cifrado (sin tildes). La frase bonita se muestra al ganar.
const MESSAGE = 'CADA DIA CONTIGO ES MI SITIO FAVORITO DEL MUNDO';
const PRETTY = 'Cada día contigo es mi sitio favorito del mundo.';
const GIVEN = ['A', 'O'];

const WORDS = MESSAGE.split(' ');
const LETTERS = [...new Set(MESSAGE.replace(/ /g, ''))].sort();

const ICONS = {
  A: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/></svg>',
  C: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.2C7 16.7 4 13.8 4 10.2A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 8 2.6c0 3.6-3 6.5-8 10Z"/></svg>',
  D: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4 8.2 8.2 0 1 0 20 14.6Z"/></svg>',
  E: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.2 6.6 20l1-6.1-4.4-4.3 6.1-.9Z"/></svg>',
  F: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 18h9.6a4.1 4.1 0 0 0 .6-8.2 5.6 5.6 0 0 0-10.7 1A3.7 3.7 0 0 0 7.2 18Z"/></svg>',
  G: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6.2" r="2.3"/><circle cx="17.5" cy="10.2" r="2.3"/><circle cx="15.4" cy="16.6" r="2.3"/><circle cx="8.6" cy="16.6" r="2.3"/><circle cx="6.5" cy="10.2" r="2.3"/><circle cx="12" cy="12" r="1.7"/></svg>',
  I: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 17V6.4l10-2v10.2"/><ellipse cx="6.8" cy="17" rx="2.7" ry="2.2"/><ellipse cx="16.8" cy="14.6" rx="2.7" ry="2.2"/></svg>',
  L: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5v19M3.9 7.2l16.2 9.6M20.1 7.2 3.9 16.8M9.2 4.2 12 6.6l2.8-2.4M9.2 19.8 12 17.4l2.8 2.4M4.7 11.4l3.1 1.2-.8 3.2M19.3 12.6l-3.1-1.2.8-3.2M4.7 12.6l3.1-1.2-.8-3.2M19.3 11.4l-3.1 1.2.8 3.2"/></svg>',
  M: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 0 1 18 0Z"/><path d="M12 12v7.2a2 2 0 0 0 4 0"/></svg>',
  N: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20C4 10.5 10.5 4 20 4c0 9.5-6.5 16-16 16Z"/><path d="M4 20 14 10"/></svg>',
  O: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 21 12 12 21 3 12Z"/></svg>',
  R: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l2 2H4Z"/><path d="M10 21h4"/></svg>',
  S: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="4"/><path d="m11 11 9 9M17.5 17.5 15.5 19.5M14 14l-2 2"/></svg>',
  T: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h11v5.5a5.5 5.5 0 0 1-11 0Z"/><path d="M16 9.5h1.8a2.8 2.8 0 0 1 0 5.6H16M7 21h8"/></svg>',
  U: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16l2-11-5 4-5-7-5 7-5-4Z"/><path d="M4 21h16"/></svg>',
  V: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7 3 3 7Z"/><path d="m10 13.5 4-4"/></svg>'
};

export const PUZZLE = { message: MESSAGE, letters: LETTERS, given: GIVEN };

let activeCleanup = null;

function solved(guess) {
  return LETTERS.every(letter => guess[letter] === letter);
}

function blank() {
  const state = { v: 1, guess: {}, hinted: [], checks: 0, completed: false };
  for (const letter of GIVEN) state.guess[letter] = letter;
  return state;
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved || saved.v !== 1 || !saved.guess || typeof saved.guess !== 'object') throw new Error('bad');
    const state = blank();
    for (const letter of LETTERS) {
      const value = saved.guess[letter];
      if (typeof value === 'string' && /^[A-ZÑ]$/.test(value) && !GIVEN.includes(letter)) state.guess[letter] = value;
    }
    const hinted = Array.isArray(saved.hinted) ? saved.hinted : [];
    state.hinted = [...new Set(hinted.filter(letter => LETTERS.includes(letter) && !GIVEN.includes(letter)))].slice(0, HINTS);
    for (const letter of state.hinted) state.guess[letter] = letter;
    state.checks = Number.isInteger(saved.checks) ? Math.min(Math.max(saved.checks, 0), CHECKS) : 0;
    state.completed = saved.completed === true && solved(state.guess);
    return state;
  } catch {
    return blank();
  }
}

function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { /* Se puede jugar en memoria. */ }
}

function normalize(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-ZÑ]/g, '')
    .slice(-1);
}

export function hasCipherVoucher() {
  return load().completed === true;
}

export function renderCipherVoucher(root) {
  if (!hasCipherVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket cipher-ticket"><small>CARTA EN CLAVE · DÍA 20</small><strong>Vale por un plan sorpresa mío</strong>Sin fecha de caducidad · 1 uso</div>');
}

function renderGame(root) {
  activeCleanup?.();
  const controller = new AbortController();
  const dialog = root.closest('dialog');
  dialog?.classList.add('cipher-dialog');

  const state = load();
  let activeLetter = null;
  let activeIndex = -1;
  let wrongTimer = 0;

  function cleanup() {
    controller.abort();
    clearTimeout(wrongTimer);
    dialog?.classList.remove('cipher-dialog');
    if (activeCleanup === cleanup) activeCleanup = null;
  }
  activeCleanup = cleanup;
  dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

  root.innerHTML = `<section class="cipher-day">
    <span class="eyebrow">DÍA 20 · CARTA EN CLAVE</span>
    <h2>El mensaje escondido</h2>
    <p class="cipher-intro">Esta carta está escrita en símbolos. Cada símbolo es siempre la misma letra (las tildes no cuentan). Toca un símbolo y escribe qué letra crees que es; las letras doradas ya van de regalo.</p>
    <div class="cipher-meta">
      <span>DIFICULTAD: ALTA</span>
      <span class="cipher-progress"></span>
    </div>
    <div class="cipher-current" aria-hidden="true"></div>
    <p class="cipher-status" aria-live="polite"></p>
    <div class="cipher-message" role="group" aria-label="Mensaje cifrado con símbolos"></div>
    <div class="cipher-actions">
      <button class="action cipher-check" type="button">Comprobar · ${CHECKS}</button>
      <button class="action cipher-hint" type="button">Pista · ${HINTS}</button>
    </div>
    <div class="cipher-win" hidden>
      <span class="eyebrow">MENSAJE DESCIFRADO</span>
      <h3>Era este mensaje</h3>
      <p class="cipher-revealed">${PRETTY}</p>
      <p>Y dentro del sobre: un vale por un plan sorpresa mío.</p>
      <div class="ticket cipher-ticket"><small>CARTA EN CLAVE · DÍA 20</small><strong>Vale por un plan sorpresa mío</strong>Sin fecha de caducidad · 1 uso</div>
      <div class="cipher-curse" role="note" aria-label="Maldición">
        <div class="cipher-curse-head">
          <svg class="cipher-curse-ghost" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V10.5a7 7 0 0 1 14 0V20l-2.3-1.7L14.4 20 12 18.3 9.6 20 7.3 18.3Z"/><circle cx="9.3" cy="10.3" r="1.15" fill="currentColor" stroke="none"/><circle cx="14.7" cy="10.3" r="1.15" fill="currentColor" stroke="none"/><path d="M9.7 13.7c1.4 1.1 3.2 1.1 4.6 0"/></svg>
          <span>Maldición</span>
          <svg class="cipher-curse-ghost is-flip" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V10.5a7 7 0 0 1 14 0V20l-2.3-1.7L14.4 20 12 18.3 9.6 20 7.3 18.3Z"/><circle cx="9.3" cy="10.3" r="1.15" fill="currentColor" stroke="none"/><circle cx="14.7" cy="10.3" r="1.15" fill="currentColor" stroke="none"/><path d="M9.7 13.7c1.4 1.1 3.2 1.1 4.6 0"/></svg>
        </div>
        <p>Si quieres seguir canjeando vales, el siguiente tendrá que ser obligatoriamente <strong>el de que me des mimitos</strong>.</p>
      </div>
      <button class="action cipher-vouchers" type="button">Ver mis vales</button>
    </div>
    ${DEV ? '<button class="cipher-reset" type="button">Reiniciar carta de prueba</button>' : ''}
  </section>`;

  const board = root.querySelector('.cipher-message');
  const progress = root.querySelector('.cipher-progress');
  const status = root.querySelector('.cipher-status');
  const current = root.querySelector('.cipher-current');
  const checkButton = root.querySelector('.cipher-check');
  const hintButton = root.querySelector('.cipher-hint');
  const winPanel = root.querySelector('.cipher-win');
  const cells = [];

  for (const word of WORDS) {
    const wordEl = document.createElement('span');
    wordEl.className = 'cipher-word';
    for (const letter of word) {
      const wrap = document.createElement('label');
      wrap.className = 'cipher-cell';
      wrap.dataset.index = String(cells.length);
      const sym = document.createElement('span');
      sym.className = 'cipher-sym';
      sym.innerHTML = ICONS[letter];
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 1;
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('autocapitalize', 'characters');
      input.setAttribute('inputmode', 'text');
      input.setAttribute('aria-label', `Casilla ${cells.length + 1} del mensaje`);
      wrap.append(sym, input);
      wordEl.append(wrap);
      cells.push({ letter, input, wrap, index: cells.length });
    }
    board.append(wordEl);
  }

  function isFixed(letter) {
    return GIVEN.includes(letter);
  }

  function isLocked(letter) {
    return isFixed(letter) || state.hinted.includes(letter);
  }

  function cellFromTarget(target) {
    const wrap = target.closest?.('.cipher-cell');
    if (!wrap) return null;
    const index = Number(wrap.dataset.index);
    return Number.isInteger(index) ? cells[index] : null;
  }

  function say(text) {
    status.textContent = text;
  }

  function activeCell() {
    return activeIndex >= 0 ? cells[activeIndex] : null;
  }

  function paint() {
    const counts = {};
    for (const letter of LETTERS) {
      const value = state.guess[letter] || '';
      if (value) counts[value] = (counts[value] || 0) + 1;
    }

    for (const cell of cells) {
      const value = state.guess[cell.letter] || '';
      if (cell.input.value !== value) cell.input.value = value;
      cell.input.readOnly = state.completed || isLocked(cell.letter);
      cell.wrap.classList.toggle('is-given', isFixed(cell.letter));
      cell.wrap.classList.toggle('is-hinted', state.hinted.includes(cell.letter));
      cell.wrap.classList.toggle('is-locked', isLocked(cell.letter));
      cell.wrap.classList.toggle('is-dup', !!value && counts[value] > 1);
      cell.wrap.classList.toggle('is-active-symbol', !state.completed && cell.letter === activeLetter);
      cell.wrap.classList.toggle('is-active', !state.completed && cell.index === activeIndex);
    }

    const placed = LETTERS.filter(letter => state.guess[letter]).length;
    progress.textContent = `${placed}/${LETTERS.length} símbolos`;

    const hintsLeft = HINTS - state.hinted.length;
    hintButton.textContent = `Pista · ${hintsLeft}`;
    checkButton.textContent = `Comprobar · ${CHECKS - state.checks}`;
    hintButton.disabled = state.completed || hintsLeft <= 0;
    checkButton.disabled = state.completed || state.checks >= CHECKS;

    if (state.completed) {
      current.innerHTML = '';
    } else if (activeLetter) {
      current.innerHTML = `<span>Símbolo elegido</span><span class="cipher-current-sym">${ICONS[activeLetter]}</span><span>→</span><b>${state.guess[activeLetter] || '?'}</b>`;
    } else {
      current.innerHTML = '<span>Toca un símbolo para empezar</span>';
    }

    if (state.completed) {
      winPanel.hidden = false;
      board.classList.add('is-solved');
    }
  }

  function setActive(cell) {
    activeLetter = cell.letter;
    activeIndex = cell.index;
    paint();
  }

  function focusCell(cell) {
    cell.input.focus({ preventScroll: true });
    cell.input.select?.();
  }

  function checkComplete() {
    if (state.completed) return;
    if (LETTERS.some(letter => !state.guess[letter])) return;
    if (solved(state.guess)) {
      state.completed = true;
      save(state);
      paint();
      say('Mensaje descifrado. Abriendo el sobre…');
      winPanel.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'nearest'
      });
    } else {
      say('Ya está todo asignado, pero algo no encaja. Toca «Comprobar».');
    }
  }

  function assign(letter, value) {
    if (state.completed || isLocked(letter)) return;
    if (state.guess[letter] === value) { paint(); return; }
    state.guess[letter] = value;
    save(state);
    const duplicate = LETTERS.some(other => other !== letter && state.guess[other] === value);
    paint();
    if (duplicate) say(`La ${value} ya está en otro símbolo; revisa cuál sobra.`);
    else say('');
    checkComplete();
  }

  function clearLetter(letter) {
    if (state.completed || isLocked(letter)) {
      if (isLocked(letter) && !state.completed) say('Esa letra ya está fijada.');
      return;
    }
    if (!state.guess[letter]) return;
    state.guess[letter] = '';
    save(state);
    paint();
    say('');
  }

  function moveFocus(delta) {
    const target = cells[activeIndex + delta];
    if (!target) return;
    setActive(target);
    focusCell(target);
  }

  function useHint() {
    if (state.completed || HINTS - state.hinted.length <= 0) return;
    let letter = null;
    if (activeLetter && !isLocked(activeLetter) && state.guess[activeLetter] !== activeLetter) {
      letter = activeLetter;
    } else {
      letter = LETTERS.find(item => !isLocked(item) && state.guess[item] !== item) || null;
    }
    if (!letter) { say('No queda nada que revelar.'); return; }
    state.hinted.push(letter);
    state.guess[letter] = letter;
    save(state);
    const first = cells.find(cell => cell.letter === letter);
    activeLetter = letter;
    activeIndex = first.index;
    paint();
    say(`Pista: ese símbolo es la ${letter}.`);
    checkComplete();
  }

  function useCheck() {
    if (state.completed || state.checks >= CHECKS) return;
    state.checks += 1;
    save(state);
    paint();
    clearTimeout(wrongTimer);
    for (const cell of cells) cell.wrap.classList.remove('is-wrong');
    const wrongLetters = LETTERS.filter(letter => state.guess[letter] && state.guess[letter] !== letter);
    if (!wrongLetters.length) {
      const placed = LETTERS.filter(letter => state.guess[letter]).length;
      say(placed === LETTERS.length ? 'Todo correcto. Abriendo el sobre…' : 'Lo que llevas está bien. Sigue así.');
      return;
    }
    const wrongCells = cells.filter(cell => wrongLetters.includes(cell.letter));
    for (const cell of wrongCells) cell.wrap.classList.add('is-wrong');
    wrongTimer = setTimeout(() => {
      for (const cell of wrongCells) cell.wrap.classList.remove('is-wrong');
    }, 2200);
    say(wrongLetters.length === 1 ? 'Hay un símbolo mal.' : `Hay ${wrongLetters.length} símbolos mal.`);
  }

  board.addEventListener('pointerdown', event => {
    const cell = cellFromTarget(event.target);
    if (!cell) return;
    setActive(cell);
    focusCell(cell);
  }, { signal: controller.signal });

  board.addEventListener('focusin', event => {
    const cell = cellFromTarget(event.target);
    if (!cell) return;
    if (cell.letter !== activeLetter || cell.index !== activeIndex) setActive(cell);
    cell.input.select?.();
  }, { signal: controller.signal });

  board.addEventListener('keydown', event => {
    const cell = cellFromTarget(event.target);
    if (!cell || state.completed) return;
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      clearLetter(cell.letter);
      return;
    }
    if (event.key === 'ArrowLeft') { event.preventDefault(); moveFocus(-1); return; }
    if (event.key === 'ArrowRight') { event.preventDefault(); moveFocus(1); return; }
    if (event.key === 'Enter') { event.preventDefault(); return; }
    const value = normalize(event.key);
    if (value) {
      event.preventDefault();
      assign(cell.letter, value);
    }
  }, { signal: controller.signal });

  board.addEventListener('input', event => {
    const cell = cellFromTarget(event.target);
    if (!cell || state.completed) return;
    if (isLocked(cell.letter)) {
      cell.input.value = state.guess[cell.letter] || '';
      return;
    }
    if (cell.input.value === '') {
      clearLetter(cell.letter);
      return;
    }
    const value = normalize(cell.input.value);
    if (!value) {
      cell.input.value = state.guess[cell.letter] || '';
      return;
    }
    assign(cell.letter, value);
  }, { signal: controller.signal });

  checkButton.addEventListener('click', useCheck, { signal: controller.signal });
  hintButton.addEventListener('click', useHint, { signal: controller.signal });

  root.querySelector('.cipher-vouchers').addEventListener('click', () => {
    dialog?.close();
    document.querySelector('#vouchers')?.click();
  }, { signal: controller.signal });

  root.querySelector('.cipher-reset')?.addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch { /* Sin storage. */ }
    renderGame(root);
  }, { signal: controller.signal });

  paint();
  if (state.completed) {
    winPanel.hidden = false;
    say('Mensaje descifrado.');
  } else {
    say('Las letras doradas van de regalo. Toca cualquier otro símbolo y escribe su letra.');
  }
}

export default {
  title: 'El mensaje escondido',
  render: renderGame
};
