// Configuración independiente de los premios de Amochito Claw Machine.
// Para cambiar un premio, edita esta tabla. El orden define su posición en la máquina.
// rareza: 'common' | 'rare' | 'legendary'

export const RARITY = {
  common: { label: 'Común', className: 'common' },
  rare: { label: 'Raro', className: 'rare' },
  legendary: { label: 'Legendario', className: 'legendary' }
};

export const PRIZES = [
  {
    id: 'osito',
    name: 'Osito de peluche',
    description: 'Vale por un masaje',
    rarity: 'common',
    svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id="b__U__" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dda46f"/><stop offset="1" stop-color="#bd7d4c"/></linearGradient></defs>
      <circle cx="17" cy="20" r="8.5" fill="#b9784a"/><circle cx="17" cy="20" r="4.5" fill="#edc39a"/>
      <circle cx="47" cy="20" r="8.5" fill="#b9784a"/><circle cx="47" cy="20" r="4.5" fill="#edc39a"/>
      <circle cx="32" cy="35" r="18.5" fill="url(#b__U__)"/>
      <ellipse cx="32" cy="42" rx="9.5" ry="7.5" fill="#f6d9b4"/>
      <circle cx="26" cy="32" r="2.1" fill="#56372a"/><circle cx="38" cy="32" r="2.1" fill="#56372a"/>
      <ellipse cx="32" cy="38" rx="3.2" ry="2.4" fill="#56372a"/>
      <path d="M32 40v3.2m-4.2 1.1c2.4 2.2 6 2.2 8.4 0" fill="none" stroke="#56372a" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="22" cy="40" r="3.2" fill="#f09aa6" opacity=".5"/><circle cx="42" cy="40" r="3.2" fill="#f09aa6" opacity=".5"/>
      <path d="M23 16c2-1.6 4-2 6-1" stroke="#f6d9b4" stroke-width="1.4" fill="none" opacity=".55" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'corazon',
    name: 'Corazón',
    description: '100 besitos',
    rarity: 'common',
    svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id="h__U__" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff9fb7"/><stop offset="1" stop-color="#e3577a"/></linearGradient></defs>
      <path d="M32 53C18.2 44.2 9 36 9 26.6 9 18.7 15 13 22.3 13c4.4 0 8.2 2.2 9.7 5.4C33.5 15.2 37.3 13 41.7 13 49 13 55 18.7 55 26.6c0 9.4-9.2 17.6-23 26.4Z" fill="url(#h__U__)"/>
      <ellipse cx="22.5" cy="23" rx="6.6" ry="3.8" transform="rotate(-30 22.5 23)" fill="#fff" opacity=".4"/>
      <path d="M46 14l1.4 3.6L51 19l-3.6 1.4L46 24l-1.4-3.6L41 19l3.6-1.4Z" fill="#ffd7a1" opacity=".9"/>
    </svg>`
  },
  {
    id: 'palomitas',
    name: 'Palomitas',
    description: 'Elegir película y chuches',
    rarity: 'common',
    svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M18 27h28l-3.2 28H21.2Z" fill="#fff6e8" stroke="#e8c9a8" stroke-width="1.2"/>
      <path d="M21 27h5.6l-2 28h-4.2ZM34.4 27h5.6l.6 28h-4.4Z" fill="#ef8598"/>
      <path d="M18 27h28" stroke="#e8c9a8" stroke-width="1.6"/>
      <circle cx="23" cy="21.5" r="6" fill="#fff1cd"/><circle cx="32" cy="17" r="7" fill="#fff7dd"/><circle cx="41" cy="21" r="6.2" fill="#fff1cd"/>
      <circle cx="28" cy="23" r="5.2" fill="#fff7dd"/><circle cx="37" cy="23.5" r="5.6" fill="#fff1cd"/>
      <circle cx="27" cy="19" r="1.1" fill="#e9c98a"/><circle cx="36" cy="18" r="1.2" fill="#e9c98a"/><circle cx="42" cy="20" r="1" fill="#e9c98a"/>
    </svg>`
  },
  {
    id: 'pizza',
    name: 'Pizza',
    description: 'Una cena pagada por mí',
    rarity: 'common',
    svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 7 53 49c-13 6.8-29 6.8-42 0Z" fill="#f8c96f" stroke="#e7ad4e" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M11 49c13 6.5 29 6.5 42 0l3.6 6.4c-15 7.6-34.2 7.6-49.2 0Z" fill="#d98a4a"/>
      <circle cx="32" cy="26" r="4" fill="#e2606b"/><circle cx="24" cy="37" r="3.6" fill="#e2606b"/><circle cx="40" cy="38" r="3.8" fill="#e2606b"/>
      <circle cx="33" cy="44" r="3" fill="#e2606b"/>
      <path d="M28 16c2-1.5 4.5-2 7-1.4" stroke="#fff2c9" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>
    </svg>`
  },
  {
    id: 'flores',
    name: 'Ramo de flores',
    description: 'Un ramo de flores real',
    rarity: 'rare',
    svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 60 20 38h24Z" fill="#f6d7c8" stroke="#e3b9a6" stroke-width="1"/>
      <path d="M24 39c3 7 5 13 8 19M40 39c-3 7-5 13-8 19M32 39v14" stroke="#6f9b72" stroke-width="2" stroke-linecap="round"/>
      <circle cx="22" cy="22" r="6" fill="#f39ab0"/><circle cx="22" cy="22" r="2.6" fill="#ffe6a8"/>
      <circle cx="31" cy="15" r="6" fill="#fff0f3"/><circle cx="31" cy="15" r="2.6" fill="#f6c25b"/>
      <circle cx="42" cy="21" r="6" fill="#d9a8dc"/><circle cx="42" cy="21" r="2.6" fill="#ffe6a8"/>
      <path d="M18 30c-2 2-4 3-6 3m36-6c2 2 4 3 6 3" stroke="#6f9b72" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'esmalte',
    name: 'Esmalte',
    description: 'Vale por pintarme las uñas',
    rarity: 'common',
    svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id="n__U__" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f7a9bf"/><stop offset="1" stop-color="#d96083"/></linearGradient></defs>
      <rect x="23" y="24" width="18" height="32" rx="7" fill="url(#n__U__)"/>
      <rect x="26" y="35" width="12" height="14" rx="4" fill="#fff4f0" opacity=".92"/>
      <path d="M32 46c-4.6-3-6.4-5.8-6.4-8.2 0-2 1.5-3.4 3.4-3.4 1.2 0 2.3.6 3 1.5.7-.9 1.8-1.5 3-1.5 1.9 0 3.4 1.4 3.4 3.4 0 2.4-1.8 5.2-6.4 8.2Z" fill="#e0567d"/>
      <rect x="25" y="12" width="14" height="14" rx="4" fill="#b9a8cf"/><rect x="25" y="12" width="14" height="4" rx="2" fill="#cbbcdf"/>
      <rect x="27" y="27" width="4" height="7" rx="2" fill="#fff" opacity=".45"/>
    </svg>`
  },
  {
    id: 'rana',
    name: 'Ranita de peluche',
    description: 'vale por que tu me des mimitos a mi',
    bonusAttempt: true,
    rarity: 'common',
    svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id="f__U__" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a9d69a"/><stop offset="1" stop-color="#76b471"/></linearGradient></defs>
      <ellipse cx="32" cy="50" rx="17" ry="4.5" fill="#d7cbb9" opacity=".35"/>
      <circle cx="22" cy="21" r="8" fill="#8fc484"/><circle cx="42" cy="21" r="8" fill="#8fc484"/>
      <circle cx="22" cy="21" r="4" fill="#fff"/><circle cx="42" cy="21" r="4" fill="#fff"/>
      <circle cx="22" cy="22" r="2" fill="#4f6b47"/><circle cx="42" cy="22" r="2" fill="#4f6b47"/>
      <ellipse cx="32" cy="37" rx="18" ry="16" fill="url(#f__U__)"/>
      <path d="M24 41c2.4 3.4 13.2 3.4 15.6 0" fill="none" stroke="#42603c" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="19" cy="36" r="3.2" fill="#f1a0a8" opacity=".5"/><circle cx="45" cy="36" r="3.2" fill="#f1a0a8" opacity=".5"/>
      <circle cx="26" cy="29" r="1.2" fill="#42603c"/><circle cx="38" cy="29" r="1.2" fill="#42603c"/>
      <path d="M19 52h26" stroke="#76b471" stroke-width="2" opacity=".5" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'diamante',
    name: 'Diamante',
    description: 'Un deseo que te concederé',
    rarity: 'legendary',
    svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="d1__U__" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#bfe6f3"/><stop offset="1" stop-color="#78b7d8"/></linearGradient>
        <linearGradient id="d2__U__" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#eaf9ff"/><stop offset="1" stop-color="#9fcfe8"/></linearGradient>
      </defs>
      <path d="M18 15h28l11 13-25 29L7 28Z" fill="url(#d1__U__)" stroke="#6fa6c6" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M18 15 7 28h50L46 15Z" fill="url(#d2__U__)"/>
      <path d="M18 15l7 13h14l7-13M32 28v29M7 28l25 29 25-29" fill="none" stroke="#fff" stroke-width="1" opacity=".65"/>
      <path d="M50 8l1.3 3.2 3.2 1.3-3.2 1.3L50 17l-1.3-3.2L45.5 12.5l3.2-1.3Z" fill="#ffe9a6"/>
    </svg>`
  }
];

export function getPrize(id) {
  return PRIZES.find(prize => prize.id === id) || null;
}

// Sustituye el marcador de los degradados por un id único para evitar colisiones.
export function prizeArt(prize, uid) {
  return prize.svg.replaceAll('__U__', String(uid));
}
