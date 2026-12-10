const DEV = new URLSearchParams(location.search).has('dev');
const KEY = `amochito-2026-roulette${DEV ? '-dev' : ''}`;
const VOUCHER_KEY = `amochito-2026-roulette-voucher${DEV ? '-dev' : ''}`;
const SLICES = [
  { id: 'sunset', label: 'ATARDECER + CENA', title: 'Ir a ver el atardecer + cena', icon: 'sun' },
  ...Array.from({ length: 9 }, () => ({ id: 'mimitos', label: 'MIMITOS', title: 'Me tienes que dar mimitos', icon: 'heart' }))
];
const STEP = 360 / SLICES.length;
let activeCleanup = null;

export function hasRouletteVoucher() {
  try { return localStorage.getItem(VOUCHER_KEY) === 'sunset'; }
  catch { return false; }
}

export function renderRouletteVoucher(root) {
  if (!hasRouletteVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket"><small>RULETA DE PLANES · DÍA 11</small><strong>Vale por ir a ver el atardecer + cena</strong>Sin fecha de caducidad · 1 uso</div>');
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 1 && (saved.result === null || ['mimitos', 'sunset'].includes(saved.result)) && Number.isInteger(saved.spins) && saved.spins >= 0) return saved;
  } catch { /* La ruleta funciona igual sin almacenamiento. */ }
  return { v: 1, result: null, spins: 0 };
}

export default {
  title: 'La ruleta de los planes',
  render(root) {
    activeCleanup?.();
    const controller = new AbortController();
    const dialog = root.closest('dialog');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let state = readState();
    let spinning = false;
    let rotation = 0;
    let timer = 0;
    dialog?.classList.add('roulette-dialog');

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch { /* Se conserva el resultado en memoria. */ }
    }

    function cleanup() {
      window.clearTimeout(timer);
      controller.abort();
      dialog?.classList.remove('roulette-dialog');
      if (activeCleanup === cleanup) activeCleanup = null;
    }
    activeCleanup = cleanup;
    dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

    const labels = SLICES.map((slice, index) => {
      const angle = index * STEP + STEP / 2;
      const theta = (angle - 90) * Math.PI / 180;
      const x = 50 + Math.cos(theta) * 34;
      const y = 50 + Math.sin(theta) * 34;
      const flip = angle > 180;
      const icon = slice.icon === 'sun'
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S3 15.1 3 8.6C3 3.8 9 2 12 6.2 15 2 21 3.8 21 8.6 21 15.1 12 21 12 21Z" fill="currentColor"/></svg>';
      const text = slice.id === 'sunset' ? 'ATARDECER<br>+ CENA' : slice.label;
      return `<span class="roulette-label${flip ? ' is-flipped' : ''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--rot:${angle - 90 + (flip ? 180 : 0)}deg">${icon}<b>${text}</b></span>`;
    }).join('');

    root.innerHTML = `<section class="roulette-day">
      <header class="roulette-header">
        <span class="eyebrow">DÍA 11 · FERIA DE PLANES</span>
        <h2>Gira y acepta tu destino</h2>
        <p>La ciencia de feria nunca falla. Casi nunca.</p>
      </header>
      <div class="roulette-stage">
        <div class="roulette-glow" aria-hidden="true"></div>
        <div class="roulette-shell">
          <div class="roulette-bulbs" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
          <div class="roulette-wheel" aria-label="Ruleta de 10 planes">
            <div class="roulette-face"></div>
            <div class="roulette-labels">${labels}</div>
          </div>
          <button class="roulette-spin" type="button"><span>GIRAR</span></button>
          <svg class="roulette-pointer" viewBox="0 0 36 48" aria-hidden="true">
            <path d="M18 46 4.2 21.5a9.8 9.8 0 1 1 27.6 0Z" fill="#a34e61"/>
            <path d="M18 43 6.5 22.2A8 8 0 1 1 29.5 22.2Z" fill="#bd6881"/>
            <circle cx="18" cy="16" r="7" fill="#fff4e9"/>
            <circle cx="18" cy="16" r="3" fill="#e8b4c4"/>
          </svg>
        </div>
      </div>
      <p class="roulette-spins" aria-live="polite">${state.spins ? `${state.spins} ${state.spins === 1 ? 'giro' : 'giros'} · la suerte está echada` : 'Aún no has girado. La suerte espera.'}</p>
      <div class="roulette-result" hidden role="status" aria-live="polite">
        <span class="roulette-result-kicker">HA SALIDO…</span>
        <div class="roulette-result-icon"></div>
        <p class="roulette-result-title"></p>
        <p class="roulette-voucher-note" hidden>Guardado en «Mis vales»</p>
        <button class="action roulette-again" type="button">Girar otra vez</button>
      </div>
      ${DEV ? '<button class="roulette-reset" type="button">Reiniciar prueba (no toca la partida real)</button>' : ''}
    </section>`;

    const wheel = root.querySelector('.roulette-wheel');
    const spinButton = root.querySelector('.roulette-spin');
    const result = root.querySelector('.roulette-result');
    const resultTitle = root.querySelector('.roulette-result-title');
    const resultIcon = root.querySelector('.roulette-result-icon');
    const spinsText = root.querySelector('.roulette-spins');

    const ICONS = {
      sun: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="8" fill="currentColor"/><path d="M24 4v6m0 28v6M4 24h6m28 0h6M9.9 9.9l4.2 4.2m19.8 19.8 4.2 4.2M38.1 9.9l-4.2 4.2M14.1 33.9l-4.2 4.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
      heart: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 42S6 31.6 6 17.2C6 7.6 18 4.4 24 12.4 30 4.4 42 7.6 42 17.2 42 31.6 24 42 24 42Z" fill="currentColor"/></svg>'
    };

    function showResult(id, first = false) {
      state.result = id;
      save();
      if (id === 'sunset') {
        try { localStorage.setItem(VOUCHER_KEY, 'sunset'); }
        catch { /* El vale no se pierde si storage falla y la partida sigue abierta. */ }
      }
      const slice = SLICES.find(item => item.id === id);
      result.hidden = false;
      result.className = `roulette-result is-${id}${first ? ' is-first' : ''}`;
      resultIcon.innerHTML = ICONS[slice.icon];
      resultTitle.textContent = slice.title;
      root.querySelector('.roulette-voucher-note').hidden = id !== 'sunset';
      result.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'nearest' });
    }

    function spin() {
      if (spinning) return;
      spinning = true;
      spinButton.disabled = true;
      result.hidden = true;
      const winner = Math.floor(Math.random() * SLICES.length);
      const center = winner * STEP + STEP / 2;
      const jitter = (Math.random() - 0.5) * (STEP * 0.55);
      const target = (360 - center + jitter + 360) % 360;
      const delta = (target - (rotation % 360) + 360) % 360;
      rotation += 360 * (reducedMotion ? 1 : 5) + delta;
      wheel.style.transform = `rotate(${rotation}deg)`;
      spinButton.classList.add('is-spinning');
      const duration = reducedMotion ? 300 : 5600;
      timer = window.setTimeout(() => {
        if (controller.signal.aborted) return;
        state.spins += 1;
        spinButton.classList.remove('is-spinning');
        spinButton.disabled = false;
        spinning = false;
        spinsText.textContent = `${state.spins} ${state.spins === 1 ? 'giro' : 'giros'} · la suerte está echada`;
        showResult(SLICES[winner].id);
      }, duration);
    }

    spinButton.addEventListener('click', spin);
    root.querySelector('.roulette-again').addEventListener('click', () => {
      result.hidden = true;
      spin();
    });
    root.querySelector('.roulette-reset')?.addEventListener('click', () => {
      window.clearTimeout(timer);
      spinning = false;
      state = { v: 1, result: null, spins: 0 };
      save();
      try { localStorage.removeItem(VOUCHER_KEY); } catch { /* Sin storage no hay vale persistente. */ }
      rotation = 0;
      wheel.style.transform = '';
      spinButton.disabled = false;
      result.hidden = true;
      spinsText.textContent = 'Aún no has girado. La suerte espera.';
    });

    if (state.result) showResult(state.result);
  }
};
