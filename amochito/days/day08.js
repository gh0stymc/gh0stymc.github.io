const DEV = new URLSearchParams(location.search).has('dev');
const KEY = `amochito-2026-quiz${DEV ? '-dev' : ''}`;
let activeCleanup = null;

const QUESTIONS = [
  { title: '¿Dónde te pedí salir?', options: ['Calle Alcalá 54 al lado de la farola', 'Calle Alcalá 54 al lado del coche de lujo', 'Calle Alcalá 45 al lado de Irene 2'], correct: [1], comment: 'Justo mientras Severo nos llamaba to perdío ajsajsj' },
  { title: '¿Qué fue lo primero que pensaste de mí?', options: ['Vaya culito que tiene este tio', 'Parece un fuckboy dominante con semejante culo', 'Uy que verguenza, me habla un chico muy guapo'], correct: [0, 1, 2], comment: 'Sabias palabras' },
  { title: '¿Qué me gusta más de ti?', options: ['Ojos', 'Sonrisa', 'Labios'], correct: [1], comment: 'No es mi culpa, es muy bonita' },
  { title: '¿Qué es lo primero que hago cuando te veo?', options: ['Escribirte "Te veo"', 'Abrazarte', 'Besarte'], correct: [1], comment: 'Aunque siempre te veo yo primero' },
  { title: '¿Quién quiere más a quién?', options: ['Yo a ti', 'Tú a mí', 'Yo a ti'], correct: [0, 2], comment: 'Ya lo sabía yo', runaway: true }
];

export function hasQuizVoucher() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null')?.earned === true; }
  catch { return false; }
}

export function renderQuizVoucher(root) {
  if (!hasQuizVoucher()) return;
  root.insertAdjacentHTML('beforeend', '<div class="ticket"><small>QUIZ DE NUESTRA RELACIÓN · DÍA 8</small><strong>Vale por una cena a la que invito yo</strong>Sin fecha de caducidad · 1 uso</div>');
}

export default {
  title: 'El quiz de nuestra relación',
  render(root) {
    activeCleanup?.();
    const controller = new AbortController();
    const dialog = root.closest('dialog');
    let floatingOption = null;
    function stopFloating() {
      if (!floatingOption) return;
      floatingOption.hidePopover?.();
      floatingOption.hidden = true;
      floatingOption = null;
    }
    function cleanup() {
      stopFloating();
      controller.abort();
      if (activeCleanup === cleanup) activeCleanup = null;
    }
    activeCleanup = cleanup;
    dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });
    let index = 0;
    let score = 0;
    let answered = false;
    root.innerHTML = '<section class="love-quiz"><span class="eyebrow">DÍA 8 · TÚ Y YO</span><div class="quiz-screen"></div></section>';
    const screen = root.querySelector('.quiz-screen');

    function button(label, action, className = 'action') {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = className;
      el.textContent = label;
      el.addEventListener('click', action);
      return el;
    }

    function openVouchers() {
      root.closest('dialog')?.close();
      document.querySelector('#vouchers')?.click();
    }

    function intro() {
      screen.innerHTML = '<h2>El quiz de nuestra relación</h2><p>Bienvenida al quiz de nuestra relación, a ver cuánto sabes. Recuerda que tienes que sacar 4/5 o más para obtener tu premio</p><p class="quiz-detail">5 preguntas · tú y yo</p>';
      screen.append(button('Vamos a ver cuánto sé', question));
      if (DEV) {
        screen.append(button('Borrar el vale de prueba', () => {
          localStorage.removeItem(KEY);
          intro();
        }, 'quiz-reset'));
      }
    }

    function question() {
      stopFloating();
      answered = false;
      const q = QUESTIONS[index];
      screen.innerHTML = `<p class="quiz-detail">PREGUNTA ${index + 1} DE 5</p><div class="quiz-progress" aria-hidden="true"><span style="width:${index / 5 * 100}%"></span></div><h2></h2><div class="quiz-options"></div><div class="quiz-feedback" aria-live="polite"></div>`;
      screen.querySelector('h2').textContent = q.title;
      const options = screen.querySelector('.quiz-options');
      const feedback = screen.querySelector('.quiz-feedback');
      q.options.forEach((text, choice) => {
        const runaway = q.runaway && choice === 1;
        const option = button(`${'ABC'[choice]}: ${text}`, () => {
          if (answered || runaway) return;
          answered = true;
          stopFloating();
          const correct = q.correct.includes(choice);
          if (correct) score += 1;
          options.querySelectorAll('button').forEach(el => { el.disabled = true; });
          option.classList.add(correct ? 'is-correct' : 'is-wrong');
          feedback.innerHTML = `<strong>${correct ? '¡Correcto!' : 'Esa no era…'}</strong><p></p>`;
          feedback.querySelector('p').textContent = q.comment;
          const next = button(index === 4 ? 'Ver mi resultado' : 'Siguiente pregunta', () => {
            index += 1;
            if (index < QUESTIONS.length) question();
            else result();
          });
          feedback.append(next);
          next.focus();
        }, 'quiz-option');
        if (runaway) {
          option.classList.add('quiz-runaway');
          option.tabIndex = -1;
          option.setAttribute('aria-disabled', 'true');
          function escape(event) {
            if (answered || !option.isConnected) return;
            const previous = option.getBoundingClientRect();
            if (!floatingOption) {
              floatingOption = option;
              option.classList.add('is-escaping');
              if (option.showPopover) {
                option.setAttribute('popover', 'manual');
                option.showPopover();
              }
            }
            const margin = 16;
            const width = option.offsetWidth;
            const height = option.offsetHeight;
            const maxX = Math.max(margin, innerWidth - width - margin);
            const maxY = Math.max(margin, innerHeight - height - margin);
            const protectedRects = [...dialog.querySelectorAll('button:not(.quiz-runaway)')]
              .filter(el => !el.hidden && el.getClientRects().length)
              .map(el => el.getBoundingClientRect());
            for (let attempt = 0; attempt < 150; attempt++) {
              const x = margin + Math.random() * (maxX - margin);
              const y = margin + Math.random() * (maxY - margin);
              const overlaps = protectedRects.some(r => x < r.right + 12 && x + width > r.left - 12 && y < r.bottom + 12 && y + height > r.top - 12);
              const nearPointer = event && event.clientX > x - 65 && event.clientX < x + width + 65 && event.clientY > y - 45 && event.clientY < y + height + 45;
              if (overlaps || nearPointer || Math.hypot(x - previous.left, y - previous.top) < 100) continue;
              option.style.left = `${x}px`;
              option.style.top = `${y}px`;
              break;
            }
          }
          window.addEventListener('pointermove', event => {
            if (answered || !option.isConnected) return;
            const r = option.getBoundingClientRect();
            if (event.clientX > r.left - 45 && event.clientX < r.right + 45 && event.clientY > r.top - 30 && event.clientY < r.bottom + 30) escape(event);
          }, { signal: controller.signal });
          option.addEventListener('pointerenter', escape);
          option.addEventListener('pointerdown', event => { event.preventDefault(); escape(event); });
          option.addEventListener('focus', () => { option.blur(); escape(); });
          options.append(option);
        } else options.append(option);
      });
    }

    function result() {
      stopFloating();
      const passed = score >= 4;
      if (passed) {
        try { localStorage.setItem(KEY, JSON.stringify({ earned: true })); } catch { /* El quiz sigue si storage está bloqueado. */ }
      }
      screen.innerHTML = `<p class="quiz-detail">RESULTADO FINAL</p><div class="quiz-score">${score}<small>/5</small></div><h2>${passed ? '¡Te has ganado una cena!' : 'Uy, parece que alguien no se sabe su propia relación'}</h2><p>${passed ? 'Vale por una cena a la que invito yo. Ya está en «Mis vales».' : 'Puedes volver a intentarlo, amochito.'}</p>`;
      if (passed) screen.append(button('Ver mis vales', openVouchers));
      screen.append(button('Volver a intentarlo', () => { index = 0; score = 0; question(); }, passed ? 'quiz-reset' : 'action'));
    }

    intro();
  }
};
