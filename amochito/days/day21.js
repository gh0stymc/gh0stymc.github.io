const DEV = (() => {
  try { return new URLSearchParams(location.search).has('dev'); }
  catch { return false; }
})();
const KEY = `amochito-2026-rosco${DEV ? '-dev' : ''}`;

// El orden forma AMOCHITO. Las dos O son preguntas distintas.
const QUESTIONS = [
  { letter: 'A', answer: 'ALEGRE', clue: '¿Cómo estoy cuando te veo?' },
  { letter: 'M', answer: 'MAFALDA', clue: 'Cantante de nuestra canción', alts: ['MAFALDA CARDENAL'] },
  { letter: 'O', answer: 'ORILLA', clue: '¿Dónde quieres que te pida matrimonio?', alts: ['LA ORILLA'] },
  { letter: 'C', answer: 'CORAZON', clue: '¿Qué me robaste?' },
  { letter: 'H', answer: 'HUMOR', clue: '¿Por qué cualidad te enamoraste de mí?' },
  { letter: 'I', answer: 'ITALIA', clue: 'Nuestro destino de vacaciones' },
  { letter: 'T', answer: 'TONTITO', clue: '¿Qué soy?' },
  { letter: 'O', answer: 'OJOS', clue: '¿Qué es una de las cosas que más me gustan de ti?', alts: ['TUS OJOS'] }
];
const TOTAL = QUESTIONS.length;

let activeCleanup = null;

function blank() {
  return { v: 1, solved: [], current: 0, completed: false };
}

function firstPending(solved) {
  for (let index = 0; index < TOTAL; index++) {
    if (!solved.includes(index)) return index;
  }
  return -1;
}

function load() {
  const state = blank();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved || saved.v !== 1) return state;
    if (Array.isArray(saved.solved)) {
      state.solved = [...new Set(saved.solved.filter(index => Number.isInteger(index) && index >= 0 && index < TOTAL))]
        .sort((a, b) => a - b);
    }
    state.completed = state.solved.length === TOTAL;
    if (state.completed) {
      state.current = 0;
      return state;
    }
    const current = Number(saved.current);
    state.current = Number.isInteger(current) && current >= 0 && current < TOTAL && !state.solved.includes(current)
      ? current
      : firstPending(state.solved);
    if (state.current < 0) state.current = 0;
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
    .replace(/[^A-ZÑ]/g, '');
}

function acceptedAnswers(question) {
  return [question.answer, ...(question.alts || [])].map(normalize);
}

function renderGame(root) {
  activeCleanup?.();
  const controller = new AbortController();
  const dialog = root.closest('dialog');
  dialog?.classList.add('rosco-dialog');

  const state = load();
  let wrongTimer = 0;

  function cleanup() {
    controller.abort();
    clearTimeout(wrongTimer);
    dialog?.classList.remove('rosco-dialog');
    if (activeCleanup === cleanup) activeCleanup = null;
  }
  activeCleanup = cleanup;
  dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

  root.innerHTML = `<section class="rosco-day">
    <span class="eyebrow">DÍA 21 · EL ROSCO DE NOSOTROS</span>
    <h2>Nuestro rosco</h2>
    <p class="rosco-intro">Ocho letras, ocho preguntas sobre nosotros. Escribe la respuesta que empieza por la letra que brilla; las tildes no cuentan y puedes usar «Pasapalabra».</p>
    <div class="rosco-meta">
      <span>AMOCHITO · 8 PREGUNTAS</span>
      <span class="rosco-progress"></span>
    </div>
    <div class="rosco-stage">
      <div class="rosco" role="group" aria-label="Rosco de letras de Amochito">
        <div class="rosco-center" aria-hidden="true">
          <svg class="rosco-heart" viewBox="0 0 24 24"><path d="M12 20.2C7 16.7 4 13.8 4 10.2A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 8 2.6c0 3.6-3 6.5-8 10Z"/></svg>
          <span class="rosco-word">AMOCHITO</span>
        </div>
      </div>
    </div>
    <div class="rosco-play">
      <div class="rosco-panel">
        <div class="rosco-panel-head">
          <span class="rosco-badge" aria-hidden="true"></span>
          <span class="rosco-kicker">AMOCHITO · PREGUNTA</span>
        </div>
        <p class="rosco-question"></p>
        <form class="rosco-form">
          <label class="sr-only" for="rosco-answer">Tu respuesta</label>
          <input id="rosco-answer" class="rosco-input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" placeholder="Escribe tu respuesta">
          <button class="action rosco-submit" type="submit">Responder</button>
        </form>
        <p class="rosco-status" aria-live="polite"></p>
        <button class="rosco-pass" type="button">Pasapalabra</button>
      </div>
    </div>
    <div class="rosco-win" hidden>
      <span class="eyebrow">ROSCO COMPLETADO</span>
      <h3 class="rosco-win-word" tabindex="-1" aria-label="Amochito">AMOCHITO</h3>
      <p class="rosco-win-text" aria-live="polite">Te sabes nuestro AMOCHITO de memoria. Y yo solo sé que quiero seguir escribiendo letras contigo.</p>
    </div>
    ${DEV ? '<button class="rosco-reset" type="button">Reiniciar rosco de prueba</button>' : ''}
  </section>`;

  const ring = root.querySelector('.rosco');
  const progress = root.querySelector('.rosco-progress');
  const badge = root.querySelector('.rosco-badge');
  const question = root.querySelector('.rosco-question');
  const panel = root.querySelector('.rosco-panel');
  const play = root.querySelector('.rosco-play');
  const form = root.querySelector('.rosco-form');
  const input = root.querySelector('.rosco-input');
  const status = root.querySelector('.rosco-status');
  const passButton = root.querySelector('.rosco-pass');
  const winPanel = root.querySelector('.rosco-win');
  const winWord = root.querySelector('.rosco-win-word');

  const letterButtons = QUESTIONS.map((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rosco-letter';
    button.style.setProperty('--i', String(index));
    button.dataset.index = String(index);
    button.textContent = item.letter;
    button.addEventListener('click', () => choose(index), { signal: controller.signal });
    ring.append(button);
    return button;
  });

  function say(text) {
    status.textContent = text;
  }

  function clearFeedback() {
    clearTimeout(wrongTimer);
    panel.classList.remove('is-wrong');
    input.classList.remove('is-wrong');
  }

  function paint() {
    for (let index = 0; index < TOTAL; index++) {
      const button = letterButtons[index];
      const done = state.solved.includes(index);
      button.classList.toggle('is-done', done);
      button.classList.toggle('is-current', !state.completed && index === state.current);
      button.disabled = done || state.completed;
      button.setAttribute('aria-label', `Letra ${QUESTIONS[index].letter}: ${done ? 'correcta' : 'pendiente'}`);
    }

    progress.textContent = `${state.solved.length}/${TOTAL}`;
    ring.classList.toggle('is-complete', state.completed);
    play.hidden = state.completed;
    winPanel.hidden = !state.completed;

    if (!state.completed) {
      const current = QUESTIONS[state.current];
      badge.textContent = current.letter;
      question.textContent = current.clue;
    }
  }

  function nextPending(from) {
    for (let step = 1; step < TOTAL; step++) {
      const index = (from + step) % TOTAL;
      if (!state.solved.includes(index)) return index;
    }
    return -1;
  }

  function choose(index) {
    if (state.completed || index < 0 || index >= TOTAL || state.solved.includes(index)) return;
    if (index === state.current) {
      input.focus();
      return;
    }
    state.current = index;
    save(state);
    paint();
    clearFeedback();
    input.value = '';
    say(`Te toca la ${QUESTIONS[index].letter}.`);
    input.focus();
  }

  function complete() {
    state.completed = true;
    state.current = 0;
    save(state);
    paint();
    clearFeedback();
    say('');
    requestAnimationFrame(() => {
      winPanel.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'nearest'
      });
      winWord.focus?.({ preventScroll: true });
    });
  }

  function submit() {
    if (state.completed) return;
    const current = QUESTIONS[state.current];
    const value = normalize(input.value);
    if (!value) {
      say('Escribe una respuesta, tontito.');
      input.focus();
      return;
    }

    if (acceptedAnswers(current).includes(value)) {
      state.solved = [...new Set([...state.solved, state.current])].sort((a, b) => a - b);
      clearFeedback();
      const next = nextPending(state.current);
      if (next === -1) {
        complete();
        return;
      }
      state.current = next;
      save(state);
      paint();
      input.value = '';
      say(`¡Bien! Ahora la ${QUESTIONS[next].letter}.`);
      input.focus();
      return;
    }

    clearTimeout(wrongTimer);
    panel.classList.add('is-wrong');
    input.classList.add('is-wrong');
    wrongTimer = setTimeout(() => {
      panel.classList.remove('is-wrong');
      input.classList.remove('is-wrong');
    }, 650);
    say('Casi… prueba otra vez.');
    input.select?.();
  }

  function pass() {
    if (state.completed) return;
    const next = nextPending(state.current);
    if (next === -1) {
      say('Solo queda esta letra; no hay otra a la que pasar.');
      input.focus();
      return;
    }
    state.current = next;
    save(state);
    paint();
    clearFeedback();
    input.value = '';
    say('Pasapalabra. Volvemos a esta letra luego.');
    input.focus();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    submit();
  }, { signal: controller.signal });

  passButton.addEventListener('click', pass, { signal: controller.signal });

  input.addEventListener('input', () => {
    if (input.classList.contains('is-wrong')) {
      clearFeedback();
      say('');
    }
  }, { signal: controller.signal });

  root.querySelector('.rosco-reset')?.addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch { /* Sin storage. */ }
    renderGame(root);
  }, { signal: controller.signal });

  paint();
  if (state.completed) {
    winPanel.hidden = false;
  } else {
    say(`Te toca la ${QUESTIONS[state.current].letter}.`);
  }
}

export default {
  title: 'El rosco de nosotros',
  render: renderGame
};
