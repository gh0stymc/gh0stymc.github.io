const DEV = new URLSearchParams(location.search).has('dev');
const KEY = `amochito-2026-flower${DEV ? '-dev' : ''}`;
const VOUCHER_KEY = `amochito-2026-flower-voucher${DEV ? '-dev' : ''}`;
const PETALS = 15;
const MESSAGE = 'Vale por un ramo de flores';
let activeCleanup = null;

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 1 && Array.isArray(saved.plucked)) {
      const plucked = [...new Set(saved.plucked.filter(index => Number.isInteger(index) && index >= 0 && index < PETALS))];
      return { v: 1, plucked, completed: saved.completed === true || plucked.length === PETALS };
    }
  } catch { /* La flor funciona sin almacenamiento. */ }
  return { v: 1, plucked: [], completed: false };
}

export function hasFlowerVoucher() {
  try { return localStorage.getItem(VOUCHER_KEY) === 'bouquet'; }
  catch { return false; }
}

export function renderFlowerVoucher(root) {
  if (!hasFlowerVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket"><small>LA FLOR · DÍA 12</small><strong>Vale por un ramo de flores</strong>Sin fecha de caducidad · 1 uso</div>');
}

export default {
  title: 'Me quiere, no me quiere',
  render(root) {
    activeCleanup?.();
    const controller = new AbortController();
    const dialog = root.closest('dialog');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let state = readState();
    let finishedTimer = 0;
    dialog?.classList.add('flower-dialog');

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch { /* Se conserva el progreso en memoria. */ }
    }

    function grantVoucher() {
      try { localStorage.setItem(VOUCHER_KEY, 'bouquet'); }
      catch { /* El vale se muestra igualmente en esta visita. */ }
    }

    function cleanup() {
      window.clearTimeout(finishedTimer);
      controller.abort();
      dialog?.classList.remove('flower-dialog');
      if (activeCleanup === cleanup) activeCleanup = null;
    }
    activeCleanup = cleanup;
    dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

    root.innerHTML = `<section class="flower-day">
      <header class="flower-header">
        <span class="eyebrow">DÍA 12 · LA FLOR TIENE LA ÚLTIMA PALABRA</span>
        <h2>Me quiere, no me quiere…</h2>
        <p>Toca los pétalos, uno a uno. La última palabra es de la flor.</p>
      </header>
      <div class="flower-stage">
        <div class="flower" role="group" aria-label="Flor de 15 pétalos">
          <div class="flower-petals"></div>
          <div class="flower-center" aria-hidden="true"><span>♡</span></div>
        </div>
        <p class="flower-message" role="status" aria-live="polite">Elige un pétalo y empieza a preguntar.</p>
      </div>
      <p class="flower-counter" aria-live="polite"></p>
      <div class="flower-result" hidden role="status" aria-live="polite">
        <span class="eyebrow">LA FLOR HA HABLADO</span>
        <h3>Me quiere.</h3>
        <div class="ticket flower-ticket"><small>TU PREMIO</small><strong>${MESSAGE}</strong>Guardado en «Mis vales» · 1 uso</div>
        <button class="action flower-vouchers" type="button">Ver mis vales</button>
      </div>
      ${DEV ? '<button class="flower-reset" type="button">Reiniciar flor de prueba</button>' : ''}
    </section>`;

    const petalsEl = root.querySelector('.flower-petals');
    const message = root.querySelector('.flower-message');
    const counter = root.querySelector('.flower-counter');
    const result = root.querySelector('.flower-result');
    const flower = root.querySelector('.flower');
    const petals = [];

    for (let index = 0; index < PETALS; index++) {
      const angle = index * (360 / PETALS);
      const petal = document.createElement('button');
      petal.type = 'button';
      petal.className = 'petal';
      petal.style.setProperty('--angle', `${angle}deg`);
      petal.style.setProperty('--delay', `${(index % 5) * .04}s`);
      petal.setAttribute('aria-label', `Pétalo ${index + 1}`);
      petal.innerHTML = '<span class="petal-shape"></span>';
      petal.addEventListener('click', () => pluck(index, petal));
      petalsEl.append(petal);
      petals.push(petal);
    }

    function updateCounter() {
      const left = PETALS - state.plucked.length;
      counter.textContent = state.completed ? 'La flor ya lo tiene clarísimo.' : `${left} ${left === 1 ? 'pétalo' : 'pétalos'} por descubrir`;
    }

    function showResult() {
      result.hidden = false;
      flower.classList.add('is-done');
      message.textContent = 'Me quiere.';
      message.classList.add('is-final');
      updateCounter();
    }

    function showMessage(text) {
      message.textContent = text;
      message.classList.remove('is-final');
      message.classList.remove('is-pop');
      void message.offsetWidth;
      message.classList.add('is-pop');
    }

    function pluck(index, petal) {
      if (state.completed || state.plucked.includes(index)) return;
      state.plucked.push(index);
      const count = state.plucked.length;
      const last = count === PETALS;
      if (last) {
        state.completed = true;
        grantVoucher();
      }
      save();
      petal.classList.add('is-plucked');
      petal.disabled = true;
      petal.setAttribute('aria-hidden', 'true');
      if (reducedMotion) petal.hidden = true;
      else window.setTimeout(() => { petal.hidden = true; }, 720);
      showMessage(count % 2 === 1 ? 'Me quiere.' : 'No me quiere.');
      updateCounter();
      if (last) {
        finishedTimer = window.setTimeout(showResult, reducedMotion ? 0 : 720);
      }
    }

    root.querySelector('.flower-vouchers').addEventListener('click', () => {
      dialog?.close();
      document.querySelector('#vouchers')?.click();
    });

    root.querySelector('.flower-reset')?.addEventListener('click', () => {
      window.clearTimeout(finishedTimer);
      state = { v: 1, plucked: [], completed: false };
      save();
      try { localStorage.removeItem(VOUCHER_KEY); } catch { /* Sin storage no hay vale persistente. */ }
      for (const petal of petals) {
        petal.hidden = false;
        petal.disabled = false;
        petal.classList.remove('is-plucked');
        petal.removeAttribute('aria-hidden');
      }
      flower.classList.remove('is-done');
      result.hidden = true;
      message.textContent = 'Elige un pétalo y empieza a preguntar.';
      message.classList.remove('is-final', 'is-pop');
      updateCounter();
    });

    // Restaura los pétalos ya arrancados sin volver a animarlos.
    for (const index of state.plucked) {
      const petal = petals[index];
      if (!petal) continue;
      petal.hidden = true;
      petal.disabled = true;
      petal.classList.add('is-plucked');
    }

    updateCounter();
    if (state.completed) {
      grantVoucher();
      showResult();
    } else if (state.plucked.length) {
      const count = state.plucked.length;
      message.textContent = count % 2 === 1 ? 'Me quiere.' : 'No me quiere.';
    }
  }
};
