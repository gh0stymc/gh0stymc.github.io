const PRIZE_KEY = 'amochito-2026-scratch-prize-won';
const PRIZE_MESSAGE = 'PREMIOO!!';
const MISS_MESSAGES = [
  'Aqui no amochito',
  'Uy uy uy, sigue probando',
  'Al palo',
  'Piensatelo mejor',
  'Casi casi mi niña'
];
let wonThisLoad = false;

export function hasScratchVoucher() {
  try {
    return wonThisLoad || localStorage.getItem(PRIZE_KEY) === 'yes';
  } catch {
    return wonThisLoad;
  }
}

export function renderScratchVoucher(root) {
  root.insertAdjacentHTML('beforeend', `
    <div class="ticket scratch-gift">
      <small>VALE Nº 003</small>
      <strong tabindex="-1">Un vale por hacernos un skincare juntitooos</strong>
      <small>(esto también cuenta para algunos granitos)</small>
    </div>`);
}

// A single-cycle shuffle moves every card, including the prize.
function mixCards(cards) {
  for (let index = cards.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * index);
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
}

function prepareCoating(canvas) {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;

  const { width, height } = canvas;
  const coating = context.createLinearGradient(0, 0, width, height);
  coating.addColorStop(0, '#9a5368');
  coating.addColorStop(1, '#79394f');
  context.fillStyle = coating;
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#fff8ee';
  context.font = '23px Georgia';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('✧ Rasca ✧', width / 2, height / 2);
  context.globalCompositeOperation = 'destination-out';
  context.lineWidth = 34;
  context.lineCap = 'round';
  return context;
}

function scratchIsComplete(context, width, height) {
  const pixels = context.getImageData(0, 0, width, height).data;
  let cleared = 0;
  let samples = 0;
  for (let row = 4; row < height; row += 8) {
    for (let col = 4; col < width; col += 8) {
      samples++;
      if (pixels[(row * width + col) * 4 + 3] < 128) cleared++;
    }
  }
  return cleared / samples >= 0.55;
}

export default {
  title: 'Rasca y descubre',
  render(root) {
    root.innerHTML = `
      <div class="center">
        <small>5 DE DICIEMBRE</small>
        <h2>Rasca y descubre 🎟️</h2>
        <p class="scratch-instructions">Solo una de las seis casillas tiene el premio. Rasca una con el dedo o el ratón, o selecciónala con el teclado.</p>
        <div class="scratch-board" role="group" aria-label="Casillas para rascar"></div>
        <p class="scratch-status" role="status"></p>
        <div class="scratch-prize" hidden></div>
      </div>`;

    const board = root.querySelector('.scratch-board');
    const gift = root.querySelector('.scratch-prize');
    const status = root.querySelector('.scratch-status');
    const instructions = root.querySelector('.scratch-instructions');
    const cards = MISS_MESSAGES.map(message => ({ message, prize: false }));
    const prizePosition = Math.floor(Math.random() * (cards.length + 1));
    cards.splice(prizePosition, 0, { message: PRIZE_MESSAGE, prize: true });
    let selected = null;
    let roundFinished = false;

    function showPrize(moveFocus = false) {
      board.hidden = true;
      instructions.hidden = true;
      status.textContent = `${PRIZE_MESSAGE} Puedes ver tu vale en «Mis vales».`;
      renderScratchVoucher(gift);
      gift.hidden = false;
      if (moveFocus) gift.querySelector('strong').focus();
    }

    function selectSlot(button) {
      if (roundFinished || (selected && selected !== button)) return false;
      if (!selected) {
        selected = button;
        for (const slot of board.children) slot.disabled = slot !== button;
      }
      return true;
    }

    function finish(card, canvas, result, position) {
      roundFinished = true;
      if (card.prize) {
        wonThisLoad = true;
        try {
          localStorage.setItem(PRIZE_KEY, 'yes');
        } catch {
          // Keep the prize visible for the rest of this page visit.
        }
        showPrize(true);
        return;
      }

      result.textContent = card.message;
      canvas.hidden = true;
      status.textContent = `${card.message} · Mezclando las casillas…`;
      window.setTimeout(() => {
        if (!board.isConnected || !board.closest('dialog')?.open) return;
        mixCards(cards);
        drawBoard();
        status.textContent = '¡Ya están mezcladas! Elige una casilla.';
        board.children[position].focus();
      }, 1100);
    }

    function makeSlot(card, position) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'scratch-slot';
      button.setAttribute('aria-label', `Rascar casilla ${position + 1}`);
      button.innerHTML = '<span aria-hidden="true"></span><canvas width="160" height="104" aria-hidden="true"></canvas>';
      const result = button.querySelector('span');
      const canvas = button.querySelector('canvas');
      const { width, height } = canvas;
      const context = prepareCoating(canvas);
      result.textContent = context ? card.message : '✧ Rasca ✧';
      let pointer = null;
      let lastPoint = null;

      function scratch(event) {
        const bounds = canvas.getBoundingClientRect();
        const x = (event.clientX - bounds.left) * width / bounds.width;
        const y = (event.clientY - bounds.top) * height / bounds.height;
        context.beginPath();
        if (lastPoint) {
          context.moveTo(lastPoint.x, lastPoint.y);
          context.lineTo(x, y);
          context.stroke();
        } else {
          context.arc(x, y, context.lineWidth / 2, 0, 2 * Math.PI);
          context.fill();
        }
        lastPoint = { x, y };

        if (scratchIsComplete(context, width, height)) finish(card, canvas, result, position);
      }

      button.addEventListener('click', event => {
        if ((!context || event.detail === 0) && selectSlot(button)) {
          finish(card, canvas, result, position);
        }
      });
      if (!context) return button;

      button.addEventListener('pointerdown', event => {
        if (event.button !== 0 || pointer !== null || !selectSlot(button)) return;
        pointer = event.pointerId;
        button.setPointerCapture(pointer);
        scratch(event);
      });
      button.addEventListener('pointermove', event => {
        if (!roundFinished && event.pointerId === pointer) scratch(event);
      });
      button.addEventListener('lostpointercapture', () => {
        pointer = null;
        lastPoint = null;
      });
      return button;
    }

    function drawBoard() {
      selected = null;
      roundFinished = false;
      board.replaceChildren(...cards.map(makeSlot));
    }

    if (wonThisLoad) showPrize();
    else drawBoard();
  }
};
