const DEV = new URLSearchParams(location.search).has('dev');
const KEY = `amochito-2026-love-meter${DEV ? '-dev' : ''}`;
const HEART = '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 28S2 19.2 2 10.1C2 2.8 11-.1 16 6.4 21-.1 30 2.8 30 10.1 30 19.2 16 28 16 28Z" fill="currentColor"/></svg>';
let activeCleanup = null;

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 1 && Number.isInteger(saved.percent) && saved.percent >= 1 && saved.percent <= 100 && ['input', 'measuring', 'complete'].includes(saved.phase)) return saved;
  } catch { /* La experiencia también funciona sin almacenamiento. */ }
  return { v: 1, percent: 1, phase: 'input' };
}

export default {
  title: 'El medidor de cuánto nos queremos',
  render(root) {
    activeCleanup?.();
    const dialog = root.closest('dialog');
    const controller = new AbortController();
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let state = readState();
    let raf = 0;
    let lastStage = '';
    let startTime = null;
    let measuring = false;
    dialog?.classList.add('love-meter-dialog');

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch { /* Se mantiene el resultado en memoria. */ }
    }

    function cleanup() {
      cancelAnimationFrame(raf);
      controller.abort();
      dialog?.classList.remove('love-meter-dialog');
      if (activeCleanup === cleanup) activeCleanup = null;
    }
    activeCleanup = cleanup;
    dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

    root.innerHTML = `<section class="love-meter">
      <header class="lm-header">
        <span class="eyebrow">DÍA 10 · LABORATORIO DEL AMOR</span>
        <h2>¿Cuánto nos queremos?</h2>
        <p>Hoy lo vamos a medir. Por ciencia, claramente.</p>
      </header>
      <div class="lm-steps" aria-label="Turnos"><span class="is-active">01 · Tú a mí</span><i></i><span>02 · Yo a ti</span></div>
      <div class="lm-machine" data-stage="input">
        <div class="lm-machine-top"><span><i class="lm-led"></i> AMOCHITO LAB</span><span class="lm-device-state">ESPERANDO TU RESPUESTA</span></div>
        <div class="lm-screen">
          <div class="lm-scanlines" aria-hidden="true"></div>
          <span class="lm-kicker">PRIMER TURNO</span>
          <h3 class="lm-turn-title">¿Cuánto me quieres tú?</h3>
          <div class="lm-reading" aria-hidden="true"><span class="lm-number">1</span><span class="lm-unit">%</span></div>
          <span class="lm-reading-accessible">1 por ciento</span>
          <div class="lm-meter-wrap">
            <div class="lm-meter" role="progressbar" aria-label="Cantidad de amor" aria-valuemin="0" aria-valuemax="100" aria-valuenow="1"><div class="lm-fill"></div><div class="lm-segments" aria-hidden="true"></div></div>
            <div class="lm-cracks" aria-hidden="true"><svg viewBox="0 0 400 80" preserveAspectRatio="none"><path d="m155 0 17 26-21 12 23 42M172 26l32 9 12-15M270 0l-14 28 18 15-24 37M256 28l-31 13 5 15"/></svg></div>
            <div class="lm-shards" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--i:${i};--dx:${(i - 4.5) * 28}px;--dy:${i % 2 ? -75 - i * 7 : 50 + i * 7}px;--angle:${i * 43 - 180}deg"></i>`).join('')}</div>
          </div>
          <div class="lm-scale" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100 %</span></div>
          <p class="lm-status" role="status" aria-live="polite">Desliza la barra. Prometo no juzgar… mucho.</p>
          <div class="lm-particles" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<span style="--x:${7 + i * 7.7}%;--delay:${i * .09}s;--drift:${(i % 3 - 1) * 55}px">${HEART}</span>`).join('')}</div>
        </div>
        <form class="lm-controls">
          <label for="lm-range">Tu respuesta, de 1 a 100 %</label>
          <input id="lm-range" type="range" min="1" max="100" step="1" value="1" aria-valuetext="1 por ciento">
          <div class="lm-range-labels" aria-hidden="true"><span>1 %</span><span>100 %</span></div>
          <button class="action lm-submit" type="submit">Enviar mi respuesta ${HEART}</button>
        </form>
        <div class="lm-warning" role="alertdialog" aria-modal="true" aria-labelledby="lm-warning-message" hidden>
          <div class="lm-warning-card">
            <span class="eyebrow">AJÁ…</span>
            <p id="lm-warning-message">ya sabia yo que no me querias</p>
            <button class="action lm-warning-continue" type="button">Volver a intentarlo</button>
          </div>
        </div>
        <div class="lm-measuring-note" hidden><span class="lm-spinner" aria-hidden="true"></span><span>Medición en curso. No te alejes…</span></div>
      </div>
      <section class="lm-result" hidden aria-label="Comparación de resultados">
        <span class="eyebrow">RESULTADOS OFICIALES, CERO DISCUSIONES</span>
        <div class="lm-comparison">
          <div class="lm-score lm-score-hers"><span>Tú a mí</span><strong></strong><div><i></i></div></div>
          <span class="lm-vs" aria-hidden="true">vs.</span>
          <div class="lm-score lm-score-his"><span>Yo a ti</span><strong aria-label="Infinito">∞</strong><div><i></i></div></div>
        </div>
        <p class="lm-final-phrase">ya sabia que yo t queria mas</p>
        <button class="lm-replay" type="button">Volver a ver la medición</button>
      </section>
      ${DEV ? '<button class="lm-dev-reset" type="button">Reiniciar prueba (no toca la partida real)</button>' : ''}
    </section>`;

    const machine = root.querySelector('.lm-machine');
    const form = root.querySelector('.lm-controls');
    const slider = root.querySelector('#lm-range');
    const number = root.querySelector('.lm-number');
    const unit = root.querySelector('.lm-unit');
    const reading = root.querySelector('.lm-reading-accessible');
    const fill = root.querySelector('.lm-fill');
    const meter = root.querySelector('.lm-meter');
    const status = root.querySelector('.lm-status');
    const kicker = root.querySelector('.lm-kicker');
    const title = root.querySelector('.lm-turn-title');
    const device = root.querySelector('.lm-device-state');
    const note = root.querySelector('.lm-measuring-note');
    const result = root.querySelector('.lm-result');
    const warning = root.querySelector('.lm-warning');
    const steps = root.querySelectorAll('.lm-steps span');

    function setValue(value, label) {
      number.textContent = value === Infinity ? '∞' : Math.floor(value).toLocaleString('es-ES');
      unit.hidden = value === Infinity;
      fill.style.width = `${Math.min(100, Math.max(0, value))}%`;
      meter.setAttribute('aria-valuenow', String(Math.min(100, value)));
      meter.setAttribute('aria-valuetext', label || `${Math.floor(value)} por ciento`);
      reading.textContent = label || `${Math.floor(value)} por ciento`;
    }

    function stage(name, message, deviceLabel) {
      if (lastStage === name) return;
      lastStage = name;
      machine.dataset.stage = name;
      status.textContent = message;
      device.textContent = deviceLabel;
    }

    function paintInput() {
      slider.value = state.percent;
      slider.style.setProperty('--range-fill', `${(state.percent - 1) / 99 * 100}%`);
      slider.setAttribute('aria-valuetext', `${state.percent} por ciento`);
      setValue(state.percent);
    }

    function showResult(focus = false) {
      measuring = false;
      cancelAnimationFrame(raf);
      state.phase = 'complete';
      save();
      form.hidden = true;
      note.hidden = true;
      kicker.textContent = 'SEGUNDO TURNO';
      title.textContent = 'Lo que te quiero yo a ti';
      steps[0].classList.remove('is-active');
      steps[1].classList.add('is-active');
      stage('infinite', 'Resultado: infinito. Esto no cabe en una barrita.', 'LÍMITE NO ENCONTRADO');
      setValue(Infinity, 'Infinito');
      const score = result.querySelector('.lm-score-hers');
      score.querySelector('strong').textContent = `${state.percent} %`;
      score.querySelector('i').style.width = `${state.percent}%`;
      result.hidden = false;
      if (focus) {
        result.setAttribute('tabindex', '-1');
        result.focus({ preventScroll: true });
        result.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'nearest' });
      }
    }

    function tick(now) {
      if (!measuring || controller.signal.aborted) return;
      if (startTime === null) startTime = now;
      const elapsed = (now - startTime) * (reducedMotion ? 4 : 1);
      if (elapsed < 1500) {
        stage('reset', 'Respuesta recibida. Ahora me toca a mí.', 'CALIBRANDO SENSORES');
        setValue(0);
      } else if (elapsed < 4400) {
        const progress = (elapsed - 1500) / 2900;
        stage('filling', 'Midiendo lo que te quiero…', 'ANALIZANDO MIMITOS');
        setValue(100 * (1 - (1 - progress) ** 2));
      } else if (elapsed < 6600) {
        stage('overload', 'Espera… ¿quién ha puesto este límite tan pequeño?', 'ERROR 100 · CAPACIDAD EXCEDIDA');
        setValue(101 + ((elapsed - 4400) / 2200) ** 2 * 9898, 'Fuera de escala');
      } else if (elapsed < 8200) {
        stage('broken', 'Demasiado amor. El medidor no ha aguantado.', 'FALLO DEL SISTEMA');
        setValue(9999 + (elapsed - 6600) * 73, 'El medidor ha superado su límite');
      } else if (elapsed < 10300) {
        stage('infinite', 'Ah, vale. No era un error. Era infinito.', 'LÍMITE NO ENCONTRADO');
        setValue(Infinity, 'Infinito');
      } else {
        showResult(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    }

    function measure() {
      if (measuring) return;
      warning.hidden = true;
      measuring = true;
      startTime = null;
      lastStage = '';
      state.phase = 'measuring';
      save();
      result.hidden = true;
      form.hidden = true;
      note.hidden = false;
      kicker.textContent = 'SEGUNDO TURNO';
      title.textContent = 'Lo que te quiero yo a ti';
      steps[0].classList.remove('is-active');
      steps[1].classList.add('is-active');
      setValue(0);
      raf = requestAnimationFrame(tick);
    }

    slider.addEventListener('input', () => {
      state.percent = Number(slider.value);
      paintInput();
      save();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (state.percent < 100) {
        form.hidden = true;
        warning.hidden = false;
        root.querySelector('.lm-warning-continue').focus();
      } else measure();
    });
    root.querySelector('.lm-warning-continue').addEventListener('click', () => {
      state = { v: 1, percent: 1, phase: 'input' };
      save();
      warning.hidden = true;
      form.hidden = false;
      paintInput();
      slider.focus();
    });
    root.querySelector('.lm-replay').addEventListener('click', () => {
      machine.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
      measure();
    });
    root.querySelector('.lm-dev-reset')?.addEventListener('click', () => {
      cancelAnimationFrame(raf);
      measuring = false;
      state = { v: 1, percent: 1, phase: 'input' };
      save();
      lastStage = '';
      result.hidden = true;
      warning.hidden = true;
      form.hidden = false;
      note.hidden = true;
      kicker.textContent = 'PRIMER TURNO';
      title.textContent = '¿Cuánto me quieres tú?';
      steps[0].classList.add('is-active');
      steps[1].classList.remove('is-active');
      stage('input', 'Desliza la barra. Prometo no juzgar… mucho.', 'ESPERANDO TU RESPUESTA');
      paintInput();
    });

    paintInput();
    if (state.phase === 'complete') showResult();
    else if (state.phase === 'measuring') measure();
  }
};
