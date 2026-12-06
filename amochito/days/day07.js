import { PRIZES, getPrize, prizeArt, RARITY } from './day07-prizes.js';
import { createClawAudio } from '../js/claw-audio.js';

const DEV = new URLSearchParams(location.search).has('dev');
const STATE_KEY = DEV ? 'amochito-2026-claw-dev' : 'amochito-2026-claw';
const MAX_ATTEMPTS = 3;
const RAIL_TOP = 30;
const HEAD_REACH = 44;
const CHUTE_X = 0.11;

// Reparto irregular con una columna libre por premio para poder elegir cualquiera.
const PRIZE_HEIGHTS = [0.76, 0.57, 0.87, 0.68, 0.82, 0.55, 0.72, 0.88];
const PRIZE_SCALES = [1.04, 0.94, 1, 1.06, 1.02, 0.95, 1.05, 0.96];
const SLOTS = PRIZES.map((prize, index) => ({
  x: (index + 0.5) / PRIZES.length,
  y: PRIZE_HEIGHTS[index % PRIZE_HEIGHTS.length],
  s: PRIZE_SCALES[index % PRIZE_SCALES.length]
}));

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

let activeCleanup = null;
let voucherUid = 0;

const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6S4.9 16.1 2.6 12.2C.8 9.1 2.3 5.4 5.6 4.4c2-.6 4.1.2 5.4 1.9 1.3-1.7 3.4-2.5 5.4-1.9 3.3 1 4.8 4.7 3 7.8-2.3 3.9-9.4 8.4-9.4 8.4Z" fill="currentColor"/></svg>`;

const CLAW_SVG = `<svg viewBox="0 0 64 60">
  <rect x="24" y="0" width="16" height="13" rx="5" fill="#b9b2c4"/>
  <rect x="27" y="3" width="10" height="4" rx="2" fill="#e9e4ef"/>
  <circle cx="32" cy="17" r="7" fill="#9b93a9"/>
  <circle cx="32" cy="17" r="3" fill="#d3ccdd"/>
  <g class="prong prong-l"><path d="M27 21c-6 6-10 14-8 25" fill="none" stroke="#8d8499" stroke-width="5" stroke-linecap="round"/><path d="M27 21c-6 6-10 14-8 25" fill="none" stroke="#c9c2d4" stroke-width="1.4" stroke-linecap="round"/></g>
  <g class="prong prong-r"><path d="M37 21c6 6 10 14 8 25" fill="none" stroke="#8d8499" stroke-width="5" stroke-linecap="round"/><path d="M37 21c6 6 10 14 8 25" fill="none" stroke="#c9c2d4" stroke-width="1.4" stroke-linecap="round"/></g>
  <g class="prong prong-m"><path d="M32 23v25" fill="none" stroke="#8d8499" stroke-width="4" stroke-linecap="round"/><path d="M32 23v25" fill="none" stroke="#c9c2d4" stroke-width="1.2" stroke-linecap="round"/></g>
</svg>`;

const SOUND_ON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor"/><path d="M16 8.5c1.3 1.8 1.3 5.2 0 7M18.6 6c2.6 3 2.6 9 0 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const SOUND_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor"/><path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;

function blankState() {
  return {
    v: 2,
    attemptsUsed: 0,
    won: [],
    remaining: PRIZES.map(prize => prize.id),
    completed: false,
    started: false
  };
}

function normalizeState(raw) {
  const state = blankState();
  if (!raw || typeof raw !== 'object') return state;
  const valid = new Set(PRIZES.map(prize => prize.id));
  const won = [];
  if (Array.isArray(raw.won)) {
    for (const id of raw.won) {
      if (valid.has(id) && !won.includes(id)) won.push(id);
    }
  }
  state.won = won.slice(0, MAX_ATTEMPTS + 1);
  const storedAttempts = Number.isInteger(raw.attemptsUsed) ? raw.attemptsUsed : 0;
  const bonusRefund = raw.v === 1 && state.won.includes('rana') ? 1 : 0;
  state.attemptsUsed = Math.min(MAX_ATTEMPTS, Math.max(
    state.won.filter(id => !getPrize(id).bonusAttempt).length,
    storedAttempts - bonusRefund
  ));
  state.remaining = PRIZES.map(prize => prize.id).filter(id => !state.won.includes(id));
  state.completed = state.attemptsUsed >= MAX_ATTEMPTS;
  state.started = Boolean(raw.started) || state.attemptsUsed > 0;
  return state;
}

function loadState() {
  try {
    return normalizeState(JSON.parse(localStorage.getItem(STATE_KEY) || 'null'));
  } catch {
    return blankState();
  }
}

function persist(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Si el navegador bloquea storage, la partida sigue en memoria.
  }
}

export function readClawVouchers() {
  return loadState().won.map(getPrize).filter(Boolean);
}

export function renderClawVouchers(root) {
  for (const prize of readClawVouchers()) {
    const rarity = RARITY[prize.rarity];
    const ticket = document.createElement('div');
    ticket.className = `ticket claw-voucher rarity-${prize.rarity}`;
    ticket.innerHTML = `
      <span class="claw-voucher-art">${prizeArt(prize, `v${voucherUid++}`)}</span>
      <span class="claw-voucher-copy">
        <small>VALE ARCADE · ${rarity.label.toUpperCase()}</small>
        <strong>${prize.name}</strong>
        <span>${prize.description}</span>
      </span>`;
    root.append(ticket);
  }
}

export default {
  title: 'Amochito Claw Machine',
  render(root) {
    activeCleanup?.();
    activeCleanup = null;

    const dialog = root.closest('dialog');
    dialog?.classList.add('claw-dialog');
    const state = loadState();
    const audio = createClawAudio();

    let phase = 'idle';
    let phaseT = 0;
    let cable = 0;
    let clawX = 0;
    let targetX = 0;
    let sway = 0;
    let dir = 0;
    let keyDir = 0;
    let buttonDir = 0;
    let held = null;
    let targetPrize = null;
    let targetCable = 0;
    let awarded = false;
    let layoutDone = false;
    let W = 0;
    let H = 0;
    let raf = 0;
    let last = 0;
    let alive = true;
    let uid = 0;
    let prizeNodes = [];
    let summaryShown = false;
    let particles = [];
    let confettiW = 0;
    let confettiH = 0;
    let confettiCtx = null;
    let resizeObserver = null;
    let dragging = null;

    root.innerHTML = `
      <div class="claw-game">
        ${DEV ? '<div class="claw-dev-bar"><span>MODO PRUEBA</span><button class="claw-dev-reset" type="button">Reiniciar partida de prueba</button></div>' : ''}
        <div class="claw-stage">
          <div class="claw-cabinet">
            <div class="claw-marquee">
              <div class="claw-lights" aria-hidden="true">${'<i></i>'.repeat(12)}</div>
              <h3>Amochito <em>Claw</em></h3>
              <small>máquina de premios</small>
            </div>
            <div class="claw-window">
              <div class="claw-field">
                <div class="claw-rail" aria-hidden="true"><span></span></div>
                <div class="claw-assembly" aria-hidden="true">
                  <div class="claw-cable"></div>
                  <div class="claw-head">${CLAW_SVG}</div>
                </div>
                <div class="claw-prizes"></div>
                <div class="claw-chute" aria-hidden="true"><span>SALIDA</span></div>
                <div class="claw-glass" aria-hidden="true"></div>
              </div>
            </div>
            <div class="claw-panel">
              <div class="claw-attempts">
                <span class="claw-attempts-label">Intentos</span>
                <div class="claw-hearts" role="img"></div>
              </div>
              <div class="claw-controls">
                <div class="joystick" role="slider" tabindex="0" aria-label="Mover el gancho a izquierda o derecha" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">
                  <span class="joystick-base"></span>
                  <span class="joystick-stick"><span></span></span>
                </div>
                <button class="claw-grab" type="button"><span>GRAB</span></button>
                <div class="claw-nudge">
                  <button type="button" data-dir="-1" aria-label="Mover a la izquierda">←</button>
                  <button type="button" data-dir="1" aria-label="Mover a la derecha">→</button>
                </div>
              </div>
              <p class="claw-status" role="status" aria-live="polite"></p>
            </div>
            <div class="claw-tray" aria-label="Premios conseguidos"></div>
            <button class="claw-sound" type="button"></button>
          </div>
          <canvas class="claw-confetti" aria-hidden="true"></canvas>
          <div class="claw-overlay claw-intro" ${state.started || state.completed ? 'hidden' : ''}>
            <div class="claw-card claw-welcome-card">
              <span class="claw-eyebrow">AMOCHITO ARCADE</span>
              <h3>Bienvenida a Amochito Arcade</h3>
              <p>Tienes tres intentos, decide bien. Eso si, seguro que algo bueno te llevas, pero solo por que te quiero muchisisisismo mas</p>
              <div class="claw-howto"><span>Mueve el gancho</span><span>Pulsa GRAB</span><span>Recoge tu vale</span></div>
              <button class="claw-cta claw-start" type="button">Empezar a jugar</button>
            </div>
            <div class="claw-card claw-warning-card" role="alertdialog" aria-modal="true" aria-labelledby="claw-warning-text" hidden>
              <span class="claw-eyebrow">UN AVISITO…</span>
              <p id="claw-warning-text">cuidado, no todo es lo que parece (algunos llevan trampitas jsjsjs)</p>
              <button class="claw-cta claw-warning-confirm" type="button">Ahora sí, a jugar</button>
            </div>
          </div>
          <div class="claw-overlay claw-reward" hidden>
            <div class="claw-card claw-reward-card">
              <span class="claw-rarity-badge"></span>
              <div class="claw-reward-art"></div>
              <h3 class="claw-reward-name"></h3>
              <p class="claw-reward-desc"></p>
              <p class="claw-reward-note"></p>
              <button class="claw-cta claw-continue" type="button">Qué ilusión</button>
            </div>
          </div>
          <div class="claw-overlay claw-summary" hidden>
            <div class="claw-card">
              <span class="claw-eyebrow">AMOCHITO ARCADE</span>
              <h3>¡Enhorabuena, amochito!</h3>
              <p>Espero que disfrutes de tus premios. Te quiero muchisisisisismo.</p>
              <div class="claw-summary-list"></div>
              <div class="claw-summary-actions">
                <button class="claw-cta claw-vouchers" type="button">Ver mis vales</button>
                <button class="claw-secondary claw-see-machine" type="button">Ver la máquina</button>
              </div>
            </div>
          </div>
        </div>
      </div>`;

    const field = root.querySelector('.claw-field');
    const stage = root.querySelector('.claw-stage');
    const assembly = root.querySelector('.claw-assembly');
    const cableEl = root.querySelector('.claw-cable');
    const headEl = root.querySelector('.claw-head');
    const prizesEl = root.querySelector('.claw-prizes');
    const clawHead = headEl;
    const heartsEl = root.querySelector('.claw-hearts');
    const trayEl = root.querySelector('.claw-tray');
    const grabBtn = root.querySelector('.claw-grab');
    const nudgeBtns = [...root.querySelectorAll('.claw-nudge button')];
    const joystick = root.querySelector('.joystick');
    const stickEl = root.querySelector('.joystick-stick');
    const statusEl = root.querySelector('.claw-status');
    const soundBtn = root.querySelector('.claw-sound');
    const introOverlay = root.querySelector('.claw-intro');
    const rewardOverlay = root.querySelector('.claw-reward');
    const rewardArt = root.querySelector('.claw-reward-art');
    const rewardName = root.querySelector('.claw-reward-name');
    const rewardDesc = root.querySelector('.claw-reward-desc');
    const rewardNote = root.querySelector('.claw-reward-note');
    const rewardBadge = root.querySelector('.claw-rarity-badge');
    const summaryOverlay = root.querySelector('.claw-summary');
    const summaryList = root.querySelector('.claw-summary-list');
    const confettiCanvas = root.querySelector('.claw-confetti');

    function setStatus(text) {
      statusEl.textContent = text;
    }

    function renderHearts(animate = false) {
      const left = MAX_ATTEMPTS - state.attemptsUsed;
      heartsEl.innerHTML = Array.from({ length: MAX_ATTEMPTS }, (_, index) => {
        const lost = animate && index === left;
        return `<span class="claw-heart${index < left ? ' is-full' : ' is-empty'}${lost ? ' is-lost' : ''}">${HEART}</span>`;
      }).join('');
      heartsEl.setAttribute('aria-label', `${left} ${left === 1 ? 'intento restante' : 'intentos restantes'}`);
    }

    function renderTray() {
      if (!state.won.length) {
        trayEl.innerHTML = '<span class="claw-tray-empty">Los premios que ganes saldrán por aquí</span>';
        return;
      }
      trayEl.innerHTML = state.won.map(id => {
        const prize = getPrize(id);
        if (!prize) return '';
        return `<span class="claw-tray-item" title="${prize.name}">${prizeArt(prize, `t${uid++}`)}<span>${prize.name}</span></span>`;
      }).join('');
    }

    function buildPrizes() {
      prizesEl.replaceChildren();
      prizeNodes = [];
      state.remaining.forEach(id => {
        const prize = getPrize(id);
        if (!prize) return;
        const index = PRIZES.indexOf(prize);
        const slot = SLOTS[index] || SLOTS[0];
        const el = document.createElement('div');
        el.className = `claw-prize rarity-${prize.rarity}`;
        el.dataset.id = id;
        el.innerHTML = prizeArt(prize, `p${uid++}`);
        el.style.zIndex = String(3 + Math.round(slot.y * 4));
        prizesEl.append(el);
        prizeNodes.push({
          id,
          prize,
          el,
          slot,
          size: 0,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          rot: ((index * 37) % 9) - 4,
          spin: 0,
          floor: 0,
          hidden: false,
          released: false
        });
      });
    }

    function updateGrabState() {
      const canPlay = phase === 'idle' && state.attemptsUsed < MAX_ATTEMPTS && state.remaining.length > 0;
      grabBtn.disabled = !canPlay;
      grabBtn.classList.toggle('is-disabled', !canPlay);
    }

    function resizeConfetti() {
      if (!confettiCanvas) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      confettiW = rect.width;
      confettiH = rect.height;
      confettiCanvas.width = Math.round(rect.width * dpr);
      confettiCanvas.height = Math.round(rect.height * dpr);
      confettiCtx = confettiCanvas.getContext('2d');
      if (confettiCtx) confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function measure(force = false) {
      const w = field.clientWidth;
      const h = field.clientHeight;
      if (!w || !h) return false;
      if (!force && layoutDone && w === W && h === H) return true;

      const first = !layoutDone;
      const rx = W ? w / W : 1;
      const ry = H ? h / H : 1;
      W = w;
      H = h;

      const base = w / PRIZES.length * 0.91;
      for (const node of prizeNodes) {
        node.size = base * node.slot.s;
        node.el.style.width = `${node.size}px`;
        node.el.style.height = `${node.size}px`;
        if (first || force) {
          node.x = node.slot.x * W;
          node.y = node.slot.y * H;
          node.floor = node.slot.y * H;
          node.vx = 0;
          node.vy = 0;
        } else {
          node.x *= rx;
          node.y *= ry;
          node.floor = node.slot.y * H;
        }
      }

      if (first || force) {
        clawX = W * 0.5;
        targetX = clawX;
      } else {
        clawX *= rx;
        targetX *= rx;
      }

      layoutDone = true;
      resizeConfetti();
      updateGrabState();

      if (state.completed && !summaryShown && dialog?.open && introOverlay.hidden && phase !== 'reward') {
        summaryShown = true;
        phase = 'done';
        showSummary();
      }
      return true;
    }

    function draw() {
      if (!layoutDone) return;
      assembly.style.transform = `translateX(${clawX}px) rotate(${sway.toFixed(2)}deg)`;
      cableEl.style.height = `${cable}px`;
      headEl.style.top = `${cable}px`;

      for (const node of prizeNodes) {
        if (node.hidden) continue;
        node.el.style.transform = `translate3d(${node.x}px, ${node.y}px, 0) translate(-50%, -50%) rotate(${node.rot.toFixed(2)}deg)`;
      }

      const offset = clamp((clawX / W - 0.5) * 40, -20, 20);
      stickEl.style.transform = `translate(${offset}px, 0)`;
      grabBtn.classList.toggle('is-busy', phase !== 'idle' && phase !== 'reward' && phase !== 'done');
    }

    function nearestPrize() {
      let best = null;
      let bestDistance = Infinity;
      for (const node of prizeNodes) {
        if (node.hidden || node.released || node === held) continue;
        const distance = Math.abs(node.x - clawX);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = node;
        }
      }
      return best;
    }

    function award(prizeNode) {
      if (!prizeNode) return false;
      if (state.attemptsUsed >= MAX_ATTEMPTS) return false;
      if (state.won.includes(prizeNode.id)) return false;
      const index = state.remaining.indexOf(prizeNode.id);
      if (index < 0) return false;

      state.won.push(prizeNode.id);
      state.remaining.splice(index, 1);
      if (!prizeNode.prize.bonusAttempt) state.attemptsUsed += 1;
      state.completed = state.attemptsUsed >= MAX_ATTEMPTS;
      persist(state);

      prizeNode.held = true;
      prizeNode.angle = 0;
      prizeNode.angleVel = 0;
      prizeNode.el.classList.add('is-held');
      prizeNode.el.style.zIndex = '12';
      held = prizeNode;

      renderHearts(!prizeNode.prize.bonusAttempt);
      updateGrabState();
      return true;
    }

    function startDrop() {
      if (phase !== 'idle') return;
      if (state.attemptsUsed >= MAX_ATTEMPTS || !state.remaining.length) return;
      audio.unlock();
      targetPrize = nearestPrize();
      if (!targetPrize) return;
      targetCable = clamp(targetPrize.y - RAIL_TOP - HEAD_REACH, 12, H * 0.84);
      cable = 0;
      awarded = false;
      phase = 'descend';
      phaseT = 0;
      headEl.classList.remove('is-closed');
      audio.drop();
      setStatus('Bajando el gancho…');
      updateGrabState();
    }

    function updatePhysics(dt, now) {
      const gravity = 1150;

      for (const node of prizeNodes) {
        if (node.hidden || node === held) continue;

        if (node.released) {
          node.vy += gravity * dt;
          node.y += node.vy * dt;
          node.x += (CHUTE_X * W - node.x) * Math.min(1, dt * 7);
          node.rot += 140 * dt;
          continue;
        }

        node.vy += gravity * dt;
        node.y += node.vy * dt;
        if (node.y > node.floor) {
          node.y = node.floor;
          node.vy *= -0.2;
          if (Math.abs(node.vy) < 14) node.vy = 0;
        }

        node.x += node.vx * dt;
        node.vx *= Math.max(0, 1 - 7 * dt);
        node.spin *= Math.max(0, 1 - 5 * dt);
        node.rot += node.spin * dt;

        const bound = node.size * 0.38;
        if (node.x < bound) {
          node.x = bound;
          node.vx = Math.abs(node.vx) * 0.4;
        } else if (node.x > W - bound) {
          node.x = W - bound;
          node.vx = -Math.abs(node.vx) * 0.4;
        }

        if (phase === 'descend' && Math.abs(node.x - clawX) < node.size * 1.15) {
          node.vx += (node.x < clawX ? -1 : 1) * 55 * dt;
          node.spin += (Math.sin(now * 9 + node.x) * 22) * dt;
        }
      }

      for (let i = 0; i < prizeNodes.length; i++) {
        const a = prizeNodes[i];
        if (a.hidden || a.released || a === held) continue;
        for (let j = i + 1; j < prizeNodes.length; j++) {
          const b = prizeNodes[j];
          if (b.hidden || b.released || b === held) continue;
          if (Math.abs(a.floor - b.floor) > 2) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distance = Math.hypot(dx, dy) || 1;
          const minimum = (a.size + b.size) * 0.32;
          if (distance < minimum) {
            const push = (minimum - distance) * 0.35;
            a.x -= (dx / distance) * push;
            b.x += (dx / distance) * push;
          }
        }
      }

      if (held) {
        const tipY = RAIL_TOP + cable + HEAD_REACH;
        held.angleVel += (-held.angle * 45 - held.angleVel * 7) * dt;
        held.angleVel = clamp(held.angleVel, -7, 7);
        held.angle = clamp(held.angle + held.angleVel * dt, -0.55, 0.55);
        held.x = clawX + Math.sin(held.angle) * held.size * 0.34;
        held.y = tipY + held.size * 0.2 + Math.cos(held.angle) * 2;
        held.rot = held.angle * 38;
      }
    }

    function finishPrize() {
      const node = targetPrize;
      if (!node) {
        phase = 'idle';
        setStatus('Mueve el gancho y pulsa GRAB.');
        updateGrabState();
        return;
      }
      const prize = node.prize;
      phase = 'reward';
      phaseT = 0;
      renderTray();
      showReward(prize);
      audio.win(prize.rarity);
      burst(prize.rarity);
      stage.classList.add('is-celebrating');
      window.setTimeout(() => stage.classList.remove('is-celebrating'), prize.rarity === 'legendary' ? 3200 : 1800);
      setStatus('Mira lo que ha caído…');
      updateGrabState();
    }

    function update(dt, now) {
      if (!layoutDone && !measure()) return;

      if (dir) {
        targetX = clamp(targetX + dir * W * 0.62 * dt, W * 0.08, W * 0.92);
      }

      const previousX = clawX;
      clawX += (targetX - clawX) * (1 - Math.exp(-dt * 11));
      if (held) {
        held.angleVel = clamp(held.angleVel - (clawX - previousX) * 0.5, -5, 5);
      }

      const descending = phase === 'descend';
      sway = clamp((targetX - clawX) * 0.03, -6, 6) + Math.sin(now * (descending ? 2.6 : 1.6)) * (descending ? 1.35 : 0.55);

      switch (phase) {
        case 'descend':
          cable += 250 * dt;
          if (cable >= targetCable) {
            cable = targetCable;
            phase = 'closing';
            phaseT = 0;
            headEl.classList.add('is-closed');
            audio.clamp();
          }
          break;
        case 'closing':
          phaseT += dt;
          if (phaseT >= 0.28 && !awarded) {
            awarded = true;
            if (!award(targetPrize)) targetPrize = null;
          }
          if (phaseT >= 0.5) {
            phase = 'lifting';
            audio.lift();
            setStatus('Subiendo el premio…');
          }
          break;
        case 'lifting':
          cable -= 320 * dt;
          if (cable <= 0) {
            cable = 0;
            phase = 'travel';
            setStatus('Llevándolo a la salida…');
          }
          break;
        case 'travel':
          targetX = CHUTE_X * W;
          if (Math.abs(clawX - targetX) < 2.5) {
            phase = 'releasing';
            phaseT = 0;
            headEl.classList.remove('is-closed');
            audio.release();
            setStatus('¡Sale el premio!');
          }
          break;
        case 'releasing':
          phaseT += dt;
          if (phaseT >= 0.16 && held) {
            const prize = held;
            held = null;
            prize.held = false;
            prize.released = true;
            prize.vy = 60;
            prize.floor = H * 1.2;
            prize.el.classList.remove('is-held');
          }
          if (phaseT >= 0.2 && !held) {
            phase = 'fallingPrize';
            phaseT = 0;
          }
          break;
        case 'fallingPrize':
          phaseT += dt;
          if (!targetPrize || targetPrize.hidden || targetPrize.y > H * 0.985 || phaseT > 1.3) {
            if (targetPrize && !targetPrize.hidden) {
              targetPrize.hidden = true;
              targetPrize.el.style.display = 'none';
            }
            finishPrize();
          }
          break;
        default:
          break;
      }

      updatePhysics(dt, now);
      updateGrabState();
    }

    function loop(timestamp) {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (!dialog || !dialog.open) {
        last = timestamp;
        return;
      }
      const dt = last ? Math.min(0.033, (timestamp - last) / 1000) : 0.016;
      last = timestamp;
      update(dt, timestamp / 1000);
      draw();
      drawConfetti(dt);
    }

    function showReward(prize) {
      const rarity = RARITY[prize.rarity];
      rewardOverlay.className = `claw-overlay claw-reward rarity-${prize.rarity}`;
      rewardBadge.textContent = rarity.label;
      rewardArt.innerHTML = prizeArt(prize, `rw${uid++}`);
      rewardName.textContent = prize.name;
      rewardDesc.textContent = prize.description;
      rewardNote.textContent = prize.bonusAttempt
        ? '¡Te llevas un intento extra! Este premio no gasta corazón.'
        : state.completed
        ? 'Último premio · ya está guardado en «Mis vales»'
        : `Vale ${state.attemptsUsed} de ${MAX_ATTEMPTS} · guardado en «Mis vales»`;
      rewardOverlay.hidden = false;
    }

    function showSummary() {
      summaryList.innerHTML = state.won.map(id => {
        const prize = getPrize(id);
        if (!prize) return '';
        return `<div class="claw-summary-item rarity-${prize.rarity}">
          <span class="claw-summary-art">${prizeArt(prize, `s${uid++}`)}</span>
          <span class="claw-summary-name">${prize.name}</span>
          <small>${prize.description}</small>
        </div>`;
      }).join('');
      summaryShown = true;
      summaryOverlay.hidden = false;
    }

    function continueReward() {
      if (phase !== 'reward') return;
      audio.click();
      rewardOverlay.hidden = true;
      if (state.completed) {
        phase = 'done';
        setStatus('Ya tienes todos tus premios. Están en «Mis vales».');
        showSummary();
      } else {
        targetPrize = null;
        phase = 'idle';
        setStatus('Mueve el gancho y pulsa GRAB.');
      }
      updateGrabState();
    }

    function burst(rarity = 'common') {
      if (!confettiW) resizeConfetti();
      if (!confettiW) return;
      const count = rarity === 'legendary' ? 130 : rarity === 'rare' ? 65 : 34;
      const palette = rarity === 'legendary'
        ? ['#f6c453', '#ffd98a', '#fff3c6', '#e86f8f', '#f7a9bf', '#c9a7e0']
        : rarity === 'rare'
          ? ['#d9b8f0', '#f7a9bf', '#fff3c6', '#b9d8f0']
          : ['#f7a9bf', '#fff3c6', '#e8c4b8'];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: confettiW / 2 + (Math.random() - 0.5) * confettiW * 0.45,
          y: confettiH * 0.3 + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * (rarity === 'legendary' ? 430 : 290),
          vy: -Math.random() * (rarity === 'legendary' ? 360 : 250) - 40,
          gravity: 720 + Math.random() * 260,
          size: 4 + Math.random() * 6,
          color: palette[i % palette.length],
          rot: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 12,
          life: 1.4 + Math.random() * 1.2,
          age: 0,
          shape: Math.random() < 0.35 ? 'circle' : 'rect'
        });
      }
    }

    function drawConfetti(dt) {
      if (!confettiCtx || !confettiW) return;
      confettiCtx.clearRect(0, 0, confettiW, confettiH);
      if (!particles.length) return;
      particles = particles.filter(particle => particle.age < particle.life);
      for (const particle of particles) {
        particle.age += dt;
        particle.vy += particle.gravity * dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.rot += particle.spin * dt;
        const alpha = clamp(1 - particle.age / particle.life, 0, 1);
        confettiCtx.save();
        confettiCtx.globalAlpha = alpha;
        confettiCtx.translate(particle.x, particle.y);
        confettiCtx.rotate(particle.rot);
        confettiCtx.fillStyle = particle.color;
        if (particle.shape === 'circle') {
          confettiCtx.beginPath();
          confettiCtx.arc(0, 0, particle.size * 0.55, 0, Math.PI * 2);
          confettiCtx.fill();
        } else {
          confettiCtx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
        }
        confettiCtx.restore();
      }
    }

    function syncSound() {
      const muted = audio.muted;
      soundBtn.innerHTML = muted ? SOUND_OFF : SOUND_ON;
      soundBtn.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar sonido');
      soundBtn.setAttribute('aria-pressed', String(!muted));
    }

    function onKeyDown(event) {
      if (!dialog?.open) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        keyDir = event.key === 'ArrowLeft' ? -1 : 1;
        dir = keyDir;
        audio.unlock();
        return;
      }
      if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
        if (event.target.closest?.('button, a, input')) return;
        event.preventDefault();
        audio.unlock();
        startDrop();
      }
    }

    function onKeyUp(event) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        keyDir = 0;
        if (!buttonDir) dir = 0;
      }
    }

    function endInteraction() {
      dragging = null;
      buttonDir = 0;
      dir = keyDir;
      joystick.classList.remove('is-active');
    }

    function cleanup() {
      if (!alive) return;
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', endInteraction);
      window.removeEventListener('pointercancel', endInteraction);
      resizeObserver?.disconnect();
      dialog?.removeEventListener('close', onDialogClose);
      dialog?.classList.remove('claw-dialog');
      particles = [];
      if (activeCleanup === cleanup) activeCleanup = null;
    }

    function onDialogClose() {
      cleanup();
    }

    root.querySelector('.claw-start').addEventListener('click', () => {
      audio.unlock();
      audio.click();
      root.querySelector('.claw-welcome-card').hidden = true;
      root.querySelector('.claw-warning-card').hidden = false;
      root.querySelector('.claw-warning-confirm').focus();
    });

    root.querySelector('.claw-warning-confirm').addEventListener('click', () => {
      audio.unlock();
      audio.start();
      state.started = true;
      persist(state);
      introOverlay.hidden = true;
      setStatus('Mueve el gancho y pulsa GRAB.');
    });

    root.querySelector('.claw-continue').addEventListener('click', continueReward);

    root.querySelector('.claw-vouchers').addEventListener('click', () => {
      audio.click();
      dialog?.close();
      window.setTimeout(() => document.querySelector('#vouchers')?.click(), 90);
    });

    root.querySelector('.claw-see-machine').addEventListener('click', () => {
      audio.click();
      summaryOverlay.hidden = true;
      phase = 'done';
      setStatus('Ya tienes todos tus premios. Están en «Mis vales».');
      updateGrabState();
    });

    grabBtn.addEventListener('click', () => {
      audio.unlock();
      startDrop();
    });

    for (const button of nudgeBtns) {
      const value = Number(button.dataset.dir);
      button.addEventListener('pointerdown', event => {
        event.preventDefault();
        audio.unlock();
        button.setPointerCapture?.(event.pointerId);
        buttonDir = value;
        dir = keyDir || buttonDir;
        audio.move();
      });
      const release = () => {
        if (buttonDir === value) buttonDir = 0;
        dir = keyDir;
      };
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('lostpointercapture', release);
      button.addEventListener('click', event => {
        if (event.detail !== 0) return;
        targetX = clamp(targetX + value * W * 0.08, W * 0.08, W * 0.92);
        audio.click();
      });
    }

    joystick.addEventListener('pointerdown', event => {
      event.preventDefault();
      audio.unlock();
      joystick.setPointerCapture?.(event.pointerId);
      dragging = { id: event.pointerId, startX: event.clientX, startTarget: targetX };
      joystick.classList.add('is-active');
    });

    joystick.addEventListener('pointermove', event => {
      if (!dragging || event.pointerId !== dragging.id) return;
      const width = Math.max(1, joystick.clientWidth);
      targetX = clamp(
        dragging.startTarget + ((event.clientX - dragging.startX) / width) * W * 1.2,
        W * 0.08,
        W * 0.92
      );
    });

    soundBtn.addEventListener('click', () => {
      const muted = audio.toggle();
      syncSound();
      if (!muted) audio.click();
    });

    const devReset = root.querySelector('.claw-dev-reset');
    if (devReset) {
      devReset.addEventListener('click', () => {
        try {
          localStorage.removeItem(STATE_KEY);
        } catch {
          // Sin storage, el reinicio solo afecta a esta visita.
        }
        cleanup();
        window.location.reload();
      });
    }

    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(() => {
        if (measure()) draw();
      });
      resizeObserver.observe(field);
    }

    buildPrizes();
    renderHearts();
    renderTray();
    syncSound();
    updateGrabState();
    setStatus(state.completed ? 'Ya tienes todos tus premios. Están en «Mis vales».' : 'Mueve el gancho y pulsa GRAB.');

    dialog?.addEventListener('close', onDialogClose, { once: true });
    activeCleanup = cleanup;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', endInteraction);
    window.addEventListener('pointercancel', endInteraction);

    measure();
    raf = requestAnimationFrame(loop);
  }
};
