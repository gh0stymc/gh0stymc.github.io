const DEV = new URLSearchParams(location.search).has('dev');
const KEY = `amochito-2026-kisses${DEV ? '-dev' : ''}`;
const VOUCHER_KEY = `amochito-2026-kisses-voucher${DEV ? '-dev' : ''}`;
const MAX = 999;
let activeCleanup = null;

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 1) {
      const count = Number.isInteger(saved.count) ? Math.min(Math.max(0, saved.count), MAX) : 0;
      const done = saved.done === true && count > 0;
      return { v: 1, count, done };
    }
  } catch { /* El contador funciona igual sin almacenamiento. */ }
  return { v: 1, count: 0, done: false };
}

function readVoucherCount() {
  try {
    const value = Number(localStorage.getItem(VOUCHER_KEY));
    if (Number.isFinite(value) && value > 0) return Math.min(Math.floor(value), MAX);
  } catch { /* Sin vale guardado. */ }
  return 0;
}

export function hasKissesVoucher() {
  return readVoucherCount() > 0;
}

export function renderKissesVoucher(root) {
  const count = readVoucherCount();
  if (!count) return;
  const label = count === 1 ? '1 beso' : `${count} besos`;
  root.insertAdjacentHTML('beforeend', `<div class="ticket kisses-ticket"><small>CONTADOR DE BESOS · DÍA 15</small><strong>Vale por ${label}</strong>Sin fecha de caducidad · 1 uso</div>`);
}

export default {
  title: 'Contador de besos',
  render(root) {
    activeCleanup?.();
    const controller = new AbortController();
    const dialog = root.closest('dialog');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let state = readState();
    const savedCount = readVoucherCount();
    if (savedCount > 0 && !state.done) state = { v: 1, count: savedCount, done: true };
    if (state.done && savedCount <= 0) {
      try { localStorage.setItem(VOUCHER_KEY, String(state.count)); } catch { /* El vale se muestra igual. */ }
    }
    dialog?.classList.add('kisses-dialog');

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch { /* Se conserva en memoria. */ }
    }

    function grantVoucher() {
      try { localStorage.setItem(VOUCHER_KEY, String(state.count)); }
      catch { /* El vale se muestra igual en esta visita. */ }
    }

    function cleanup() {
      controller.abort();
      dialog?.classList.remove('kisses-dialog');
      if (activeCleanup === cleanup) activeCleanup = null;
    }
    activeCleanup = cleanup;
    dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

    root.innerHTML = `<section class="kisses-day">
      <header class="kisses-header">
        <span class="eyebrow">DÍA 15 · CONTADOR DE BESOS</span>
        <h2>¿Cuántos besos quieres?</h2>
        <p>Toca el corazón todas las veces que quieras.</p>
      </header>
      <div class="kisses-stage">
        <div class="kisses-count-wrap">
          <span class="kisses-number" aria-live="polite">0</span>
          <span class="kisses-label">besos</span>
        </div>
        <div class="kisses-heart-zone">
          <div class="kisses-floats" aria-hidden="true"></div>
          <button class="kisses-heart" type="button" aria-label="Dar un beso">
            <svg viewBox="0 0 120 110" aria-hidden="true">
              <defs>
                <linearGradient id="kissHeartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#f3a6b8"/>
                  <stop offset="100%" stop-color="#d96a86"/>
                </linearGradient>
              </defs>
              <path d="M60 102C60 102 8 71 8 38C8 18 24 6 42 8C51 9 57 15 60 22C63 15 69 9 78 8C96 6 112 18 112 38C112 71 60 102 60 102Z" fill="url(#kissHeartGrad)"/>
              <path d="M42 20C32 20 20 28 20 42C20 48 22 54 26 60" fill="none" stroke="#fff4f6" stroke-width="4" stroke-linecap="round" opacity=".75"/>
              <path d="M78 24C84 24 92 28 96 36" fill="none" stroke="#fff4f6" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>
            </svg>
          </button>
        </div>
        <p class="kisses-hint">Cuantos más quieras, más grande se hace.</p>
        <button class="action kisses-done" type="button">Hecho</button>
      </div>
      <div class="kisses-result" hidden role="status" aria-live="polite">
        <span class="eyebrow">PEDIDO REGISTRADO</span>
        <h3>¿Solo quieres estos poquitos?</h3>
        <p class="kisses-result-text"></p>
        <div class="ticket kisses-ticket"><small>TU VALE</small><strong class="kisses-voucher-text"></strong>Guardado en «Mis vales» · 1 uso</div>
        <button class="action kisses-vouchers" type="button">Ver mis vales</button>
      </div>
      ${DEV ? '<button class="kisses-reset" type="button">Reiniciar contador de prueba</button>' : ''}
    </section>`;

    const number = root.querySelector('.kisses-number');
    const label = root.querySelector('.kisses-label');
    const heart = root.querySelector('.kisses-heart');
    const floats = root.querySelector('.kisses-floats');
    const hint = root.querySelector('.kisses-hint');
    const doneButton = root.querySelector('.kisses-done');
    const stage = root.querySelector('.kisses-stage');
    const result = root.querySelector('.kisses-result');
    const resultText = root.querySelector('.kisses-result-text');
    const voucherText = root.querySelector('.kisses-voucher-text');
    const vouchers = root.querySelector('.kisses-vouchers');

    function countLabel(count) {
      return count === 1 ? 'beso' : 'besos';
    }

    function update() {
      number.textContent = String(state.count);
      label.textContent = countLabel(state.count);
      const size = Math.min(2.6 + Math.min(state.count, 180) * 0.065, 8.2);
      number.style.fontSize = `clamp(2.8rem, ${size}rem, 8.4rem)`;
      doneButton.disabled = state.count <= 0;
      heart.disabled = state.done;
      heart.setAttribute('aria-label', state.done ? 'Contador terminado' : `Dar un beso. Llevas ${state.count}`);
    }

    function spawnFloat() {
      if (reducedMotion) return;
      const item = document.createElement('span');
      item.className = 'kisses-float';
      item.textContent = '+1';
      item.style.setProperty('--x', `${(Math.random() * 70) - 35}px`);
      item.style.setProperty('--r', `${(Math.random() * 26) - 13}deg`);
      floats.append(item);
      item.addEventListener('animationend', () => item.remove(), { once: true });
    }

    function showResult() {
      stage.hidden = true;
      result.hidden = false;
      const count = state.count;
      resultText.textContent = count === 1
        ? 'Has pedido 1 beso. Me parece sospechosamente poco.'
        : `Has pedido ${count} besos. Me parece sospechosamente poco.`;
      voucherText.textContent = `Vale por ${count === 1 ? '1 beso' : `${count} besos`}`;
      result.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'nearest' });
    }

    heart.addEventListener('click', () => {
      if (state.done || state.count >= MAX) return;
      state.count += 1;
      save();
      update();
      spawnFloat();
      heart.classList.remove('is-popping');
      void heart.offsetWidth;
      heart.classList.add('is-popping');
      number.classList.remove('is-bumping');
      void number.offsetWidth;
      number.classList.add('is-bumping');
    }, { signal: controller.signal });

    heart.addEventListener('animationend', event => {
      if (event.animationName === 'kisses-pop') heart.classList.remove('is-popping');
    }, { signal: controller.signal });

    doneButton.addEventListener('click', () => {
      if (state.done || state.count <= 0) return;
      state.done = true;
      save();
      grantVoucher();
      update();
      showResult();
    }, { signal: controller.signal });

    vouchers.addEventListener('click', () => {
      dialog?.close();
      document.querySelector('#vouchers')?.click();
    }, { signal: controller.signal });

    root.querySelector('.kisses-reset')?.addEventListener('click', () => {
      state = { v: 1, count: 0, done: false };
      save();
      try { localStorage.removeItem(VOUCHER_KEY); } catch { /* Sin storage. */ }
      stage.hidden = false;
      result.hidden = true;
      floats.replaceChildren();
      update();
    }, { signal: controller.signal });

    update();
    if (state.done) showResult();
  }
};
