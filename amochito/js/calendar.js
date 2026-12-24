import day01 from '../days/day01.js';
import day02 from '../days/day02.js';
import day03, { readDateVoucher, renderDateVoucher } from '../days/day03.js';
import day04 from '../days/day04.js';
import day05, { hasScratchVoucher, renderScratchVoucher } from '../days/day05.js';
import day06 from '../days/day06.js';
import day07, { readClawVouchers, renderClawVouchers } from '../days/day07.js';
import day08, { hasQuizVoucher, renderQuizVoucher } from '../days/day08.js';
import day09, { hasPuzzleVoucher, renderPuzzleVoucher } from '../days/day09.js';
import day10 from '../days/day10.js';
import day11, { hasRouletteVoucher, renderRouletteVoucher } from '../days/day11.js';
import day12, { hasFlowerVoucher, renderFlowerVoucher } from '../days/day12.js';
import day13, { hasWordleVoucher, renderWordleVoucher } from '../days/day13.js';
import day14 from '../days/day14.js';
import day15, { hasKissesVoucher, renderKissesVoucher } from '../days/day15.js';
import day16, { hasPipesVoucher, renderPipesVoucher } from '../days/day16.js';
import day17, { hasCrosswordVoucher, renderCrosswordVoucher } from '../days/day17.js';
import day18, { hasWordsearchVoucher, renderWordsearchVoucher } from '../days/day18.js';
import day19 from '../days/day19.js';
import day20, { hasCipherVoucher, renderCipherVoucher } from '../days/day20.js';
import day21 from '../days/day21.js';
import day22 from '../days/day22.js';
import day23, { hasBingoVoucher, renderBingoVoucher } from '../days/day23.js';
import day24 from '../days/day24.js?v=j';
// Añade aquí los nuevos módulos cuando estén preparados.
const days={1:day01,2:day02,3:day03,4:day04,5:day05,6:day06,7:day07,8:day08,9:day09,10:day10,11:day11,12:day12,13:day13,14:day14,15:day15,16:day16,17:day17,18:day18,19:day19,20:day20,21:day21,22:day22,23:day23,24:day24};
const DEV=new URLSearchParams(location.search).has('dev');
const YEAR=2026, KEY=DEV?'amochito-2026-opened-dev':'amochito-2026-opened';
const $=s=>document.querySelector(s), modal=$('#modal'), content=$('#content');
let opened=[];function read(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))opened=[...new Set(a.filter(n=>Number.isInteger(n)&&n>=1&&n<=24))]}catch{}return opened}
function save(){try{localStorage.setItem(KEY,JSON.stringify(opened))}catch{}}
function today(){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=k=>+p.find(x=>x.type===k).value;return {y:v('year'),m:v('month'),d:v('day')}}
function hasArrived(day, date) {
  return date.y > YEAR || (date.y === YEAR && date.m === 12 && date.d >= day);
}
function show(){if(!modal.open)modal.showModal()}
function render() {
  read();
  const date = today();
  const active = date.y === YEAR && date.m === 12 && date.d <= 24;
  let status = 'Un diciembre para recordar.';
  if (DEV) {
    status = 'Modo prueba · días 7 a 24 desbloqueados.';
  } else if (!hasArrived(1, date)) {
    status = 'La primera sorpresa llega el 1 de diciembre.';
  } else if (active) {
    status = 'La sorpresa de hoy llegará pronto.';
    if (opened.includes(date.d)) status = 'La sorpresa de hoy ya está abierta ♡';
    else if (days[date.d]) status = 'Tu sorpresa de hoy te espera.';
  }
  $('#status').textContent = status;
  $('#count').textContent = `${opened.length} de 24 sorpresas abiertas`;
  $('#bar').style.width = `${opened.length / 24 * 100}%`;

  const grid = $('#calendar');
  grid.replaceChildren();
  for (let day = 1; day <= 24; day++) {
    const surprise = days[day];
    const seen = opened.includes(day);
    const available = !!surprise && ((DEV && day >= 7 && day <= 24) || hasArrived(day, date));
    const button = document.createElement('button');
    button.className = 'door';
    if (seen) button.classList.add('opened');
    else if (available && active && day === date.d) button.classList.add('today');
    button.disabled = !surprise || (!seen && !available);
    button.innerHTML = `<strong>${day}</strong><span>${seen ? '♡ Abierta' : available ? '✧ Abrir' : '✦ Cerrada'}</span>`;
    button.onclick = () => {
      if (!surprise) return;
      if (!read().includes(day)) {
        if (!(DEV && day >= 7 && day <= 24) && !hasArrived(day, today())) return;
        opened.push(day);
        save();
        render();
      }
      surprise.render(content);
      show();
    };
    grid.append(button);
  }
}
$('#vouchers').onclick = () => {
  const hasDayOne = read().includes(1);
  const dateVoucher = readDateVoucher();
  const scratchVoucher = hasScratchVoucher();
  const clawVouchers = readClawVouchers();
  const quizVoucher = hasQuizVoucher();
  const puzzleVoucher = hasPuzzleVoucher();
  const rouletteVoucher = hasRouletteVoucher();
  const flowerVoucher = hasFlowerVoucher();
  const wordleVoucher = hasWordleVoucher();
  const kissesVoucher = hasKissesVoucher();
  const pipesVoucher = hasPipesVoucher();
  const crosswordVoucher = hasCrosswordVoucher();
  const wordsearchVoucher = hasWordsearchVoucher();
  const cipherVoucher = hasCipherVoucher();
  const bingoVoucher = hasBingoVoucher();
  content.innerHTML = '<div class="center"><h2>Mis vales ♡</h2></div>';
  const vouchers = content.firstElementChild;
  if (hasDayOne) {
    vouchers.insertAdjacentHTML('beforeend', '<div class="ticket"><small>VALE Nº 001</small><strong>Vale por hacerme las cejas</strong>Sin fecha de caducidad · 1 uso</div>');
  }
  if (dateVoucher) renderDateVoucher(vouchers, dateVoucher);
  if (scratchVoucher) renderScratchVoucher(vouchers);
  if (clawVouchers.length) renderClawVouchers(vouchers);
  if (quizVoucher) renderQuizVoucher(vouchers);
  if (puzzleVoucher) renderPuzzleVoucher(vouchers);
  if (rouletteVoucher) renderRouletteVoucher(vouchers);
  if (flowerVoucher) renderFlowerVoucher(vouchers);
  if (wordleVoucher) renderWordleVoucher(vouchers);
  if (kissesVoucher) renderKissesVoucher(vouchers);
  if (pipesVoucher) renderPipesVoucher(vouchers);
  if (crosswordVoucher) renderCrosswordVoucher(vouchers);
  if (wordsearchVoucher) renderWordsearchVoucher(vouchers);
  if (cipherVoucher) renderCipherVoucher(vouchers);
  if (bingoVoucher) renderBingoVoucher(vouchers);
  if (!hasDayOne && !dateVoucher && !scratchVoucher && !clawVouchers.length && !quizVoucher && !puzzleVoucher && !rouletteVoucher && !flowerVoucher && !wordleVoucher && !kissesVoucher && !pipesVoucher && !crosswordVoucher && !wordsearchVoucher && !cipherVoucher && !bingoVoucher) {
    vouchers.insertAdjacentHTML('beforeend', '<p>Tus vales aparecerán aquí al descubrirlos.</p>');
  }
  show();
};
$('.close').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});window.addEventListener('storage',render);window.addEventListener('focus',render);render();setInterval(render,15000);
