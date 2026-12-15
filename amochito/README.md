# Amochito — Calendario de Adviento 2026

Copia la carpeta `amochito` completa a la raíz de la fuente publicada de GitHub Pages (junto a tu `index.html` principal). No cambies el CNAME ni la configuración de dominio. Visita `/amochito/`.

Si usas un generador o un workflow, copia la carpeta a su directorio de archivos estáticos para que llegue al resultado publicado.

Prueba local: desde la carpeta que contiene `amochito` ejecuta `python -m http.server 8000` y abre <http://localhost:8000/amochito/>. Los módulos JS requieren HTTP.

Días 1 a 16 implementados. Para añadir un día, crea `days/day18.js` con `export default {title: '...', render(root) { ... }}` e importa y registra el módulo en `js/calendar.js`. Cada casilla implementada se desbloquea en su fecha, en horario de Madrid, y queda disponible aunque no se abra ese día. El progreso se guarda por navegador; no es una protección real. Las fotos y textos publicados son accesibles públicamente; `noindex` no es privacidad. Publica fotos solo con permiso de las personas retratadas.

## Día 7 · Amochito Claw Machine

Archivos propios:

- `days/day07.js`: estados, controles, animación y persistencia de la máquina.
- `days/day07-prizes.js`: **configuración editable de los 8 premios**.
- `js/claw-audio.js`: sonidos de recreativa sintetizados con WebAudio.
- `css/claw.css`: estilos de la máquina y de los vales.

Para cambiar un premio, edita su entrada en `days/day07-prizes.js`:

```js
{
  id: 'osito',
  name: 'Osito de peluche',
  description: 'Vale por un masaje',
  rarity: 'common', // 'common' | 'rare' | 'legendary'
  svg: `<svg ...>...</svg>`
}
```

El orden del array define la posición del objeto dentro de la máquina: se reparten a distintas alturas, con una columna libre para cada uno. Evita repetir `id`. La ranita tiene `bonusAttempt: true`: se guarda como vale, pero no consume intento y permite conseguir otro premio. Los premios ganados se guardan en `localStorage` y aparecen automáticamente en «Mis vales». La partida real no se puede reiniciar.

## Modo prueba

Abre `/amochito/?dev=1`. Desbloquea únicamente el día 7 y usa claves de progreso separadas (`amochito-2026-claw-dev` y `amochito-2026-opened-dev`), así que no toca la partida real. Dentro de la máquina aparece un botón para reiniciar la prueba.

El modo prueba no sustituye al progreso real: para publicar, la partida de verdad empieza vacía la primera vez que se abra el día 7.

## Día 16 · Ni una tubería seca

Archivos propios:

- `days/day16.js`: generación del tablero, giros, agua y pistas.
- `css/pipes.css`: tablero, tuberías y animación del agua.

El tablero es un camino hamiltoniano de 7×7: el corazón (arriba a la izquierda) y el sobre (una esquina) son los extremos, y **las 49 tuberías tienen que quedar con agua** para abrir el vale. Cada tablero se genera al azar con la garantía de tener solución.

Ajustes rápidos en `days/day16.js`:

- `SIZE`: tamaño del tablero (7 = 49 piezas; bajarlo a 6 lo deja en 36 y bastante más asequible).
- `HINTS`: número de pistas (por defecto 3).
- `KEY`: clave de `localStorage` (`amochito-2026-pipes`).

Con `?dev=1` el día está desbloqueado y aparece un botón para reiniciar el puzle de prueba.
