import WORDS from './day13-words.js';

const DEV = new URLSearchParams(location.search).has('dev');
const KEY = `amochito-2026-wordle${DEV ? '-dev' : ''}`;
const VOUCHER_KEY = `amochito-2026-wordle-voucher${DEV ? '-dev' : ''}`;
const ANSWER = 'MIMOS';
const ROWS = 6;
const COLS = 5;
const ALPHABET = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
const KEYS = ['QWERTYUIOP', 'ASDFGHJKLÑ'];
const PRIORITY = { absent: 1, present: 2, correct: 3 };
const STATE_NAMES = { correct: 'bien', present: 'en otra posición', absent: 'no está' };
let activeCleanup = null;

WORDS.add(ANSWER);

function blankState() {
  return { v: 1, guesses: [], current: '', status: 'playing' };
}

function isValidGuess(value) {
  return typeof value === 'string' && value.length === COLS && [...value].every(letter => ALPHABET.includes(letter));
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 1 && Array.isArray(saved.guesses)) {
      const guesses = saved.guesses.filter(isValidGuess).slice(0, ROWS);
      let status = ['playing', 'won', 'lost'].includes(saved.status) ? saved.status : 'playing';
      if (guesses.includes(ANSWER)) status = 'won';
      else if (guesses.length >= ROWS) status = 'lost';
      else if (status === 'won' || status === 'lost') status = 'playing';
      const current = typeof saved.current === 'string'
        ? saved.current.toUpperCase().split('').filter(letter => ALPHABET.includes(letter)).slice(0, COLS).join('')
        : '';
      return { v: 1, guesses, current: status === 'playing' ? current : '', status };
    }
  } catch { /* El juego funciona igual sin almacenamiento. */ }
  return blankState();
}

export function hasWordleVoucher() {
  try { return localStorage.getItem(VOUCHER_KEY) === 'mimos'; }
  catch { return false; }
}

export function renderWordleVoucher(root) {
  if (!hasWordleVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket wordle-ticket"><small>WORDLE · DÍA 13</small><strong>Un día entero solo mimitos para ti, todo el día</strong>Sin fecha de caducidad · 1 uso</div>');
}

export default {
  title: 'Wordle de amor',
  render(root) {
    activeCleanup?.();
    const controller = new AbortController();
    const dialog = root.closest('dialog');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let state = readState();
    let locking = false;
    let toastTimer = 0;
    const timers = [];
    dialog?.classList.add('wordle-dialog');

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch { /* Se conserva la partida en memoria. */ }
    }

    function grantVoucher() {
      try { localStorage.setItem(VOUCHER_KEY, 'mimos'); }
      catch { /* El vale se muestra igualmente en esta visita. */ }
    }

    function cleanup() {
      window.clearTimeout(toastTimer);
      for (const timer of timers) window.clearTimeout(timer);
      timers.length = 0;
      controller.abort();
      dialog?.classList.remove('wordle-dialog');
      if (activeCleanup === cleanup) activeCleanup = null;
    }
    activeCleanup = cleanup;
    dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

    function later(fn, delay) {
      const timer = window.setTimeout(() => {
        if (!controller.signal.aborted) fn();
      }, delay);
      timers.push(timer);
      return timer;
    }

    root.innerHTML = `<section class="wordle-day">
      <header class="wordle-header">
        <span class="eyebrow">DÍA 13 · WORDLE DE AMOR</span>
        <h2>Adivina la palabra</h2>
        <p>Seis intentos para una palabra de cinco letras.</p>
      </header>
      <div class="wordle-toast" role="status" aria-live="polite"></div>
      <div class="wordle-board" role="grid" aria-label="Tablero de Wordle" tabindex="-1">
        ${Array.from({ length: ROWS }, (_, row) => `<div class="wordle-row" role="row" data-row="${row}">${Array.from({ length: COLS }, (_, col) => `<div class="wordle-cell" role="gridcell" data-col="${col}"></div>`).join('')}</div>`).join('')}
      </div>
      <div class="wordle-result" hidden role="status" aria-live="polite">
        <span class="eyebrow wordle-result-kicker"></span>
        <h3 class="wordle-result-title"></h3>
        <p class="wordle-result-text"></p>
        <div class="ticket wordle-ticket"><small>TU PREMIO</small><strong>Un día entero solo mimitos para ti, todo el día</strong>Guardado en «Mis vales» · 1 uso</div>
        <div class="wordle-actions">
          <button class="action wordle-vouchers" type="button">Ver mis vales</button>
          <button class="wordle-retry" type="button" hidden>Volver a intentarlo</button>
        </div>
      </div>
      <div class="wordle-keyboard" role="group" aria-label="Teclado de Wordle">
        ${KEYS.map(row => `<div class="wordle-keyrow">${[...row].map(letter => `<button class="wordle-key" type="button" data-key="${letter}" aria-label="${letter}">${letter}</button>`).join('')}</div>`).join('')}
        <div class="wordle-keyrow wordle-keyrow-bottom">
          <button class="wordle-key wordle-key-wide" type="button" data-action="enter" aria-label="Enviar palabra">ENVIAR</button>
          <button class="wordle-key" type="button" data-key="Z" aria-label="Z">Z</button>
          <button class="wordle-key" type="button" data-key="X" aria-label="X">X</button>
          <button class="wordle-key" type="button" data-key="C" aria-label="C">C</button>
          <button class="wordle-key" type="button" data-key="V" aria-label="V">V</button>
          <button class="wordle-key" type="button" data-key="B" aria-label="B">B</button>
          <button class="wordle-key" type="button" data-key="N" aria-label="N">N</button>
          <button class="wordle-key" type="button" data-key="M" aria-label="M">M</button>
          <button class="wordle-key wordle-key-wide" type="button" data-action="backspace" aria-label="Borrar letra">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-7-7Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m12 9 6 6m0-6-6 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
          </button>
        </div>
      </div>
      <p class="wordle-hint"><span><i class="is-correct"></i>Bien</span><span><i class="is-present"></i>Otra posición</span><span><i class="is-absent"></i>No está</span></p>
      ${DEV ? '<button class="wordle-reset" type="button">Reiniciar partida de prueba</button>' : ''}
    </section>`;

    const board = root.querySelector('.wordle-board');
    const rows = [...root.querySelectorAll('.wordle-row')];
    const keyboard = root.querySelector('.wordle-keyboard');
    const toast = root.querySelector('.wordle-toast');
    const result = root.querySelector('.wordle-result');
    const resultKicker = root.querySelector('.wordle-result-kicker');
    const resultTitle = root.querySelector('.wordle-result-title');
    const resultText = root.querySelector('.wordle-result-text');
    const ticket = root.querySelector('.wordle-ticket');
    const vouchers = root.querySelector('.wordle-vouchers');
    const retry = root.querySelector('.wordle-retry');
    const hint = root.querySelector('.wordle-hint');
    const letterKeys = [...root.querySelectorAll('.wordle-key[data-key]')];

    function evaluate(guess) {
      const marks = Array(COLS).fill('absent');
      const remaining = {};
      for (let index = 0; index < COLS; index++) {
        if (guess[index] === ANSWER[index]) marks[index] = 'correct';
        else remaining[ANSWER[index]] = (remaining[ANSWER[index]] || 0) + 1;
      }
      for (let index = 0; index < COLS; index++) {
        if (marks[index] === 'correct') continue;
        const letter = guess[index];
        if (remaining[letter] > 0) {
          marks[index] = 'present';
          remaining[letter] -= 1;
        }
      }
      return marks;
    }

    function keyboardStates() {
      const states = {};
      for (const guess of state.guesses) {
        const marks = evaluate(guess);
        for (let index = 0; index < COLS; index++) {
          const letter = guess[index];
          const next = marks[index];
          if (!states[letter] || PRIORITY[next] > PRIORITY[states[letter]]) states[letter] = next;
        }
      }
      return states;
    }

    function applyKeyboard() {
      const states = keyboardStates();
      for (const key of letterKeys) {
        const letter = key.dataset.key;
        key.classList.remove('is-correct', 'is-present', 'is-absent');
        if (states[letter]) key.classList.add(`is-${states[letter]}`);
        key.setAttribute('aria-label', states[letter] ? `${letter}, ${STATE_NAMES[states[letter]]}` : letter);
      }
    }

    function fillCell(cell, letter, mark, revealed = true) {
      cell.textContent = letter;
      cell.classList.add('is-filled');
      if (revealed) {
        cell.classList.add('is-revealed');
        if (mark) {
          cell.classList.add(`is-${mark}`);
          cell.setAttribute('aria-label', `${letter}, ${STATE_NAMES[mark]}`);
        }
      }
    }

    function renderStatic() {
      rows.forEach((row, rowIndex) => {
        [...row.children].forEach(cell => {
          cell.className = 'wordle-cell';
          cell.textContent = '';
          cell.removeAttribute('aria-label');
          cell.style.removeProperty('--i');
        });
        const guess = state.guesses[rowIndex];
        if (guess) {
          const marks = evaluate(guess);
          [...row.children].forEach((cell, index) => fillCell(cell, guess[index], marks[index]));
          if (guess === ANSWER) row.classList.add('is-winning-row');
          else row.classList.remove('is-winning-row');
        } else {
          row.classList.remove('is-winning-row');
          if (rowIndex === state.guesses.length && state.status === 'playing') {
            [...row.children].forEach((cell, index) => {
              if (state.current[index]) fillCell(cell, state.current[index], null, false);
            });
            if (state.current.length < COLS) row.children[state.current.length].classList.add('is-current');
          }
        }
      });
      applyKeyboard();
    }

    function showToast(text) {
      window.clearTimeout(toastTimer);
      toast.textContent = text;
      toast.classList.add('is-visible');
      toastTimer = window.setTimeout(() => {
        toast.classList.remove('is-visible');
        toast.textContent = '';
      }, 1800);
    }

    function shakeCurrentRow() {
      const row = rows[state.guesses.length];
      if (!row) return;
      row.classList.remove('is-shaking');
      void row.offsetWidth;
      row.classList.add('is-shaking');
      later(() => row.classList.remove('is-shaking'), 620);
    }

    function addLetter(letter) {
      if (locking || state.status !== 'playing' || state.current.length >= COLS) return;
      state.current += letter;
      save();
      renderStatic();
    }

    function removeLetter() {
      if (locking || state.status !== 'playing' || !state.current.length) return;
      state.current = state.current.slice(0, -1);
      save();
      renderStatic();
    }

    function bounceRow(row) {
      if (!row) return;
      [...row.children].forEach((cell, index) => {
        cell.style.setProperty('--i', index);
        cell.classList.add('is-bounce');
      });
    }

    function showResult(kind) {
      result.hidden = false;
      keyboard.hidden = true;
      hint.hidden = true;
      result.classList.toggle('is-win', kind === 'won');
      result.classList.toggle('is-loss', kind === 'lost');
      resultKicker.textContent = kind === 'won' ? 'RESUELTO' : 'LA PALABRA ERA';
      resultTitle.textContent = ANSWER;
      resultText.textContent = kind === 'won'
        ? 'Te has ganado un día entero de mimitos.'
        : 'Se han acabado los intentos. La palabra era MIMOS; puedes volver a intentarlo.';
      ticket.hidden = kind !== 'won';
      vouchers.hidden = kind !== 'won';
      retry.hidden = kind !== 'lost';
      if (kind === 'won') {
        grantVoucher();
        bounceRow(rows[state.guesses.indexOf(ANSWER)]);
      }
      result.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'nearest' });
    }

    function finishReveal(rowIndex, marks) {
      locking = false;
      const row = rows[rowIndex];
      [...row.children].forEach((cell, index) => {
        cell.classList.remove('is-flipping');
        cell.classList.add('is-revealed');
        if (marks[index]) {
          cell.classList.add(`is-${marks[index]}`);
          cell.setAttribute('aria-label', `${cell.textContent}, ${STATE_NAMES[marks[index]]}`);
        }
      });
      renderStatic();
      if (state.status === 'won') showResult('won');
      else if (state.status === 'lost') showResult('lost');
    }

    function submit() {
      if (locking || state.status !== 'playing') return;
      if (state.current.length < COLS) {
        showToast('Faltan letras.');
        shakeCurrentRow();
        return;
      }
      if (!WORDS.has(state.current)) {
        showToast('Esa palabra no está en la lista.');
        shakeCurrentRow();
        return;
      }
      const guess = state.current;
      const rowIndex = state.guesses.length;
      const marks = evaluate(guess);
      const won = guess === ANSWER;
      state.guesses.push(guess);
      state.current = '';
      state.status = won ? 'won' : state.guesses.length === ROWS ? 'lost' : 'playing';
      save();
      locking = true;
      const row = rows[rowIndex];
      if (reducedMotion) {
        finishReveal(rowIndex, marks);
        return;
      }
      [...row.children].forEach((cell, index) => {
        cell.style.setProperty('--i', index);
        cell.classList.add('is-flipping');
        later(() => {
          cell.classList.add('is-revealed');
          if (marks[index]) {
            cell.classList.add(`is-${marks[index]}`);
            cell.setAttribute('aria-label', `${cell.textContent}, ${STATE_NAMES[marks[index]]}`);
          }
        }, 250 + index * 150);
      });
      later(() => finishReveal(rowIndex, marks), 250 + COLS * 150 + 450);
    }

    function resetGame(clearVoucher) {
      for (const timer of timers) window.clearTimeout(timer);
      timers.length = 0;
      window.clearTimeout(toastTimer);
      locking = false;
      state = blankState();
      save();
      if (clearVoucher) {
        try { localStorage.removeItem(VOUCHER_KEY); } catch { /* Sin storage no hay vale persistente. */ }
      }
      rows.forEach(row => {
        row.classList.remove('is-shaking', 'is-winning-row');
        [...row.children].forEach(cell => cell.classList.remove('is-bounce', 'is-flipping'));
      });
      result.hidden = true;
      result.className = 'wordle-result';
      keyboard.hidden = false;
      hint.hidden = false;
      toast.classList.remove('is-visible');
      toast.textContent = '';
      renderStatic();
      showToast('Nueva partida. Tienes 6 intentos.');
      requestAnimationFrame(() => {
        if (dialog?.open) board.focus({ preventScroll: true });
      });
    }

    keyboard.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.action === 'enter') submit();
      else if (button.dataset.action === 'backspace') removeLetter();
      else if (button.dataset.key) addLetter(button.dataset.key);
    }, { signal: controller.signal });

    document.addEventListener('keydown', event => {
      if (!dialog?.open || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      const onActionKey = target?.closest('.wordle-key[data-action]');
      const onOtherButton = target?.closest('button:not(.wordle-key)');
      if ((onActionKey || onOtherButton) && (event.key === 'Enter' || event.key === ' ')) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
        return;
      }
      if (event.key === 'Backspace') {
        event.preventDefault();
        removeLetter();
        return;
      }
      if (event.key.length !== 1) return;
      const upper = event.key.toUpperCase();
      const letter = upper === 'Ñ' ? 'Ñ' : upper.normalize('NFD').replace(/\p{M}/gu, '');
      if (letter.length === 1 && ALPHABET.includes(letter)) {
        event.preventDefault();
        addLetter(letter);
      }
    }, { signal: controller.signal });

    vouchers.addEventListener('click', () => {
      dialog?.close();
      document.querySelector('#vouchers')?.click();
    });
    retry.addEventListener('click', () => resetGame(false));
    root.querySelector('.wordle-reset')?.addEventListener('click', () => resetGame(true));

    renderStatic();
    if (state.status === 'won') {
      grantVoucher();
      showResult('won');
    } else if (state.status === 'lost') {
      showResult('lost');
    }
    requestAnimationFrame(() => {
      if (dialog?.open) board.focus({ preventScroll: true });
    });
  }
};
