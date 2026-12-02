const VOUCHER_KEY = 'amochito-2026-date-voucher';

const plans = [
  {
    question: '¿Qué comemos primero?',
    options: [
      'Pasta 🍝',
      'Churros con chocolate ☕',
      'Tarta de queso 🍰'
    ]
  },
  {
    question: '¿Adónde vamos después?',
    options: [
      'A ver las luces 🎄',
      'Al cine 🍿',
      'A la cama a por mimitos 🛏️'
    ]
  },
  {
    question: 'Se pone a llover. ¿Y ahora?',
    options: [
      'Bailamos bajo la lluvia 🌧️',
      'Corre pocoyo, es una carrera 🏃',
      'Nos hacemos una foto 📸'
    ]
  }
];

let unsavedVoucher = null;

export function readDateVoucher() {
  if (unsavedVoucher) return unsavedVoucher;

  try {
    const choices = JSON.parse(localStorage.getItem(VOUCHER_KEY));
    if (Array.isArray(choices) && choices.length === plans.length &&
        choices.every(choice => typeof choice === 'string')) {
      return choices;
    }
  } catch {
    // Missing or unreadable storage is treated as an empty collection.
  }
  return null;
}

export function renderDateVoucher(root, choices) {
  const ticket = document.createElement('div');
  ticket.className = 'ticket date-ticket';
  ticket.innerHTML = '<small>VALE Nº 002</small><strong>Vale por una cita a tu gusto</strong><ul></ul>';
  const list = ticket.querySelector('ul');
  for (const choice of choices) {
    const item = document.createElement('li');
    item.textContent = choice;
    list.append(item);
  }
  root.append(ticket);
}

export default {
  title: 'Elige nuestra cita',
  render(root) {
    root.innerHTML = `
      <div class="center">
        <small>3 DE DICIEMBRE</small>
        <h2>Elige nuestra cita 🐧</h2>
        <p>Hoy eliges tú el plan, Pingüinita.</p>
        <div class="date-story"></div>
      </div>`;

    const story = root.querySelector('.date-story');
    const choices = [];

    function showStep(moveFocus) {
      const step = plans[choices.length];
      if (step) {
        story.innerHTML = `
          <small>Decisión ${choices.length + 1} de ${plans.length}</small>
          <h3 tabindex="-1">${step.question}</h3>
          <div class="date-options"></div>`;
        const options = story.querySelector('.date-options');
        for (const option of step.options) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'action';
          button.textContent = option;
          button.addEventListener('click', () => {
            choices.push(option);
            showStep(true);
          });
          options.append(button);
        }
      } else {
        try {
          localStorage.setItem(VOUCHER_KEY, JSON.stringify(choices));
          unsavedVoucher = null;
        } catch {
          unsavedVoucher = [...choices];
        }
        story.innerHTML = `
          <h3 tabindex="-1">Tu vale está listo ♡</h3>
          <div class="date-voucher"></div>
          <p>${unsavedVoucher ? 'Tu vale está en «Mis vales» mientras esta página siga abierta.' : 'Tu vale está guardado en «Mis vales».'}</p>
          <button type="button" class="action">Elegir otra vez</button>`;
        renderDateVoucher(story.querySelector('.date-voucher'), choices);
        story.querySelector('button').addEventListener('click', () => {
          choices.length = 0;
          showStep(true);
        });
      }

      if (moveFocus) story.querySelector('h3').focus();
    }

    showStep(false);
  }
};
