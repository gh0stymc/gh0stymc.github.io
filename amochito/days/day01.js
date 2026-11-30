export default {title:'Una carta para ti',render(root){root.innerHTML=`<div class="center"><small>1 DE DICIEMBRE</small><h2>Una carta para ti</h2><button class="envelope" aria-label="Abrir sobre"><span>♡</span></button><p>Pulsa el sobre para abrirlo</p></div>`;root.querySelector('button').onclick=()=>{root.innerHTML=`<div class="center"><h2>Para ti ♡</h2><div class="letter">Hola amochito, al final si que me he animado a hacerte este calendario de adviento, asi disfrutas todo el mes de diciembre sin saber si va a salir una invitacion a una cena romantica, una foto sorpresa y 500€

Espero que te guste, lo hice pensando en ti jsjsjsj

Un besito miniña, te quiero muchisisisisismo

PD: este primer dia te doy un vale para hacerme las cejas ;)</div><div class="ticket"><small>VALE Nº 001 · ♡</small><strong>Vale por hacerme las cejas</strong>Canjeable cuando estemos juntos.<br>Sin fecha de caducidad · 1 uso</div></div>`}}};
