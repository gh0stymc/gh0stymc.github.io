# Amochito — Calendario de Adviento 2026

Copia la carpeta `amochito` completa a la raíz de la fuente publicada de GitHub Pages (junto a tu `index.html` principal). No cambies el CNAME ni la configuración de dominio. Visita `/amochito/`.

Si usas un generador o un workflow, copia la carpeta a su directorio de archivos estáticos para que llegue al resultado publicado.

Prueba local: desde la carpeta que contiene `amochito` ejecuta `python -m http.server 8000` y abre <http://localhost:8000/amochito/>. Los módulos JS requieren HTTP.

Días 1 a 21 implementados. Para añadir un día, crea `days/day22.js` con `export default {title: '...', render(root) { ... }}` e importa y registra el módulo en `js/calendar.js`. Cada casilla implementada se desbloquea en su fecha, en horario de Madrid, y queda disponible aunque no se abra ese día. El progreso se guarda por navegador; no es una protección real. Las fotos y textos publicados son accesibles públicamente; `noindex` no es privacidad. Publica fotos solo con permiso de las personas retratadas.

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

Abre `/amochito/?dev=1`. Desbloquea los días 7 a 21 y usa claves de progreso separadas (`-dev`), así que no toca la partida real. Cada juego con modo prueba muestra un botón para reiniciar su prueba.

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

## Día 17 · El crucigrama de nosotros

Archivos propios:

- `days/day17.js`: rejilla 13×13, 15 entradas, interacción, pistas y persistencia.
- `css/crossword.css`: tablero, casillas, pistas y vale.

Un crucigrama de 13×13 con 15 palabras conectadas (horizontales y verticales), sin tildes en las respuestas (la entrada las ignora) y sin pistas gratis. Se juega con teclado físico o móvil: toca una casilla para seleccionar su palabra, vuelve a tocarla para cambiar de horizontal a vertical, y usa las flechas o el tabulador para moverte. Hay 3 pistas (revelan una letra de la palabra activa) y 3 comprobaciones (marcan casillas incorrectas durante unos segundos). El vale se abre solo cuando la rejilla está completa y correcta; el progreso se guarda en `localStorage` (`amochito-2026-crossword`).

Ajustes rápidos en `days/day17.js`:

- `ROWS`: rejilla (`.` = casilla negra; una letra por casilla).
- `ENTRIES`: número, dirección (`H`/`V`), fila, columna, longitud y pista de cada palabra.
- `HINTS` / `CHECKS`: pistas y comprobaciones disponibles (3 cada una).
- `KEY`: clave de `localStorage` (`amochito-2026-crossword`).

Las respuestas se leen de `ROWS`, así que si cambias una palabra en `ENTRIES` hay que cambiar también sus letras en la rejilla. Con `?dev=1` el día está desbloqueado y aparece un botón para reiniciar el crucigrama de prueba.

## Día 18 · La sopa de nosotros

Archivos propios:

- `days/day18.js`: rejilla 15×15, 8 palabras, selección y persistencia.
- `css/wordsearch.css`: tablero, palabras encontradas y vale.

Sopa de letras de 15×15 con 8 palabras escondidas en horizontal, vertical y diagonal (también al revés): MIMITOS, ABRACITOS, AMOCHITO, PINGUINITA, ALCALA54, SIEMPREJUNTITOS, NAVIDAD y TEQUIERO. Se toca la primera letra y luego la última; si la línea es correcta, la palabra queda marcada y aparece una frase corta. Al encontrar las 8 se abre el vale. El progreso se guarda en `localStorage` (`amochito-2026-wordsearch`).

Ajustes rápidos en `days/day18.js`:

- `ROWS`: rejilla de 15×15 (letras y los dígitos de ALCALA54).
- `WORDS`: palabras y frase que se muestra al encontrarlas. Deben coincidir exactamente con las letras de la rejilla.
- `KEY`: clave de `localStorage` (`amochito-2026-wordsearch`).

Con `?dev=1` el día está desbloqueado y aparece un botón para reiniciar la sopa de prueba.

## Día 19 · Sorpresaaa

Sin juego ni vale: al abrirlo sale un pop-up con el mensaje de que esa noche duerme con su amochito. Archivos: `days/day19.js` y `css/sleepover.css`. Para cambiar el texto, edita `days/day19.js`.

## Día 20 · El mensaje escondido

Archivos propios:

- `days/day20.js`: mensaje cifrado, símbolos, asignación de letras, pistas, comprobaciones y persistencia.
- `css/cipher.css`: carta de símbolos, casillas, estados y vale.

Una carta cifrada por sustitución: cada letra del mensaje se ha cambiado siempre por el mismo símbolo (16 símbolos distintos, sin tildes). Se toca una casilla y se escribe la letra que se cree que es ese símbolo; todas las casillas de ese símbolo se rellenan a la vez. Las letras A y O van de regalo (doradas y bloqueadas). Hay 3 pistas (revelan y fijan el símbolo elegido o, si no, el primero que falte) y 3 comprobaciones (marcan en rojo los símbolos incorrectos durante unos segundos). Si una letra se repite en dos símbolos, se avisa en rojo para que se corrija. Al completar todo bien se abre solo el vale; además del vale aparece una maldición en broma: «Si quieres seguir canjeando vales, el siguiente tendrá que ser obligatoriamente el de que me des mimitos». El progreso se guarda en `localStorage` (`amochito-2026-cipher`).

Ajustes rápidos en `days/day20.js`:

- `MESSAGE`: frase cifrada en mayúsculas y sin tildes (cada letra distinta necesita su icono en `ICONS`).
- `PRETTY`: misma frase con tildes y minúsculas, como se muestra al ganar.
- `GIVEN`: letras que empiezan reveladas y bloqueadas.
- `HINTS` / `CHECKS`: pistas y comprobaciones disponibles (3 cada una).
- `ICONS`: SVG de cada letra; el símbolo visible no delata la letra.
- `KEY`: clave de `localStorage` (`amochito-2026-cipher`).

Con `?dev=1` el día está desbloqueado y aparece un botón para reiniciar la carta de prueba.

## Día 21 · El rosco de nosotros

Archivos propios:

- `days/day21.js`: preguntas, respuestas, rosco circular, pasapalabra y persistencia.
- `css/rosco.css`: rosco, letras, panel de pregunta y pantalla final.

Un rosco de ocho letras que forman **AMOCHITO**. Cada letra tiene una pregunta sobre la relación y se responde escribiendo la palabra; no hacen falta tildes. Las dos O son preguntas distintas. Se puede usar «Pasapalabra» para dejar una letra para después y volver a ella desde el propio rosco. Al acertar las ocho se completa el rosco con un mensaje; no hay vale ni límite de fallos ni estado de derrota. El progreso se guarda en `localStorage` (`amochito-2026-rosco`).

Ajustes rápidos en `days/day21.js`:

- `QUESTIONS`: letra, respuesta, pista y respuestas alternativas de cada posición.
- `KEY`: clave de `localStorage` (`amochito-2026-rosco`).

Con `?dev=1` el día está desbloqueado y aparece un botón para reiniciar el rosco de prueba.
