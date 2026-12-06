const skyMap = 'assets/sky/madrid-2024-11-23.svg';
const daytimePhoto = 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhvnN6WzxwSqOHSYs-8bcDD8UB5g8oiMB4ynh2GrKRRfOLqrTVn_8JrI36lFOS12LaG1WtcZOgPVaK3KiOfsyRmVU89-xWN_xS4IX-XE7WDtZnCwklvNpttIBj879c9cta7j6WxCOkk2Gm4ABGEe-diK5OHmRhLVKwE5oo1nG72cGC0zFcD-d7JLEW6JXI/s800/118987265Master.jpg';
const photoSource = 'https://amsenderismo.blogspot.com/2025/02/ruta-65.html';

export default {
  title: 'El cielo de aquel día',
  render(root) {
    root.innerHTML = `
      <div class="center">
        <small>6 DE DICIEMBRE</small>
        <h2>El cielo de aquel día ✧</h2>
        <p><time datetime="2024-11-23T19:00:00+01:00">23 de noviembre de 2024 · 19:00</time> · Madrid</p>
        <figure class="sky-map">
          <a href="${skyMap}" target="_blank" rel="noopener" aria-label="Abrir el mapa del cielo a tamaño completo">
            <img src="${skyMap}" width="600" height="600" alt="Mapa del cielo sobre Madrid: Venus al suroeste, Saturno al sur-sureste y Júpiter cerca del horizonte este-noreste.">
          </a>
          <figcaption>Toca el mapa para ampliarlo. El centro es lo que teníamos justo encima; el borde es el horizonte.</figcaption>
        </figure>
        <figure class="sky-map">
          <img src="${daytimePhoto}" width="800" height="450" referrerpolicy="no-referrer" alt="Cielo nublado sobre el lago de la Casa de Campo, con Madrid al fondo.">
          <figcaption>La Casa de Campo antes de anochecer · 23 de noviembre de 2024. Foto de <a href="${photoSource}" target="_blank" rel="noopener noreferrer">AM Senderismo</a>.</figcaption>
        </figure>
        <p class="dedication">Así estaba el cielo el día que empezó lo nuestro. Me gusta poder volver a mirarlo contigo, amochito ♡</p>
      </div>`;
  }
};
