import { QUESTIONS } from './day14-data.js';
import { findAnswer, words } from '../js/answer-match.js';

const DEV = new URLSearchParams(location.search).has('dev');
const KEY = `amochito-2026-lovellion${DEV ? '-dev' : ''}`;
const SECONDS = 25;
const MAX_METERS = QUESTIONS.length * 1000;
const COLORS = { 0: '#9aa8b5', 10: '#4fe0b5', 40: '#4db8ff', 70: '#b98bff', 100: '#ff6f9f' };
const TIERS = { 0: 'Sin respuesta', 10: 'Común', 40: 'Raro', 70: 'Épico', 100: 'One in a lovellion 💗' };
let activeCleanup = null;

function readBest() {
  try { return Number(localStorage.getItem(KEY)) || 0; }
  catch { return 0; }
}

const meters = n => `${n.toLocaleString('es-ES', { useGrouping: 'always' })} m`;

export default {
  title: 'One in a lovellion',
  render(root) {
    activeCleanup?.();
    const controller = new AbortController();
    const dialog = root.closest('dialog');
    let timer = 0;
    let index = 0;
    let depth = 0;
    let shown = 0;
    let frame = 0;
    const waits = new Set();
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    function later(action, ms) {
      const id = setTimeout(() => { waits.delete(id); action(); }, calm ? Math.min(ms, 300) : ms);
      waits.add(id);
    }

    function cleanup() {
      clearInterval(timer);
      cancelAnimationFrame(frame);
      waits.forEach(clearTimeout);
      waits.clear();
      controller.abort();
      if (activeCleanup === cleanup) activeCleanup = null;
    }
    activeCleanup = cleanup;
    dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

    root.innerHTML = `<section class="lovellion">
      <span class="eyebrow">DÍA 14 · ONE IN A LOVELLION</span>
      <div class="sea" aria-hidden="true">
        <div class="rays"></div>
        <div class="marks"></div>
        <div class="abyss"></div>
        <span class="fish f1">🐠</span><span class="fish f2">🐟</span><span class="fish f3">🪼</span><span class="fish f4">🐙</span>
        <div class="bubbles"></div>
        <div class="diver"><span class="penguin">🐧</span></div>
        <div class="flash"></div>
        <span class="gain"></span>
        <span class="depth">0 m</span>
      </div>
      <div class="screen"></div>
    </section>`;
    const sea = root.querySelector('.sea');
    const screen = root.querySelector('.screen');

    const bubbles = sea.querySelector('.bubbles');
    for (let i = 0; i < 22; i++) {
      const bubble = document.createElement('i');
      const size = 4 + Math.random() * 9;
      bubble.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-duration:${3 + Math.random() * 4}s;animation-delay:${-Math.random() * 7}s`;
      bubbles.append(bubble);
    }

    function burst() {
      for (let i = 0; i < 18; i++) {
        const drop = document.createElement('b');
        const size = 5 + Math.random() * 10;
        drop.style.cssText = `width:${size}px;height:${size}px;left:calc(50% + ${Math.random() * 60 - 30}px);animation-delay:${Math.random() * .9}s`;
        drop.addEventListener('animationend', () => drop.remove());
        sea.append(drop);
      }
    }

    // Lleva el contador, el fondo y la pingüinita hasta la profundidad actual.
    function dive() {
      const ratio = depth / MAX_METERS;
      sea.style.setProperty('--ratio', ratio);
      sea.style.setProperty('--scroll', `${-depth / 10}px`);
      const counter = sea.querySelector('.depth');
      const from = shown;
      const began = performance.now();
      const length = calm || depth <= from ? 0 : 1600;
      cancelAnimationFrame(frame);
      const step = now => {
        const t = length ? Math.min(1, Math.max(0, (now - began) / length)) : 1;
        shown = Math.round(from + (depth - from) * (1 - (1 - t) ** 3));
        counter.textContent = meters(shown);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      step(began);
    }

    function button(label, action) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'action';
      el.textContent = label;
      el.addEventListener('click', action);
      screen.append(el);
      return el;
    }

    function start() {
      index = 0;
      depth = 0;
      sea.classList.remove('bottom');
      dive();
      question();
    }

    function intro() {
      const best = readBest();
      screen.innerHTML = `<h2>¿Cuánto puedes bucear en nosotros?</h2>
        <p>${QUESTIONS.length} preguntas, ${SECONDS} segundos cada una. Vale más de una respuesta, pero cuanto más especial sea, más se hunde la pingüinita.</p>
        ${best ? `<p><small>Tu récord: ${meters(best)} de ${meters(MAX_METERS)}</small></p>` : ''}`;
      button('Al agua', start);
    }

    function question() {
      const q = QUESTIONS[index];
      screen.innerHTML = `<p><small>PREGUNTA ${index + 1} DE ${QUESTIONS.length} · <span class="clock">${SECONDS}</span> s</small></p>
        <h2></h2>
        <form><input type="text" aria-label="Tu respuesta" placeholder="Escribe una respuesta" autocomplete="off" autocapitalize="off" enterkeyhint="send" maxlength="80"><button class="action" type="submit">Responder</button></form>
        <p class="hint" role="status"></p>
        <div class="time"><div></div></div>`;
      screen.querySelector('.time div').style.animationDuration = `${SECONDS}s`;
      screen.querySelector('h2').textContent = q.title;
      const input = screen.querySelector('input');
      const hint = screen.querySelector('.hint');
      const deadline = Date.now() + SECONDS * 1000;
      screen.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        if (!words(input.value).length) return;
        const found = findAnswer(input.value, q.answers);
        if (found) return light(found);
        hint.textContent = 'Esa no la tengo apuntada, prueba otra.';
        input.classList.remove('miss');
        void input.offsetWidth;
        input.classList.add('miss');
        input.select();
      });
      input.focus();
      clearInterval(timer);
      timer = setInterval(() => {
        const left = Math.ceil((deadline - Date.now()) / 1000);
        if (left <= 0) light({ points: 0, label: '¡Se acabó el tiempo!' });
        else {
          screen.querySelector('.clock').textContent = left;
          screen.querySelector('.clock').classList.toggle('hurry', left <= 5);
        }
      }, 250);
    }

    // La respuesta se completa, se ilumina con el color de su nivel y empieza la inmersión.
    function light({ points, label }) {
      clearInterval(timer);
      const input = screen.querySelector('input');
      root.querySelector('.lovellion').style.setProperty('--tier', COLORS[points]);
      input.value = label;
      input.readOnly = true;
      input.blur();
      input.classList.remove('miss');
      input.classList.add('lit');
      screen.querySelector('form button').disabled = true;
      screen.querySelector('.time').remove();
      screen.querySelector('.hint').textContent = TIERS[points];
      sea.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      later(() => {
        depth += points * 10;
        sea.querySelector('.gain').textContent = `+${meters(points * 10)}`;
        sea.classList.add('flashing');
        if (points) { sea.classList.add('diving'); burst(); }
        dive();
        later(() => {
          sea.classList.remove('diving', 'flashing');
          reveal({ points, label });
        }, points ? 1800 : 700);
      }, 650);
    }

    function reveal({ points, label }) {
      screen.innerHTML = `<div class="catch tier-${points}" role="status"><small>${TIERS[points]}</small><h2></h2><p>+${meters(points * 10)}</p></div>`;
      screen.querySelector('h2').textContent = label;
      const last = index === QUESTIONS.length - 1;
      button(last ? 'Ver hasta dónde he llegado' : 'Siguiente', () => {
        if (last) return result();
        index += 1;
        question();
      }).focus();
    }

    function result() {
      const previous = readBest();
      const best = Math.max(previous, depth);
      try { localStorage.setItem(KEY, String(best)); } catch { /* Sin storage se juega igual. */ }
      const message = depth === MAX_METERS ? 'Hasta el fondo. Eres one in a lovellion 💗'
        : previous && depth > previous ? '¡Nuevo récord! A ver si bajas todavía más.'
        : '¿Te atreves a bajar más?';
      if (depth === MAX_METERS) { sea.classList.add('bottom'); burst(); }
      screen.innerHTML = `<p><small>TU PUNTUACIÓN</small></p>
        <h2>${meters(depth)}</h2>
        <p>${depth / 10} de ${MAX_METERS / 10} puntos · Récord: ${meters(best)}</p>
        <p>${message}</p>`;
      button('Volver a bucear', start);
    }

    intro();
  }
};
