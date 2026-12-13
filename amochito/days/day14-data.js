// Preguntas del día 14. Cada respuesta: [puntos, texto que se muestra, formas de escribirla...]
// Basta con una palabra clave. Un * admite cualquier final: 'pase*' vale para paseo y pasear.
// Puntos: 10 común · 40 raro · 70 épico · 100 one in a lovellion
export const QUESTIONS = [
  { title: 'Un sitio donde hayamos estado juntos', answers: [
    [10, 'Casa de Arturo', 'casa de arturo', 'casa arturo', 'arturo'],
    [10, 'La universidad', 'universidad', 'uni', 'facultad', 'campus', 'universi*'],
    [40, 'El cine', 'cine', 'cines'],
    [40, 'Casa de Irene', 'casa de irene', 'casa irene', 'irene'],
    [40, 'El Retiro', 'retiro', 'parque del retiro'],
    [70, 'Alcalá 54', 'alcala 54', 'calle alcala', 'alcala', 'calle alcala 54'],
    [70, 'Piedralaves', 'piedralaves'],
    [100, 'Denia', 'denia']
  ] },
  { title: 'Vídeos, pelis o series que hayamos visto juntos', answers: [
    [10, 'Joelus', 'joelus', 'reto fitness', 'markinos', 'traicion de markinos', 'reto de pierna', 'palisthenic destroyer', 'camino a competir', 'recorteverso', 'joel*', 'recorte*'],
    [10, 'La isla de las tentaciones', 'isla de las tentaciones', 'la isla', 'isla', 'tentaciones', 'tentacion*'],
    [40, 'Kappah', 'kappah', 'kappa', 'evita camila', 'don pollo', 'mucho drip', 'tengo mucho drip', 'evita', 'camila', 'pollo', 'drip'],
    [40, 'Ibai', 'ibai', 'casa de ibai', 'messi', 'velada', 'velada del ano', 'charlando tranquilamente', 'mundial de globos', 'globos', 'marbella vice', 'mrbeast', 'gimnasio de lujo', 'movil mas viejo', 'producto caro', 'globo*', 'marbella', 'iphone', 'gimnasio'],
    [70, 'El verano en que me enamoré', 'el verano en que me enamore', 'el verano en el que me enamore', 'verano en que me enamore', 'verano que me enamore', 'verano', 'enamor*'],
    [70, 'A dos metros de ti', 'a dos metros de ti', 'dos metros de ti', '2 metros de ti', 'a 2 metros de ti', 'metros'],
    [70, 'Spiderman', 'spiderman', 'spider man', 'spider*'],
    [100, 'Unstable', 'unstable', 'unstable smp', 'unstable universe', 'wemmbu', 'parrot', 'spoke', 'flamefrags',
      'destroy the unstable smp', 'button destroys the world', 'boton', 'illegal vault', 'duped items', 'greatest secret', 'impossible to catch', 'secure prison', 'proton', 'first war', 'doomsday', 'unstab*', 'prison', 'vault', 'minecraft']
  ] },
  { title: 'Algo que hemos hecho cuando nos hemos visto', answers: [
    [10, 'Mimitos', 'mimitos', 'mimos', 'mim*'],
    [10, 'Besitos', 'besitos', 'besos', 'besarnos', 'besar', 'beso*', 'besit*', 'besa*'],
    [10, 'Abracitos', 'abracitos', 'abrazos', 'abrazarnos', 'abrazar', 'abra*'],
    [40, 'Dormir la siesta', 'siesta', 'dormir', 'dormir la siesta', 'siest*', 'dorm*', 'durm*'],
    [40, 'Ver vídeos', 'ver videos', 'videos', 'ver youtube', 'video*', 'youtube'],
    [70, 'Salir a dar un paseo', 'paseo', 'pasear', 'dar un paseo', 'dar una vuelta', 'pase*', 'vuelta', 'caminar'],
    [70, 'Que tú me des mimitos a mí', 'darte mimitos', 'darte mimos', 'mimitos a ti', 'mimos a ti', 'te doy mimitos', 'te doy mimos', 'yo te doy mimitos', 'hacerte mimitos', 'hacerte mimos', 'darte mim*', 'doy mim*', 'dar mim*', 'hacerte mim*', 'hago mim*', 'haga mim*', 'hagas mim*', 'des mim*', 'mim* ti', 'mim* para ti', 'tu me des'],
    [100, 'Salir a cenar', 'cenar', 'cena', 'salir a cenar', 'ir a cenar', 'cena*']
  ] },
  { title: 'Algo que siempre llevo encima', answers: [
    [10, 'La cartera', 'cartera', 'billetera'],
    [10, 'Las llaves', 'llaves', 'llave*'],
    [10, 'El móvil', 'movil', 'telefono', 'iphone', 'celular'],
    [40, 'La mochila', 'mochila', 'bolso'],
    [40, 'Agua', 'agua', 'botella de agua', 'botella'],
    [70, 'El portátil', 'portatil', 'ordenador', 'pc', 'compu*'],
    [70, 'La toalla del gym', 'toalla', 'toalla del gym', 'toalla del gimnasio', 'gym', 'gimnasio'],
    [100, 'El cargador del móvil', 'cargador', 'cargador del movil', 'cargador de movil', 'cargador del telefono', 'carga*']
  ] },
  { title: 'Algo que quiero hacer contigo en el futuro', answers: [
    [10, 'Casarnos', 'casarnos', 'casarme', 'casarse', 'casar', 'boda', 'casar*', 'casam*', 'matrimonio'],
    [10, 'Tener hijos', 'tener hijos', 'hijos', 'tener ninos', 'ser padres', 'hijo*', 'nino*', 'bebe*'],
    [40, 'Vivir juntos', 'vivir juntos', 'vivir contigo', 'irnos a vivir', 'convivir', 'vivi*', 'convivi*'],
    [40, 'Llegar a viejitos', 'viejitos', 'llegar a viejitos', 'envejecer', 'hacernos viejitos', 'ser abuelos', 'viej*', 'envejec*', 'abuel*', 'ancian*'],
    [70, 'Tocatimbres', 'tocatimbres', 'toca timbres', 'tocar timbres', 'timbre*', 'tocatimbre*'],
    [70, 'El amor', 'el amor', 'hacer el amor', 'amor'],
    [100, 'Vestir a nuestros hijos de Spiderman', 'vestir hijos spiderman', 'hijos spiderman', 'disfrazar hijos spiderman', 'vestir ninos spiderman', 'disfrazar ninos spiderman', 'hijos vestidos spiderman', 'spider*']
  ] }
];
