const FILLER = new Set(['el','la','los','las','un','una','de','del','al','a','en','mi','mis','tu','tus','nuestro','nuestra','nuestros','nuestras']);

export function words(text) {
  return String(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/spider[ -]+man/g, 'spiderman')
    .split(/[^a-z0-9*]+/).filter(word => word && !FILLER.has(word));
}

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

// Palabras cortas exactas; las largas admiten alguna errata.
function similar(a, b) {
  if (b.endsWith('*')) return a.startsWith(b.slice(0, -1));
  if (a === b) return true;
  if (/\d/.test(a + b) || Math.min(a.length, b.length) < 5) return false;
  return distance(a, b) <= (Math.min(a.length, b.length) >= 9 ? 2 : 1);
}

// Basta con que aparezca una palabra clave. Si hay varias, cuenta la que más puntúa.
export function findAnswer(input, answers) {
  const typed = words(String(input).replaceAll('*', ' '));
  let best = null;
  for (const [points, label, ...aliases] of answers) {
    if (best && best.points >= points) continue;
    const found = aliases.some(alias => {
      const wanted = words(alias);
      return typed.some((_, start) => start + wanted.length <= typed.length
        && wanted.every((word, i) => similar(typed[start + i], word)));
    });
    if (found) best = { points, label };
  }
  return best;
}
