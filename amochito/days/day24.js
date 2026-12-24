const DEV = (() => {
  try { return new URLSearchParams(location.search).has('dev'); }
  catch { return false; }
})();
const KEY = `amochito-2026-tree${DEV ? '-dev' : ''}`;

// Bolas del árbol: cambia aquí fotos y frases. "photo" es opcional.
// x, y = posición en el árbol (en %).
const BALLS = [
  { x: 50, y: 26, color: '#c94f5e', photo: 'assets/images/primera.jpg', text: 'Nuestra primera foto. Quién nos iba a decir todo lo que venía después.' },
  { x: 39, y: 40, color: '#d9a441', photo: 'assets/sky/madrid-2024-11-23.svg', text: '23 de noviembre de 2024. El día en el que empezó todo' },
  { x: 61, y: 42, color: '#5c8ab5', photo: 'assets/images/puzzle-dia09.jpg', text: 'Uno de mis recuerdos favoritos contigo.' },
  { x: 31, y: 57, color: '#8d6bb0', photo: 'assets/images/graduacion.jpg', text: 'El día que mi niña vino a ver mi graduación, qué bien se lo pasó tu padre viniendo por ti a las 2 am' },
  { x: 52, y: 55, color: '#c94f5e', photo: 'assets/images/alcala54.jpg', text: 'Calle Alcalá 54. La mejor pregunta que he hecho' },
  { x: 70, y: 60, color: '#d9a441', photo: 'assets/images/hierba.jpg', text: 'El día que te convencí de que la hierba no es tan mala' },
  { x: 37, y: 73, color: '#5c8ab5', photo: 'assets/images/dia22-calle.jpg', text: 'Mi persona favorita para hacer el tonto.' },
  { x: 62, y: 74, color: '#8d6bb0', photo: 'assets/images/reciente.jpg', text: 'Y las flores, los mimitos y todo lo que nos queda.' }
];

// Carta final que abre la estrella. Escríbela con tus palabras.
const FINAL_TITLE = 'Feliz Navidad, amochito ♡';
const FINAL_PHOTO = 'assets/images/estrella.jpg';
const FINAL_TEXT = `Ya es Nochebuena y hemos llegado al día 24 miniña.

Espero que te haya gustado mucho este calendario y que lo hayas abierto con ilusión todos los días (aunque luego no te gustasen algunos vales/maldiciones)

Gracias por pasar este año conmigo, por los mimitos y por aguantar mis tonterías. Ojalá montemos muchos más arbolitos juntos.

Te quiero muchisisisisismo`;

// Árbol dibujado con SVG. La semilla fija hace que salga igual cada vez.
function treeSvg() {
  let seed = 24;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = v => v.toFixed(1);
  const greens = ['#0f2f22', '#17412c', '#1f5436', '#2b6a42', '#3c8050'];
  const paths = greens.map(() => []);
  const needle = (shade, x, y, angle, len) =>
    paths[shade].push(`M${n(x)} ${n(y)}l${n(Math.cos(angle) * len)} ${n(Math.sin(angle) * len)}`);

  // Ramas de abajo arriba, para que las de encima tapen a las de abajo.
  for (let tier = 0; tier < 15; tier++) {
    const y = 100 - tier * 5.8;
    const half = 40 - tier * 2.55;
    const branches = 13 - Math.floor(tier / 2);
    for (let b = 0; b < branches; b++) {
      const side = (b / (branches - 1)) * 2 - 1 + (rnd() - .5) * .14;
      const endX = 50 + side * half;
      const endY = y + 3 + (1 - Math.abs(side)) * 3 + rnd() * 3;
      const startY = y - 5;
      for (let i = 0; i < 26; i++) {
        const t = .12 + .88 * (i / 25);
        const x = 50 + (endX - 50) * t;
        const py = startY + (endY - startY) * t * t;
        const dir = Math.atan2((endY - startY) * 2 * t, endX - 50);
        const shade = Math.min(4, Math.floor(rnd() * 2.4 + t * 2 + tier / 8));
        for (const turn of [-1, 1]) needle(shade, x, py, dir + turn * (.6 + rnd() * .7), 1.8 + rnd() * 2);
      }
    }
  }
  for (let i = 0; i < 40; i++) needle(2 + (i % 3), 50 + (rnd() - .5) * 1.5, 11 + rnd() * 9, Math.PI / 2 + (rnd() - .5) * 2.2, 2 + rnd() * 2);

  const lights = [];
  [[34, 14], [51, 20], [69, 27], [86, 34]].forEach(([y, half]) => {
    const left = 50 - half, right = 50 + half;
    lights.push(`<path d="M${left} ${y - 2}Q50 ${y + 14} ${right} ${y - 6}" fill="none" stroke="#0b1f16" stroke-width=".35"/>`);
    const count = Math.round(half / 3);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const x = (1 - t) ** 2 * left + 2 * (1 - t) * t * 50 + t ** 2 * right;
      const ly = (1 - t) ** 2 * (y - 2) + 2 * (1 - t) * t * (y + 14) + t ** 2 * (y - 6);
      lights.push(`<g class="tree-light" style="animation-delay:-${n(rnd() * 3)}s"><circle cx="${n(x)}" cy="${n(ly)}" r="2.4" fill="url(#tree-halo)"/><circle cx="${n(x)}" cy="${n(ly)}" r=".75" fill="#fff4c2"/></g>`);
    }
  });

  return `<svg viewBox="0 0 100 120" aria-hidden="true">
    <defs>
      <radialGradient id="tree-halo"><stop offset="0" stop-color="#ffd978" stop-opacity=".9"/><stop offset="1" stop-color="#ffd978" stop-opacity="0"/></radialGradient>
      <linearGradient id="tree-trunk"><stop offset="0" stop-color="#3f2618"/><stop offset=".5" stop-color="#7a5034"/><stop offset="1" stop-color="#3a2216"/></linearGradient>
    </defs>
    <ellipse cx="50" cy="115" rx="47" ry="6" fill="#e9eef7"/>
    <path d="M46 92h8l1.5 22h-11z" fill="url(#tree-trunk)"/>
    <path d="M50 16 76 88Q50 100 24 88Z" fill="#10301f"/>
    ${paths.map((d, i) => `<path d="${d.join('')}" fill="none" stroke="${greens[i]}" stroke-width=".48" stroke-linecap="round"/>`).join('')}
    ${lights.join('')}
  </svg>`;
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) return new Set(saved.filter(i => Number.isInteger(i) && i >= 0 && i < BALLS.length));
  } catch { /* El árbol funciona sin almacenamiento. */ }
  return new Set();
}

export default {
  title: 'Nuestro árbol',
  render(root) {
    const seen = load();
    const snow = Array.from({ length: 28 }, (_, i) =>
      `<i style="left:${(i * 37) % 100}%;animation-delay:-${(i * 1.3) % 9}s;animation-duration:${7 + (i % 5)}s">❄</i>`).join('');

    root.innerHTML = `<div class="center tree-day">
      <small>24 DE DICIEMBRE · NOCHEBUENA</small>
      <h2>Nuestro árbol</h2>
      <p class="tree-help" aria-live="polite"></p>
      <div class="tree-scene">
        <div class="tree-snow" aria-hidden="true">${snow}</div>
        ${treeSvg()}
        <button type="button" class="tree-star" disabled aria-label="Estrella">★</button>
        ${BALLS.map((b, i) => `<button type="button" class="tree-ball" data-i="${i}" style="left:${b.x}%;top:${b.y}%;--ball:${b.color}" aria-label="Bola ${i + 1}"></button>`).join('')}
      </div>
      <div class="tree-card" hidden></div>
    </div>`;

    const help = root.querySelector('.tree-help');
    const card = root.querySelector('.tree-card');
    const star = root.querySelector('.tree-star');
    const balls = [...root.querySelectorAll('.tree-ball')];

    function update() {
      balls.forEach((ball, i) => ball.classList.toggle('is-seen', seen.has(i)));
      const done = seen.size === BALLS.length;
      star.disabled = !done;
      star.classList.toggle('is-lit', done);
      help.textContent = done
        ? 'El árbol está completo. Toca la estrella ✨'
        : `Toca las bolas para descubrir un recuerdo · ${seen.size} de ${BALLS.length}`;
    }

    function showCard(html) {
      card.innerHTML = html;
      card.hidden = false;
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    balls.forEach((ball, i) => {
      ball.onclick = () => {
        const { photo, text } = BALLS[i];
        seen.add(i);
        try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch {}
        update();
        showCard(`${photo ? `<img src="${photo}" alt="Recuerdo nuestro">` : ''}<p>${text}</p>`);
      };
    });

    star.onclick = () => showCard(`<img src="${FINAL_PHOTO}" alt="Nosotros con los globos del 18"><h3>${FINAL_TITLE}</h3><p class="tree-letter">${FINAL_TEXT}</p>`);
    update();
  }
};
