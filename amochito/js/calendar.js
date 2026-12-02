import day01 from '../days/day01.js';
import day02 from '../days/day02.js';
import day03, { readDateVoucher, renderDateVoucher } from '../days/day03.js';
import day04 from '../days/day04.js';
// Añade aquí los nuevos módulos cuando estén preparados.
const days={1:day01,2:day02,3:day03,4:day04};
const YEAR=2026, KEY='amochito-2026-opened';
const $=s=>document.querySelector(s), modal=$('#modal'), content=$('#content');
let opened=[];function read(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))opened=[...new Set(a.filter(n=>Number.isInteger(n)&&n>=1&&n<=24))]}catch{}return opened}
function save(){try{localStorage.setItem(KEY,JSON.stringify(opened))}catch{}}
function today(){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=k=>+p.find(x=>x.type===k).value;return {y:v('year'),m:v('month'),d:v('day')}}
function show(){if(!modal.open)modal.showModal()}
function render(){read();const t=today(), active=t.y===YEAR&&t.m===12&&t.d<=24;$('#status').textContent=active?(opened.includes(t.d)?'La sorpresa de hoy ya está abierta ♡':days[t.d]?'Tu sorpresa de hoy te espera.':'La sorpresa de hoy llegará pronto.'):(t.y<YEAR||(t.y===YEAR&&t.m<12)?'La primera sorpresa llega el 1 de diciembre.':'Un diciembre para recordar.');$('#count').textContent=`${opened.length} de 24 sorpresas abiertas`;$('#bar').style.width=`${opened.length/24*100}%`;const grid=$('#calendar');grid.replaceChildren();for(let n=1;n<=24;n++){const b=document.createElement('button'), seen=opened.includes(n), available=active&&t.d===n&&!!days[n];b.className='door '+(seen?'opened':available?'today':'');b.disabled=!days[n]||(!seen&&!available);b.innerHTML=`<strong>${n}</strong><span>${seen?'♡ Abierta':available?'✧ Abrir':'✦ Cerrada'}</span>`;b.onclick=()=>{read();const now=today();if(!days[n])return;if(!opened.includes(n)){if(now.y!==YEAR||now.m!==12||now.d!==n)return;opened.push(n);save();render()}days[n].render(content);show()};grid.append(b)}}
$('#vouchers').onclick = () => {
  const hasDayOne = read().includes(1);
  const dateVoucher = readDateVoucher();
  content.innerHTML = '<div class="center"><h2>Mis vales ♡</h2></div>';
  const vouchers = content.firstElementChild;
  if (hasDayOne) {
    vouchers.insertAdjacentHTML('beforeend', '<div class="ticket"><small>VALE Nº 001</small><strong>Vale por hacerme las cejas</strong>Sin fecha de caducidad · 1 uso</div>');
  }
  if (dateVoucher) renderDateVoucher(vouchers, dateVoucher);
  if (!hasDayOne && !dateVoucher) {
    vouchers.insertAdjacentHTML('beforeend', '<p>Tus vales aparecerán aquí al descubrirlos.</p>');
  }
  show();
};
$('.close').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});window.addEventListener('storage',render);window.addEventListener('focus',render);render();setInterval(render,15000);
