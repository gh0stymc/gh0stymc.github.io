(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('es-ES');
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let activePlayer=null;

/* A player advances between two discrete, verifiable snapshots. Arrival is at
   70% of a step; the rest is a hold for reading. Animation time is not network RTT. */
function makePlayer(root, {total,duration,label,render}){
 root.innerHTML=`<div class="sim-controls" role="group" aria-label="Controles de ${esc(label)}">
 <button class="sim-btn primary" type="button" data-action="play" aria-pressed="false">▶ Reproducir</button>
 <button class="sim-btn" type="button" data-action="prev" aria-label="Paso anterior">← Anterior</button>
 <button class="sim-btn" type="button" data-action="next" aria-label="Paso siguiente">Siguiente →</button>
 <button class="sim-btn" type="button" data-action="reset">↺ Reiniciar</button>
 <label class="sim-speed">Velocidad <select aria-label="Velocidad de ${esc(label)}"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>
 <label class="sim-scrubber"><span class="small">Paso</span><input type="range" min="0" max="${total}" step="1" value="0" aria-label="Elegir paso de ${esc(label)}"><output>0 / ${total}</output></label></div>
 <p class="sim-description">Puedes pausar el movimiento, volver atrás o elegir un paso. Los valores cambian al completarse la acción; la duración es didáctica, no tiempo real.</p>
 <div class="sim-view"></div>`;
 const buttons=Object.fromEntries($$('[data-action]',root).map(b=>[b.dataset.action,b]));
 const slider=$('input[type=range]',root),output=$('output',root),speed=$('select',root),view=$('.sim-view',root);
 const state={index:0,progress:null,running:false,autoplay:false,speed:1};
 let frame=0,last=null;let paint=()=>{};
 const player={pause,seek,root};
 function draw(){
  const target=state.progress===null?state.index:state.index+1;
  const arrived=state.progress!==null&&state.progress>=.7;
  const shown=arrived?target:state.index;
  root.dataset.step=String(shown);root.dataset.baseStep=String(state.index);root.dataset.target=String(target);root.dataset.running=String(state.running);
  slider.value=String(target);slider.setAttribute('aria-valuetext',`${target} de ${total}${state.progress!==null?' en curso':''}`);
  output.textContent=`${target} / ${total}${state.progress!==null&&!arrived?' · en curso':''}`;
  buttons.play.textContent=state.running?'Ⅱ Pausar':state.index===total?'↺ Repetir':'▶ Reproducir';
  buttons.play.setAttribute('aria-pressed',String(state.running));
  buttons.prev.disabled=state.index===0&&state.progress===null;
  buttons.next.disabled=state.index===total;
  paint({...state,target,shown,arrived,motion:reduced.matches?1:clamp(((state.progress??1)-.1)/.6)});
 }
 function pause(){state.running=false;state.autoplay=false;cancelAnimationFrame(frame);frame=0;last=null;draw()}
 function claim(){if(activePlayer&&activePlayer!==player)activePlayer.pause();activePlayer=player}
 function seek(value){cancelAnimationFrame(frame);frame=0;last=null;state.running=false;state.autoplay=false;state.progress=null;state.index=clamp(Number(value),0,total);draw()}
 function start(auto){
  claim();if(state.index===total){state.index=0;state.progress=null}
  if(state.progress===null)state.progress=0;
  state.running=true;state.autoplay=auto;last=null;draw();frame=requestAnimationFrame(tick);
 }
 function tick(now){
  if(!state.running)return;
  if(last===null)last=now;
  const dt=Math.min(now-last,100);last=now;
  state.progress=clamp(state.progress+dt*state.speed/duration);
  if(state.progress>=1){
   state.index++;state.progress=null;draw();
   if(state.autoplay&&state.index<total)state.progress=0;
   else{state.running=false;state.autoplay=false;last=null;frame=0;draw();return}
  }
  draw();frame=requestAnimationFrame(tick);
 }
 buttons.play.addEventListener('click',()=>state.running?pause():start(true));
 buttons.prev.addEventListener('click',()=>seek(state.progress!==null?state.index:state.index-1));
 buttons.next.addEventListener('click',()=>{if(state.progress!==null)seek(state.index+1);else if(state.index<total)start(false)});
 buttons.reset.addEventListener('click',()=>seek(0));
 slider.addEventListener('input',()=>seek(slider.value));
 speed.addEventListener('change',()=>{state.speed=Number(speed.value)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.running)pause()});
 const observer=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting&&state.running)pause()},{threshold:0});observer.observe(root);
 paint=render(view);draw();
 return player;
}

function buildSnapshots(packets){
 const snapshots=[{nextC:0,nextS:0,expectC:0,expectS:0,ackedC:0,ackedS:0,sentC:0,sentS:0}];
 for(const p of packets){
  const s={...snapshots.at(-1)},c=p.direction.startsWith('C');
  const consumed=p.payload_bytes+(p.label.includes('SYN')?1:0);
  if(c){s.nextC+=consumed;s.expectS+=consumed;s.sentC+=p.payload_bytes;if(p.ack!==null)s.ackedS=Math.max(0,p.ack-1)}
  else{s.nextS+=consumed;s.expectC+=consumed;s.sentS+=p.payload_bytes;if(p.ack!==null)s.ackedC=Math.max(0,p.ack-1)}
  snapshots.push(s);
 }
 return snapshots;
}

const tcpStories=[
 ['Antes del primer SYN','Todavía no se ha enviado ninguna de las once filas. Cada extremo tiene su propia numeración relativa.','Siguiente SEQ de C = 0 · siguiente SEQ de S = 0'],
 ['F1 · El cliente inicia la conexión','El SYN no lleva datos de aplicación, pero consume una unidad de la secuencia del cliente. El campo ACK no es válido en este primer mensaje.','C: SEQ 0 + SYN (1) → siguiente SEQ 1'],
 ['F2 · El servidor reconoce y envía su propio SYN','El ACK=1 confirma el SYN del cliente. A la vez, el SYN del servidor inicia su numeración independiente y consume una unidad propia.','S: SEQ 0 + SYN (1) → 1 · espera de C: 1'],
 ['F3 · Se completa el acuerdo en tres fases','El cliente confirma el SYN del servidor. Este ACK es puro: no envía bytes nuevos ni incrementa el SEQ del cliente.','C: SEQ 1 + L 0 → 1 · ACK 1'],
 ['F4 · Viaja la petición GET','El cliente envía sus 322 bytes. El servidor pasa a esperar el byte 323 del cliente. La petición no cambia la numeración de los datos propios del servidor.','Bytes de C: [1, 322] · 1 + 322 = 323'],
 ['F5 · El servidor confirma el GET','ACK=323 confirma los bytes 1–322 del cliente. El servidor aún no ha enviado datos propios: su siguiente SEQ sigue siendo 1.','S: SEQ 1, ACK 323, L 0 · datos de C confirmados: 322'],
 ['F6 / #334 · Primer bloque de respuesta','Llegan al cliente 2920 bytes del servidor. El cliente espera ahora 2921, pero el servidor todavía no ha recibido el ACK de esos datos.','Bytes de S: [1, 2920] · 1 + 2920 = 2921'],
 ['F7 / #335 · El cliente reconoce el primer bloque','El ACK=2921 confirma 2920 bytes del servidor. El SEQ=323 pertenece al cliente y no cambia: solo está confirmando, no enviando datos.','C: SEQ 323 + L 0 → 323 · ACK 2921'],
 ['F8 / #336 · Se añade el segundo bloque','El servidor envía 1460 bytes más. Su ACK continúa en 323 porque el cliente no ha añadido datos después del GET.','Bytes de S: [2921, 4380] · 2921 + 1460 = 4381'],
 ['F9 / #337 · El ACK acumulativo avanza','El cliente confirma todo hasta el byte 4380 del servidor. Los primeros dos bloques de respuesta ya están reconocidos.','ACK 4381 → recibidos en orden hasta el byte 4380'],
 ['F10 / #338 · Se completa la respuesta','El último bloque tiene 385 bytes, no 365. Su ACK es 323: el servidor sigue reconociendo el flujo del cliente, no sus propios datos.','Bytes de S: [4381, 4765] · 4381 + 385 = 4766'],
 ['F11 / #339 · Toda la respuesta queda confirmada','El cliente anuncia ACK=4766: reconoce los 4765 bytes enviados por el servidor. No aparece ningún FIN en el ejercicio, así que aquí no se representa un cierre.','2920 + 1460 + 385 = 4765 · ACK final = 4766'],
];

function tcpRenderer(data){return view=>{
 const packets=data.tcp.packets,snapshots=buildSnapshots(packets);
 const history=packets.map((p,i)=>{const y=104+i*60,c=p.direction.startsWith('C'),x=c?240:760,end=c?760:240,color=c?'#426a62':'#68588d';return `<g class="history-row" data-row="${i+1}"><rect class="row-bg" x="6" y="${y-32}" width="988" height="58" rx="8" fill="transparent"/><text x="24" y="${y-4}" font-size="12" font-weight="650">F${i+1}${p.capture_number?' / #'+p.capture_number:''}</text><line x1="240" x2="760" y1="${y}" y2="${y}" stroke="#dde4db" stroke-dasharray="5 5"/><g class="history-values"><text x="500" y="${y-12}" text-anchor="middle" font-size="12" fill="${color}">${esc(p.label)} · SEQ=${p.seq} · ACK=${p.ack??'—'} · L=${p.payload_bytes}</text><line class="history-arrow" x1="${x}" x2="${end}" y1="${y}" y2="${y}" stroke="${color}" stroke-width="2" marker-end="url(#tcp-history-${c?'c':'s'})"/></g></g>`}).join('');
 view.innerHTML=`<div class="sim-stage flight-stage"><svg class="tcp-flight" viewBox="0 0 1000 190" role="img" aria-label="Paquete TCP en tránsito entre cliente y servidor"><defs><marker id="tcp-flight-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8" fill="#9bab9f"/></marker></defs><g font-family="system-ui,sans-serif"><text x="90" y="28" text-anchor="middle" font-size="14" fill="#426a62" font-weight="650">CLIENTE</text><text x="910" y="28" text-anchor="middle" font-size="14" fill="#68588d" font-weight="650">SERVIDOR</text><circle cx="90" cy="85" r="37" fill="#eaf1eb" stroke="#426a62"/><circle cx="910" cy="85" r="37" fill="#eeeaf5" stroke="#68588d"/><g fill="none" stroke-width="2"><path d="M69 69h42v27H69ZM90 97v8m-14 0h28" stroke="#426a62"/><path d="M891 65h38v39h-38Zm0 13h38m-38 13h38m-31-20h3m-3 13h3m-3 13h3" stroke="#68588d"/></g><path class="flight-route" d="M150 85H850" fill="none" stroke="#b9c7bc" stroke-width="2" stroke-dasharray="6 6" marker-end="url(#tcp-flight-arrow)"/><text x="90" y="148" text-anchor="middle" font-size="11" fill="#66727d">${esc(data.tcp.client)}</text><text x="910" y="148" text-anchor="middle" font-size="11" fill="#66727d">${esc(data.tcp.server)}</text><text class="flight-idle" x="500" y="81" text-anchor="middle" font-size="13" fill="#66727d">Pulsa reproducir o avanza un paso</text><g class="flight-packet" visibility="hidden"><rect x="-135" y="53" width="270" height="64" rx="10" fill="#426a62"/><text class="flight-label" x="0" y="78" text-anchor="middle" font-size="14" fill="white" font-weight="650"/><text class="flight-fields" x="0" y="100" text-anchor="middle" font-size="12" fill="white"/></g><text class="flight-phase" x="500" y="171" text-anchor="middle" font-size="10" fill="#66727d">Orden didáctico; no representa velocidad ni RTT reales.</text></g></svg></div><p class="sim-scroll-hint">Desliza el dibujo de izquierda a derecha para ver los dos extremos →</p>
 <div class="sim-endpoints"><div class="sim-endpoint"><strong>C · Cliente</strong><dl><dt>Siguiente SEQ propio</dt><dd data-counter="nextC">0</dd><dt>Siguiente byte que espera de S</dt><dd data-counter="expectC">0</dd><dt>Bytes propios confirmados por S</dt><dd data-counter="ackedC">0</dd></dl></div><div class="sim-endpoint server"><strong>S · Servidor</strong><dl><dt>Siguiente SEQ propio</dt><dd data-counter="nextS">0</dd><dt>Siguiente byte que espera de C</dt><dd data-counter="expectS">0</dd><dt>Bytes propios confirmados por C</dt><dd data-counter="ackedS">0</dd></dl></div></div>
 <p class="sim-caption">Estos contadores describen el estado tras la llegada de cada registro. SYN consume secuencia, pero no cuenta como dato de aplicación. «Confirmados» cambia cuando llega el ACK correspondiente al emisor.</p>
 <div class="sim-transmission" style="--tape-color:#426a62"><h4>Flujo de C → S <small class="client-totals"></small></h4><div class="byte-track"><span class="byte-segment" data-stream="c" data-end="322" style="flex:322">1–322 · GET</span></div><div class="byte-legend">Claro: aún no enviado · Tono suave: recibido pero no reconocido al emisor · Sólido + ✓: reconocido.</div></div>
 <div class="sim-transmission" style="--tape-color:#68588d"><h4>Flujo de S → C <small class="server-totals"></small></h4><div class="byte-track"><span class="byte-segment" data-stream="s" data-end="2920" style="flex:2920">1–2920</span><span class="byte-segment" data-stream="s" data-end="4380" style="flex:1460">2921–4380</span><span class="byte-segment" data-stream="s" data-end="4765" style="flex:385">4381–4765</span></div></div>
 <div class="sim-status" aria-live="polite" aria-atomic="true"><div class="sim-kicker"><span class="tcp-step-label"></span><span class="tcp-arrival"></span></div><h4 class="tcp-title"></h4><p class="tcp-story"></p><span class="sim-equation tcp-equation"></span></div>
 <div class="sim-timeline"><h4>Así se construye el diagrama completo</h4><p class="sim-caption">Cada flecha se añade al llegar el registro. Las futuras filas permanecen vacías; al retroceder se reconstruye el estado anterior.</p><div class="timeline-scroll"><svg class="tcp-history" viewBox="0 0 1000 760" role="img" aria-label="Diagrama TCP que se va construyendo con los once registros"><defs><marker id="tcp-history-c" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8" fill="#426a62"/></marker><marker id="tcp-history-s" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8" fill="#68588d"/></marker></defs><g font-family="system-ui,sans-serif" fill="#202a38"><text x="240" y="35" text-anchor="middle" font-size="14" font-weight="650">Cliente</text><text x="760" y="35" text-anchor="middle" font-size="14" font-weight="650">Servidor</text><path d="M240 49V735M760 49V735" stroke="#b8c6ba" stroke-width="1.5"/>${history}</g></svg></div></div>
 <p class="sim-footprint">La representación utiliza los datos de las mismas 11 filas de la guía; no añade pérdidas, FIN, retransmisiones ni números de captura ilegibles.</p>`;
 const packet=$('.flight-packet',view),rect=$('rect',packet),historyRows=$$('.history-row',view),route=$('.flight-route',view);
 let key='',lastShown=-1;
 return s=>{
  const p=s.target?packets[s.target-1]:null,signature=`${s.target}:${s.shown}:${s.progress===null}`;
  if(signature!==key){key=signature;const snap=snapshots[s.shown],story=tcpStories[s.target];
   $('.tcp-step-label',view).textContent=s.target?`Registro F${s.target} de 11`:'Punto de partida';
   $('.tcp-arrival',view).textContent=s.progress===null?'Estado alcanzado':s.arrived?'Recibido':'En tránsito';
   $('.tcp-title',view).textContent=story[0];$('.tcp-story',view).textContent=story[1];$('.tcp-equation',view).textContent=story[2];
   $$('[data-counter]',view).forEach(el=>{const value=String(snap[el.dataset.counter]);if(el.textContent!==value){el.textContent=value;el.classList.remove('changed');void el.offsetWidth;el.classList.add('changed')}});
   $('.client-totals',view).textContent=`Enviados ${snap.sentC}/322 · confirmados ${snap.ackedC}/322`;
   $('.server-totals',view).textContent=`Enviados ${snap.sentS}/4765 · confirmados ${snap.ackedS}/4765`;
   $$('.byte-segment',view).forEach(el=>{const c=el.dataset.stream==='c',end=Number(el.dataset.end);el.classList.toggle('sent',(c?snap.sentC:snap.sentS)>=end);el.classList.toggle('confirmed',(c?snap.ackedC:snap.ackedS)>=end)});
   historyRows.forEach((row,i)=>{const completed=i<s.shown,current=s.progress!==null&&i===s.target-1;row.classList.toggle('completed',completed);row.classList.toggle('current',current);$('.history-values',row).setAttribute('visibility',completed||current?'visible':'hidden');const line=$('.history-arrow',row);if(completed)line.setAttribute('x2',packets[i].direction.startsWith('C')?'760':'240')});
   if(p){const c=p.direction.startsWith('C');$('.flight-label',view).textContent=`F${p.row} · ${p.label}`;$('.flight-fields',view).textContent=`SEQ ${p.seq} · ACK ${p.ack??'—'} · L ${p.payload_bytes}`;rect.setAttribute('fill',c?'#426a62':'#68588d');route.setAttribute('d',c?'M150 85H850':'M850 85H150')}
  }
  const moving=s.progress!==null&&!s.arrived&&p;
  packet.setAttribute('visibility',moving?'visible':'hidden');$('.flight-idle',view).setAttribute('visibility',moving?'hidden':'visible');
  $('.flight-idle',view).textContent=s.shown===0?'Dos flujos independientes, aún sin datos':s.shown===11?'Respuesta confirmada · no se muestra cierre':`F${s.shown} recibido · estado actualizado`;
  if(moving){const c=p.direction.startsWith('C');packet.setAttribute('transform',`translate(${c?280+440*s.motion:720-440*s.motion},0)`)}
  if(s.progress!==null&&p){const c=p.direction.startsWith('C'),line=$('.history-arrow',historyRows[s.target-1]);line.setAttribute('x2',String(c?240+520*s.motion:760-520*s.motion))}
  if(s.shown!==lastShown){lastShown=s.shown;const box=$('.timeline-scroll',view),svg=$('.tcp-history',view),scale=svg.getBoundingClientRect().height/760;box.scrollTop=Math.max(0,(104+Math.max(0,s.shown-1)*60)*scale-box.clientHeight*.65)}
 };
};}

const colors=['#487d89','#80629b','#426a62','#7c8f49','#b17849','#80629b'];
const ipBits=ip=>ip.split('.').map(v=>Number(v).toString(2).padStart(8,'0')).join('');
function binaryRows(allocation){
 const prefix=Number(allocation.network.split('/')[1]),network=allocation.network.split('/')[0];
 const rows=[['Máscara','1'.repeat(prefix)+'0'.repeat(32-prefix)],['Red',ipBits(network)],['Broadcast',ipBits(allocation.broadcast)]];
 return rows.map(([label,bits])=>`<div class="bit-row"><span class="bit-label">${label}</span><div class="bits" aria-label="${esc(label)}: ${bits}">${[...bits].map((bit,i)=>`<span aria-hidden="true" class="bit${i<prefix?' fixed':''}${i>0&&i%8===0?' octet-start':''}">${bit}</span>`).join('')}</div></div>`).join('');
}

function subnetRenderer(data){return view=>{
 const allocations=data.ipv4.allocations;
 const mapCells=Array.from({length:256},(_,i)=>`<span class="map-cell" data-octet="${i}" tabindex="0" role="img" aria-label="192.168.${i}.0/24, libre">${i}</span>`).join('');
 const lanNodes=allocations.slice(2).map((a,i)=>{const x=[120,350,580,825][i];return `<g class="topology-node" data-node="${i+2}" style="--node-color:${colors[i+2]}"><rect class="node-body" x="${x-37}" y="252" width="74" height="44" rx="9"/><path class="node-icon" d="M${x-23} 269h46m-40 9h6m5 0h6m5 0h6"/><text x="${x}" y="321" text-anchor="middle" font-size="14" font-weight="650" fill="#202a38">${esc(a.name)} · ${fmt(a.hosts)}</text><text class="network-label" x="${x}" y="345" text-anchor="middle" font-size="11">Sin asignar</text></g>`}).join('');
 view.innerHTML=`<div class="sim-stage"><svg class="topology-wide" viewBox="0 0 1000 370" role="img" aria-label="Topología de dos campus con dos enlaces de router y cuatro redes LAN que se asignan paso a paso"><g font-family="system-ui,sans-serif"><g class="topology-node"><rect class="node-body" x="452" y="13" width="76" height="42" rx="10"/><path class="node-icon" d="M466 34h48m-24-12v24m-8-17 8-7 8 7m-16 10 8 7 8-7"/><text x="490" y="75" text-anchor="middle" font-size="13" fill="#202a38">Router principal</text></g>
 <path class="topology-link" data-link="0" style="--node-color:${colors[0]}" d="M452 43L310 135"/><path class="topology-link" data-link="1" style="--node-color:${colors[1]}" d="M528 43L805 135"/>
 <g class="topology-node" data-node="0" style="--node-color:${colors[0]}"><rect class="node-body" x="272" y="135" width="76" height="43" rx="10"/><path class="node-icon" d="M286 156h48m-24-12v24"/><text x="310" y="203" text-anchor="middle" font-size="14" font-weight="650" fill="#202a38">Campus1</text><text class="network-label" x="287" y="103" text-anchor="middle" font-size="11">Enlace sin asignar</text></g>
 <g class="topology-node" data-node="1" style="--node-color:${colors[1]}"><rect class="node-body" x="767" y="135" width="76" height="43" rx="10"/><path class="node-icon" d="M781 156h48m-24-12v24"/><text x="805" y="203" text-anchor="middle" font-size="14" font-weight="650" fill="#202a38">Campus2</text><text class="network-label" x="760" y="103" text-anchor="middle" font-size="11">Enlace sin asignar</text></g>
 <path class="topology-link" data-link="2" style="--node-color:${colors[2]}" d="M285 178L120 252"/><path class="topology-link" data-link="3" style="--node-color:${colors[3]}" d="M310 178L350 252"/><path class="topology-link" data-link="4" style="--node-color:${colors[4]}" d="M335 178L580 252"/><path class="topology-link" data-link="5" style="--node-color:${colors[5]}" d="M805 178L825 252"/>${lanNodes}</g></svg><svg class="topology-portrait" viewBox="0 0 420 555" role="img" aria-label="Topología de dos campus con dos enlaces de router y cuatro redes LAN que se asignan paso a paso"><g font-family="system-ui,sans-serif"><g class="topology-node"><rect class="node-body" x="172" y="10" width="76" height="42" rx="10"/><path class="node-icon" d="M186 31h48m-24-12v24m-8-17 8-7 8 7m-16 10 8 7 8-7"/><text x="210" y="72" text-anchor="middle" font-size="14" fill="#202a38">Router principal</text></g>
 <path class="topology-link" data-link="0" style="--node-color:${colors[0]}" d="M188 45L120 128"/><path class="topology-link" data-link="1" style="--node-color:${colors[1]}" d="M232 45L300 128"/>
 <g class="topology-node" data-node="0" style="--node-color:${colors[0]}"><rect class="node-body" x="82" y="128" width="76" height="43" rx="10"/><path class="node-icon" d="M96 149h48m-24-12v24"/><text x="120" y="196" text-anchor="middle" font-size="15" font-weight="650" fill="#202a38">Campus1</text><text class="network-label" x="90" y="100" text-anchor="middle" font-size="12">Enlace sin asignar</text></g>
 <g class="topology-node" data-node="1" style="--node-color:${colors[1]}"><rect class="node-body" x="262" y="128" width="76" height="43" rx="10"/><path class="node-icon" d="M276 149h48m-24-12v24"/><text x="300" y="196" text-anchor="middle" font-size="15" font-weight="650" fill="#202a38">Campus2</text><text class="network-label" x="245" y="100" text-anchor="middle" font-size="12">Enlace sin asignar</text></g>
 <path class="topology-link" data-link="2" style="--node-color:${colors[2]}" d="M120 171L110 300"/><path class="topology-link" data-link="3" style="--node-color:${colors[3]}" d="M88 171C22 255 22 375 110 430"/><path class="topology-link" data-link="4" style="--node-color:${colors[4]}" d="M300 171L310 300"/><path class="topology-link" data-link="5" style="--node-color:${colors[5]}" d="M332 171C398 255 398 375 310 430"/>
 <g class="topology-node" data-node="2" style="--node-color:${colors[2]}"><rect class="node-body" x="73" y="300" width="74" height="44" rx="9"/><path class="node-icon" d="M87 322h46m-40 9h6m5 0h6m5 0h6"/><text x="110" y="370" text-anchor="middle" font-size="15" font-weight="650" fill="#202a38">${esc(allocations[2].name)} · ${fmt(allocations[2].hosts)}</text><text class="network-label" x="110" y="391" text-anchor="middle" font-size="12">Sin asignar</text></g>
 <g class="topology-node" data-node="3" style="--node-color:${colors[3]}"><rect class="node-body" x="73" y="430" width="74" height="44" rx="9"/><path class="node-icon" d="M87 452h46m-40 9h6m5 0h6m5 0h6"/><text x="110" y="500" text-anchor="middle" font-size="15" font-weight="650" fill="#202a38">${esc(allocations[3].name)} · ${fmt(allocations[3].hosts)}</text><text class="network-label" x="110" y="521" text-anchor="middle" font-size="12">Sin asignar</text></g>
 <g class="topology-node" data-node="4" style="--node-color:${colors[4]}"><rect class="node-body" x="273" y="300" width="74" height="44" rx="9"/><path class="node-icon" d="M287 322h46m-40 9h6m5 0h6m5 0h6"/><text x="310" y="370" text-anchor="middle" font-size="15" font-weight="650" fill="#202a38">${esc(allocations[4].name)} · ${fmt(allocations[4].hosts)}</text><text class="network-label" x="310" y="391" text-anchor="middle" font-size="12">Sin asignar</text></g>
 <g class="topology-node" data-node="5" style="--node-color:${colors[5]}"><rect class="node-body" x="273" y="430" width="74" height="44" rx="9"/><path class="node-icon" d="M287 452h46m-40 9h6m5 0h6m5 0h6"/><text x="310" y="500" text-anchor="middle" font-size="15" font-weight="650" fill="#202a38">${esc(allocations[5].name)} · ${fmt(allocations[5].hosts)}</text><text class="network-label" x="310" y="521" text-anchor="middle" font-size="12">Sin asignar</text></g></g></svg></div>
 <p class="sim-caption">Se colorea una subred cuando se reserva. Es una asignación lógica de direcciones: las líneas animadas no representan paquetes de red.</p>
 <div class="sim-status" aria-live="polite" aria-atomic="true"><div class="sim-kicker"><span class="vlsm-step-label"></span><span class="vlsm-arrival"></span></div><h4 class="vlsm-title"></h4><p class="vlsm-story"></p><span class="sim-equation vlsm-equation"></span></div>
 <div class="allocation-calc"><h4>Por qué se elige ese prefijo</h4><div class="vlsm-calculation"></div></div>
 <div class="pool-panel"><h4>Bloque de enlaces · 172.16.0.0/28</h4><p class="small">16 direcciones. Cada casilla es una dirección completa; dentro de cada /30 se reservan red y broadcast.</p><div class="link-addresses">${Array.from({length:16},(_,i)=>`<span class="address-chip" data-address="${i}">.${i}</span>`).join('')}</div><div class="pool-legend"><span style="--block-color:${colors[0]}"><i></i>Router–Campus1</span><span style="--block-color:${colors[1]}"><i></i>Router–Campus2</span><span style="--block-color:#e8ede4"><i></i>Sin reservar</span></div></div>
 <div class="pool-panel"><h4>Bloque de campus · 192.168.0.0/16</h4><p class="small">Cada casilla es un /24 = 256 direcciones, no 256 hosts útiles. El número es el tercer octeto: casilla 128 = 192.168.128.0–192.168.128.255.</p><div class="address-map" role="group" aria-label="Mapa de los 256 bloques /24 del espacio 192.168.0.0/16">${mapCells}</div><div class="map-scale"><span>192.168.0.0</span><span>192.168.255.255</span></div><div class="map-detail" aria-live="polite">Pasa el cursor o enfoca una casilla para ver a qué rango pertenece.</div><div class="pool-legend">${allocations.slice(2).map((a,i)=>`<span style="--block-color:${colors[i+2]}"><i></i>${esc(a.name)}</span>`).join('')}<span style="--block-color:#f4e3ba"><i></i>Sobrante final</span></div></div>
 <div class="sim-counter-row"><span class="sim-counter">Subredes reservadas<b class="vlsm-count">0 / 6</b></span><span class="sim-counter">Direcciones LAN aún sin reservar<b class="vlsm-free-lan">65.536</b></span><span class="sim-counter">Direcciones de enlaces sin reservar<b class="vlsm-free-links">16</b></span></div>
 <div class="table-wrap"><table class="sim-built-table"><thead><tr><th>Subred</th><th>Red / prefijo</th><th>Broadcast</th><th>Estado</th></tr></thead><tbody>${allocations.map((a,i)=>`<tr data-allocation-row="${i}"><td>${esc(a.name)}</td><td class="live-network">—</td><td class="live-broadcast">—</td><td class="status-cell">Pendiente</td></tr>`).join('')}</tbody></table></div>
 <div class="sim-remainder" hidden><span>Enlaces libres: <b>172.16.0.8/29</b> · 8 direcciones.</span><span>Campus libres: <b>192.168.180.0/22 + 192.168.184.0/21 + 192.168.192.0/18</b></span><span><b>1.024 + 2.048 + 16.384 = 19.456 direcciones</b>, sin solaparse con las LAN.</span></div>
 <p class="sim-footprint">La pintura progresiva solo ayuda a ver el reparto. Una subred se reserva como bloque completo; el resultado final coincide con la tabla de la guía.</p>`;
 const cells=$$('.map-cell',view),chips=$$('.address-chip',view),rows=$$('[data-allocation-row]',view);
 let key='',paintKey='',visibleState=null;
 function mapDescription(cell){const i=Number(cell.dataset.octet);const owner=cell.dataset.owner;return `192.168.${i}.0–192.168.${i}.255: ${owner||'todavía sin reservar'}`}
 for(const cell of cells){cell.addEventListener('mouseenter',()=>{$('.map-detail',view).textContent=mapDescription(cell)});cell.addEventListener('focus',()=>{$('.map-detail',view).textContent=mapDescription(cell)})}
 function ownerForCell(i,count){for(let j=2;j<Math.min(count,6);j++){const a=allocations[j],start=Number(a.network.split('.')[2]),end=Number(a.broadcast.split('.')[2]);if(i>=start&&i<=end)return j}return -1}
 return s=>{
  const count=Math.min(s.shown,6),candidate=s.target>=1&&s.target<=6?s.target-1:-1;
  const a=candidate>=0?allocations[candidate]:null;
  const signature=`${s.target}:${s.shown}:${s.progress===null}`;
  if(signature!==key){key=signature;visibleState=s;
   $('.vlsm-count',view).textContent=`${count} / 6`;
   $('.vlsm-free-lan',view).textContent=fmt(65536-allocations.slice(2,count).reduce((sum,x)=>sum+x.addresses,0));
   $('.vlsm-free-links',view).textContent=String(16-allocations.slice(0,Math.min(count,2)).reduce((sum,x)=>sum+x.addresses,0));
   $('.vlsm-step-label',view).textContent=`Paso ${s.target} de 7`;
   $('.vlsm-arrival',view).textContent=s.progress===null?'Estado alcanzado':s.arrived?'Reservado':'Construyendo';
   if(s.target===0){
    $('.vlsm-title',view).textContent='Dos bloques libres antes de asignar';$('.vlsm-story',view).textContent='Los dos enlaces usan 172.16.0.0/28; las cuatro LAN usan 192.168.0.0/16. No se mezclan los bloques. Primero se ajusta cada tamaño y luego se ocupa un inicio alineado.';$('.vlsm-equation',view).textContent='Enlaces: 16 direcciones · Campus: 65.536 direcciones';$('.vlsm-calculation',view).innerHTML='<p class="small">Al avanzar verás H + 2, la potencia de dos mínima, el prefijo y los bits de red y host.</p>';
   }else if(a){
    const previous=2**(a.host_bits-1)-2;
    $('.vlsm-title',view).textContent=`${a.name} · ${fmt(a.hosts)} equipos → ${a.network}`;
    $('.vlsm-story',view).textContent=candidate<2?'Dos interfaces requieren dos direcciones útiles. Un /30 reserva cuatro direcciones: una de red, dos asignables y una de broadcast. El /29 sería mayor de lo necesario.':`Se reserva el menor bloque que admite ${fmt(a.hosts)} equipos. Se toma el inicio alineado más bajo que no se solape con las LAN anteriores. El bloque termina en ${a.broadcast}.`;
    $('.vlsm-equation',view).textContent=`H + 2 = ${fmt(a.hosts+2)} → 2^${a.host_bits} = ${fmt(a.addresses)} → /${32-a.host_bits}`;
    $('.vlsm-calculation',view).innerHTML=`<div class="power-pair"><div class="power-card fail">Con un bit menos de host<b>2^${a.host_bits-1} − 2 = ${fmt(previous)}</b>No caben ${fmt(a.hosts)} equipos.</div><div class="power-card">Con ${a.host_bits} bits de host<b>2^${a.host_bits} − 2 = ${fmt(a.capacity)}</b>Sí caben. Prefijo /${32-a.host_bits}.</div></div><p class="small">${esc(a.network)} · máscara ${esc(a.netmask)} · broadcast ${esc(a.broadcast)}</p>${binaryRows(a)}<div class="bit-role-legend"><span>${32-a.host_bits} bits de red fijos</span><span>${a.host_bits} bits de host</span></div>`;
   }else{
    $('.vlsm-title',view).textContent='Ahora se ve exactamente lo que sobra';$('.vlsm-story',view).textContent='Las seis subredes ya están reservadas. El amarillo marca direcciones fuera de los bloques asignados, no simplemente equipos que aún no estén usando su IP. El resto del /16 necesita tres prefijos CIDR alineados.';$('.vlsm-equation',view).textContent='65.536 − (32.768 + 8.192 + 4.096 + 1.024) = 19.456';$('.vlsm-calculation',view).innerHTML='<p class="small">Los sobrantes de campus cubren terceros octetos 180–183 (/22), 184–191 (/21) y 192–255 (/18). En el bloque de enlaces quedan .8–.15 (/29).</p>';
   }
   $$('[data-node]',view).forEach(node=>{const i=Number(node.dataset.node),assigned=i<count,pending=s.progress!==null&&!s.arrived&&i===candidate;node.classList.toggle('assigned',assigned);node.classList.toggle('pending',pending);$('.network-label',node).textContent=assigned?allocations[i].network:pending?'Reservando '+allocations[i].network:'Sin asignar'});
   $$('[data-link]',view).forEach(line=>{const i=Number(line.dataset.link);line.classList.toggle('assigned',i<count);line.classList.toggle('pending',s.progress!==null&&!s.arrived&&i===candidate)});
   rows.forEach((row,i)=>{const assigned=i<count,pending=s.progress!==null&&!s.arrived&&i===candidate;row.classList.toggle('allocated',assigned);row.classList.toggle('candidate',pending);$('.live-network',row).textContent=assigned?allocations[i].network:'—';$('.live-broadcast',row).textContent=assigned?allocations[i].broadcast:'—';$('.status-cell',row).textContent=assigned?'✓ Reservada':pending?'En construcción':'Pendiente'});
   $('.sim-remainder',view).hidden=s.shown<7;
  }
  const progress=s.progress===null?1:s.motion;
  const pendingCount=a&&s.progress!==null&&!s.arrived?Math.floor((candidate<2?4:a.addresses/256)*progress):0;
  const nextPaint=`${s.shown}:${candidate}:${pendingCount}:${s.progress===null}`;
  if(nextPaint!==paintKey){paintKey=nextPaint;
   chips.forEach((el,i)=>{const owner=i<4?0:i<8?1:-1,assigned=owner>=0&&owner<count,pending=!assigned&&candidate===owner&&owner>=0&&i%4<pendingCount,free=s.shown===7&&i>=8;el.classList.toggle('assigned',assigned);el.classList.toggle('pending',pending);el.classList.toggle('free-final',free);el.style.setProperty('--block-color',owner>=0?colors[owner]:'#e8ede4');el.title=`172.16.0.${i}: ${assigned?allocations[owner].name:pending?'en reserva':'libre'}`});
   cells.forEach((el,i)=>{const owner=ownerForCell(i,count),start=a?Number(a.network.split('.')[2]):0,end=a?Number(a.broadcast.split('.')[2]):-1,pending=owner<0&&candidate>=2&&i>=start&&i<=end&&i-start<pendingCount,free=s.shown===7&&owner<0;el.classList.toggle('assigned',owner>=0);el.classList.toggle('pending',pending);el.classList.toggle('free-final',free);const colorIndex=owner>=0?owner:pending?candidate:-1;el.style.setProperty('--block-color',colorIndex>=0?colors[colorIndex]:'#e8ede4');el.dataset.owner=owner>=0?`${allocations[owner].name} · ${allocations[owner].network}`:pending?`reservando para ${a.name}`:free?'sobrante final':'todavía sin reservar';el.title=mapDescription(el);el.setAttribute('aria-label',el.title)});
   const focused=document.activeElement;if(focused&&focused.classList.contains('map-cell')&&view.contains(focused))$('.map-detail',view).textContent=mapDescription(focused);
  }
 };
};}

async function init(){
 const mounts=$$('[data-simulation]');if(!mounts.length)return;
 try{
  const response=await fetch('soluciones.json',{cache:'no-cache'});if(!response.ok)throw Error('Datos no disponibles');
  const data=await response.json();if(data.tcp.packets.length!==11||data.ipv4.allocations.length!==6)throw Error('Datos inesperados');
  makePlayer($('[data-simulation="tcp"]'),{total:11,duration:3200,label:'TCP',render:tcpRenderer(data)});
  makePlayer($('[data-simulation="vlsm"]'),{total:7,duration:4200,label:'subnetting',render:subnetRenderer(data)});
 }catch(error){
  mounts.forEach(root=>{root.innerHTML='<p class="sim-loading">No se han podido cargar las animaciones. Recarga la página; las tablas y la guía completa siguen disponibles más abajo.</p>'});
  console.error('Animaciones de Redes:',error);
 }
}
init();
})();
