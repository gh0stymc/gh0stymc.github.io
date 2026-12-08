const DEV = new URLSearchParams(location.search).has('dev');
const KEY = `amochito-2026-puzzle${DEV ? '-dev' : ''}`;
const PHOTO = new URL('../assets/images/puzzle-dia09.jpg', import.meta.url).href;
const COUNT = 24;
const MESSAGE = 'Felicidades, has conseguido montar la fotito con uno de mis mejores recuerdos contigo jsjsjss. Te quiero mucho amochito';
let activeCleanup = null;

function newState() {
  const order = Array.from({ length: COUNT }, (_, index) => index);
  // Ninguna pieza empieza en su sitio. Los intercambios permiten resolver cualquier mezcla.
  do {
    for (let i = COUNT - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  } while (order.some((piece, index) => piece === index));
  return { v: 1, order, moves: 0, completed: false };
}

function solved(order) {
  return order.every((piece, index) => piece === index);
}

function load() {
  try {
    const state = JSON.parse(localStorage.getItem(KEY));
    if (state?.v === 1 && Array.isArray(state.order) && state.order.length === COUNT &&
        new Set(state.order).size === COUNT && state.order.every(piece => Number.isInteger(piece) && piece >= 0 && piece < COUNT)) {
      return {
        v: 1, order: state.order,
        moves: Number.isInteger(state.moves) && state.moves >= 0 ? state.moves : 0,
        completed: state.completed === true && solved(state.order)
      };
    }
  } catch { /* Una partida dañada no impide jugar. */ }
  return newState();
}

export function hasPuzzleVoucher() {
  return load().completed;
}

export function renderPuzzleVoucher(root) {
  if (!hasPuzzleVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket"><small>PIEZA A PIEZA · DÍA 9</small><strong>Vale por ir un día de compras</strong>Sin fecha de caducidad · 1 uso</div>');
}

export default {
  title: 'Un recuerdo, pieza a pieza',
  render(root) {
    activeCleanup?.();
    const controller = new AbortController();
    const dialog = root.closest('dialog');
    dialog?.classList.add('puzzle-dialog');
    let state = load();
    let selected = null;
    let pointer = null;
    let suppressClickUntil = 0;
    let imageReady = false;

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch { /* Se puede jugar en memoria si storage está bloqueado. */ }
    }

    function cleanup() {
      controller.abort();
      dialog?.classList.remove('puzzle-dialog');
      if (activeCleanup === cleanup) activeCleanup = null;
    }
    activeCleanup = cleanup;
    dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

    root.innerHTML = `<section class="memory-puzzle">
      <span class="eyebrow">DÍA 9 · PIEZA A PIEZA</span>
      <h2>Un recuerdo por reconstruir</h2>
      <div class="puzzle-play">
        <p class="puzzle-instructions">24 piezas. Sin pistas. Mucho de nosotros.<br>Arrastra una pieza sobre otra o toca dos para intercambiarlas.</p>
        <div class="puzzle-meta"><span>DIFICULTAD: ALTA</span><span class="puzzle-moves"></span></div>
        <div class="puzzle-board" role="group" aria-label="Puzle de 24 piezas"></div>
        <p class="puzzle-status" role="status" aria-live="polite">Cargando las piezas…</p>
        <button class="action puzzle-check" type="button" disabled>Creo que ya está</button>
      </div>
      <div class="puzzle-finished" hidden>
        <img class="puzzle-photo" alt="Los dos juntos en la playa al atardecer">
        <p class="puzzle-letter"></p>
        <div class="ticket"><small>TU PREMIO</small><strong>Vale por ir un día de compras</strong>Guardado en «Mis vales» · 1 uso</div>
        <button class="action puzzle-vouchers" type="button">Ver mis vales</button>
      </div>
      ${DEV ? '<button class="puzzle-reset" type="button">Reiniciar puzle de prueba</button>' : ''}
    </section>`;

    const board = root.querySelector('.puzzle-board');
    const status = root.querySelector('.puzzle-status');
    const check = root.querySelector('.puzzle-check');
    const moves = root.querySelector('.puzzle-moves');
    const photo = root.querySelector('.puzzle-photo');
    root.querySelector('.puzzle-letter').textContent = MESSAGE;
    root.querySelector('.puzzle-vouchers').addEventListener('click', () => {
      dialog?.close();
      document.querySelector('#vouchers')?.click();
    });

    function showFinished() {
      root.querySelector('.puzzle-play').hidden = true;
      root.querySelector('.puzzle-finished').hidden = false;
      photo.src = PHOTO;
      root.querySelector('h2').textContent = 'Todas las piezas encajan contigo';
    }

    function draw() {
      board.replaceChildren();
      state.order.forEach((piece, index) => {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = `puzzle-piece${selected === index ? ' is-selected' : ''}`;
        tile.dataset.position = index;
        tile.setAttribute('aria-label', `Pieza en fila ${Math.floor(index / 4) + 1}, columna ${index % 4 + 1}`);
        tile.setAttribute('aria-pressed', String(selected === index));
        tile.style.backgroundImage = `url("${PHOTO}")`;
        tile.style.backgroundPosition = `${(piece % 4) / 3 * 100}% ${Math.floor(piece / 4) / 5 * 100}%`;
        tile.disabled = !imageReady;
        board.append(tile);
      });
      moves.textContent = `${state.moves} ${state.moves === 1 ? 'movimiento' : 'movimientos'}`;
    }

    function swap(a, b) {
      [state.order[a], state.order[b]] = [state.order[b], state.order[a]];
      state.moves += 1;
      selected = null;
      save();
      draw();
      status.textContent = 'Piezas intercambiadas. Tu progreso está guardado.';
      board.children[b]?.focus({ preventScroll: true });
    }

    function tileAt(target) {
      const tile = target?.closest?.('.puzzle-piece');
      return tile && board.contains(tile) ? tile : null;
    }

    board.addEventListener('click', event => {
      if (!imageReady || state.completed || performance.now() < suppressClickUntil) return;
      const tile = tileAt(event.target);
      if (!tile) return;
      const index = Number(tile.dataset.position);
      if (selected !== null && selected !== index) swap(selected, index);
      else {
        selected = selected === index ? null : index;
        draw();
        board.children[index]?.focus({ preventScroll: true });
        status.textContent = selected === null ? 'Selección cancelada.' : 'Ahora toca la pieza con la que quieres intercambiarla.';
      }
    });

    board.addEventListener('pointerdown', event => {
      if (!imageReady || state.completed || !event.isPrimary || event.button !== 0) return;
      const tile = tileAt(event.target);
      if (!tile) return;
      pointer = { id: event.pointerId, index: Number(tile.dataset.position), x: event.clientX, y: event.clientY, dragging: false };
      tile.setPointerCapture(event.pointerId);
    });
    board.addEventListener('pointermove', event => {
      if (!pointer || pointer.id !== event.pointerId) return;
      if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 8) {
        pointer.dragging = true;
        board.children[pointer.index]?.classList.add('is-dragging');
      }
      board.querySelector('.is-target')?.classList.remove('is-target');
      if (pointer.dragging) tileAt(document.elementFromPoint(event.clientX, event.clientY))?.classList.add('is-target');
    });
    board.addEventListener('pointerup', event => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const from = pointer.index;
      const dragging = pointer.dragging;
      pointer = null;
      if (event.target.hasPointerCapture(event.pointerId)) event.target.releasePointerCapture(event.pointerId);
      board.querySelectorAll('.is-dragging, .is-target').forEach(tile => tile.classList.remove('is-dragging', 'is-target'));
      if (!dragging) return;
      suppressClickUntil = performance.now() + 350;
      const target = tileAt(document.elementFromPoint(event.clientX, event.clientY));
      if (target && Number(target.dataset.position) !== from) swap(from, Number(target.dataset.position));
    });
    board.addEventListener('pointercancel', () => {
      pointer = null;
      board.querySelectorAll('.is-dragging, .is-target').forEach(tile => tile.classList.remove('is-dragging', 'is-target'));
    });
    board.addEventListener('dragstart', event => event.preventDefault());

    check.addEventListener('click', () => {
      if (!imageReady) return;
      if (solved(state.order)) {
        state.completed = true;
        save();
        showFinished();
      } else status.textContent = 'Todavía quedan piezas por encajar… Tú puedes, amochito.';
    });

    root.querySelector('.puzzle-reset')?.addEventListener('click', () => {
      state = newState();
      selected = null;
      pointer = null;
      save();
      root.querySelector('.puzzle-play').hidden = false;
      root.querySelector('.puzzle-finished').hidden = true;
      photo.removeAttribute('src');
      root.querySelector('h2').textContent = 'Un recuerdo por reconstruir';
      draw();
      status.textContent = 'Puzle de prueba reiniciado.';
    });

    const image = new Image();
    image.addEventListener('load', () => {
      imageReady = true;
      check.disabled = false;
      draw();
      status.textContent = 'Sin prisa: puedes cerrar y seguir otro día.';
    }, { once: true, signal: controller.signal });
    image.addEventListener('error', () => {
      status.textContent = 'No se ha podido cargar la foto. Prueba a recargar la página.';
    }, { once: true, signal: controller.signal });
    image.src = PHOTO;
    save();
    draw();
    if (state.completed) showFinished();
  }
};
