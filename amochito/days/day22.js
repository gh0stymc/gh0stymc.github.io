const SLIDES = [
  {
    type: 'image',
    src: 'assets/images/dia22-cielo.jpg',
    alt: 'Nosotros sonriendo bajo el cielo',
    caption: 'Contigo hasta el cielo.'
  },
  {
    type: 'image',
    src: 'assets/images/dia22-calle.jpg',
    alt: 'Nosotros sonriendo juntos en la calle',
    caption: 'Mi persona favorita en cualquier sitio.'
  },
  {
    type: 'video',
    src: 'assets/videos/dia22-balcon.mp4',
    alt: 'Bailando juntos en el balcón al atardecer',
    caption: 'Nuestro balcón al atardecer.'
  },
  {
    type: 'image',
    src: 'assets/images/dia22-tonterias.jpg',
    alt: 'Nosotros haciendo una tontería',
    caption: 'Las tonterías que solo tienen sentido contigo.'
  },
  {
    type: 'video',
    src: 'assets/videos/dia22-espejo.mp4',
    alt: 'Haciéndonos fotos y caras frente al espejo',
    caption: 'Y los planes más tontos en casa.'
  },
  {
    type: 'video',
    src: 'assets/videos/dia22-salon.mp4',
    alt: 'Bailando juntos en el salón',
    caption: 'Bailando contigo, sin que importe el resto.'
  }
];

// Canción completa embebida desde el visualizer oficial de YouTube.
const SONG = {
  videoId: '3saw7VbTe_w',
  title: 'COLOREAME · La Pantera',
  url: 'https://www.youtube.com/watch?v=3saw7VbTe_w'
};

const SLIDE_MS = 9000;
const FINAL_TEXT = 'Gracias por existir y ser parte de mi vida, feliz cumple';

let activeCleanup = null;
let youtubeApiPromise = null;

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);

  if (!youtubeApiPromise) {
    youtubeApiPromise = new Promise((resolve, reject) => {
      const previousReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previousReady?.();
        resolve(window.YT);
      };

      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.addEventListener('error', () => {
        script.remove();
        youtubeApiPromise = null;
        reject(new Error('No se ha podido cargar YouTube'));
      });
      document.head.append(script);
    });
  }

  return youtubeApiPromise;
}

export default {
  title: 'Feliz cumple, miniña',
  render(root) {
    activeCleanup?.();

    const controller = new AbortController();
    const dialog = root.closest('dialog');
    dialog?.classList.add('birthday-dialog');

    const slidesHtml = SLIDES.map((slide, index) => {
      const media = slide.type === 'video'
        ? `<video class="birthday-video" src="${slide.src}" muted playsinline preload="metadata" aria-label="${slide.alt}" tabindex="-1"></video>`
        : `<img src="${slide.src}" alt="${slide.alt}" decoding="async">`;

      return `
      <figure class="birthday-slide birthday-slide--${slide.type}${index === 0 ? ' is-active' : ''}" data-index="${index}" aria-hidden="${index === 0 ? 'false' : 'true'}">
        ${media}
      </figure>`;
    }).join('');

    const dotsHtml = SLIDES.map((_, index) => (
      `<span class="${index === 0 ? 'is-active' : ''}" aria-hidden="true"></span>`
    )).join('');

    const isIpLocal = ['127.0.0.1', '[::1]', '0.0.0.0'].includes(location.hostname);
    const localhostHref = `${location.protocol}//localhost${location.port ? `:${location.port}` : ''}${location.pathname}${location.search}${location.hash}`.replaceAll('"', '%22');
    const audioNoteHtml = isIpLocal
      ? `YouTube no deja reproducir la canción desde <strong>${location.hostname}</strong>. <a href="${localhostHref}">Ábrela en localhost ↗</a> o <a href="${SONG.url}" target="_blank" rel="noopener noreferrer">escúchala en YouTube ↗</a>`
      : `La canción no ha podido sonar. <a href="${SONG.url}" target="_blank" rel="noopener noreferrer">Escúchala en YouTube ↗</a>`;

    root.innerHTML = `<section class="birthday-day">
      <div class="birthday-intro">
        <span class="eyebrow">22 DE DICIEMBRE · TU DÍA</span>
        <div class="birthday-heart" aria-hidden="true">♡</div>
        <h2>Hoy es tu cumple</h2>
        <p>He guardado unos recuerdos para ti. Dale al play y quédate conmigo un momento.</p>
        <button class="action birthday-start" type="button">♫ Empezar</button>
        <small class="birthday-song">${SONG.title}</small>
      </div>
      <div class="birthday-show" hidden>
        <div class="birthday-frame">
          <div class="birthday-slides">${slidesHtml}</div>
          <p class="birthday-caption" aria-live="polite">${SLIDES[0].caption}</p>
        </div>
        <div class="birthday-dots" aria-hidden="true">${dotsHtml}</div>
      </div>
      <div class="birthday-final" hidden>
        <span class="eyebrow">FELIZ CUMPLEAÑOS</span>
        <div class="birthday-final-heart" aria-hidden="true">♡</div>
        <p class="birthday-final-text" tabindex="-1">${FINAL_TEXT.replace(' feliz cumple', ' <span>feliz cumple</span>')}</p>
        <button class="birthday-replay" type="button">Volver a verlo</button>
      </div>
      <p class="birthday-audio-note" hidden>${audioNoteHtml}</p>
      <div class="birthday-player" aria-hidden="true"></div>
    </section>`;

    const intro = root.querySelector('.birthday-intro');
    const show = root.querySelector('.birthday-show');
    const final = root.querySelector('.birthday-final');
    const finalText = root.querySelector('.birthday-final-text');
    const startButton = root.querySelector('.birthday-start');
    const replayButton = root.querySelector('.birthday-replay');
    const audioNote = root.querySelector('.birthday-audio-note');
    const caption = root.querySelector('.birthday-caption');
    const slides = [...root.querySelectorAll('.birthday-slide')];
    const dots = [...root.querySelectorAll('.birthday-dots span')];
    const videos = [...root.querySelectorAll('.birthday-video')];
    const playerHost = root.querySelector('.birthday-player');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let timer = 0;
    let videoController = null;
    let started = false;
    let disposed = false;
    let activeIndex = -1;
    let ytPlayer = null;
    let ytReady = false;
    let ytFailed = false;
    let ytApiRequested = false;

    function stopTimer() {
      clearTimeout(timer);
      timer = 0;
    }

    function clearVideoListeners() {
      videoController?.abort();
      videoController = null;
    }

    function showAudioNote() {
      if (!disposed) audioNote.hidden = false;
    }

    function destroyPlayer() {
      const player = ytPlayer;
      ytPlayer = null;
      ytReady = false;
      if (player) {
        try { player.destroy?.(); } catch {}
      }
      playerHost.replaceChildren();
    }

    function cleanup() {
      if (disposed) return;
      disposed = true;
      controller.abort();
      stopTimer();
      clearVideoListeners();
      videos.forEach((video) => {
        try {
          video.pause();
          video.removeAttribute('src');
          video.load();
        } catch {}
      });
      destroyPlayer();
      dialog?.classList.remove('birthday-dialog');
      if (activeCleanup === cleanup) activeCleanup = null;
    }
    activeCleanup = cleanup;
    dialog?.addEventListener('close', cleanup, { once: true, signal: controller.signal });

    function setupSong() {
      if (disposed || ytApiRequested) return;
      ytApiRequested = true;

      loadYouTubeApi().then((YT) => {
        if (disposed) return;

        const mount = document.createElement('div');
        playerHost.replaceChildren(mount);

        ytPlayer = new YT.Player(mount, {
          width: '320',
          height: '180',
          videoId: SONG.videoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3
          },
          events: {
            onReady(event) {
              if (disposed) {
                try { event.target.destroy?.(); } catch {}
                return;
              }
              ytReady = true;
              try { event.target.setVolume(80); } catch {}
              if (started) {
                try { event.target.playVideo(); } catch { showAudioNote(); }
              }
            },
            onStateChange(event) {
              if (disposed) return;
              if (event.data === YT.PlayerState.PLAYING) audioNote.hidden = true;
            },
            onError() {
              if (disposed) return;
              ytFailed = true;
              if (started) showAudioNote();
            }
          }
        });
      }).catch(() => {
        ytFailed = true;
        if (started) showAudioNote();
      });
    }

    function startSong() {
      if (ytFailed) {
        showAudioNote();
        return;
      }
      if (!ytReady || !ytPlayer) return;
      try {
        ytPlayer.playVideo();
      } catch {
        ytFailed = true;
        showAudioNote();
      }
    }

    function nextSlide(index) {
      if (disposed) return;
      if (index < SLIDES.length - 1) showSlide(index + 1);
      else showFinal();
    }

    function showSlide(index) {
      if (disposed) return;
      stopTimer();
      clearVideoListeners();
      activeIndex = index;

      slides.forEach((slideEl, slideIndex) => {
        const active = slideIndex === index;
        slideEl.classList.toggle('is-active', active);
        slideEl.setAttribute('aria-hidden', active ? 'false' : 'true');
        if (!active && SLIDES[slideIndex].type === 'video') {
          const video = slideEl.querySelector('video');
          try {
            video.pause();
            video.currentTime = 0;
          } catch {}
        }
      });
      dots.forEach((dot, dotIndex) => dot.classList.toggle('is-active', dotIndex === index));
      caption.textContent = SLIDES[index].caption;

      const slide = SLIDES[index];
      if (slide.type !== 'video') {
        timer = setTimeout(() => nextSlide(index), SLIDE_MS);
        return;
      }

      const video = slides[index].querySelector('video');
      const slideController = new AbortController();
      videoController = slideController;
      const signal = slideController.signal;

      const advance = () => {
        if (!disposed && activeIndex === index) nextSlide(index);
      };

      const scheduleFallback = (milliseconds) => {
        stopTimer();
        timer = setTimeout(advance, milliseconds);
      };

      const scheduleForDuration = () => {
        if (disposed || activeIndex !== index) return;
        const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
        if (duration) scheduleFallback(Math.max(4000, duration * 1000 + 1500));
      };

      video.addEventListener('ended', advance, { signal });
      if (video.readyState >= 1) {
        scheduleForDuration();
      } else {
        scheduleFallback(9000);
        video.addEventListener('loadedmetadata', scheduleForDuration, { once: true, signal });
      }

      video.muted = true;
      try { video.currentTime = 0; } catch {}
      video.play().catch(() => {
        if (!disposed && activeIndex === index) scheduleFallback(4000);
      });
    }

    function showFinal() {
      if (disposed) return;
      stopTimer();
      clearVideoListeners();
      activeIndex = -1;
      videos.forEach((video) => {
        try { video.pause(); } catch {}
      });
      show.hidden = true;
      final.hidden = false;
      requestAnimationFrame(() => {
        final.classList.add('is-visible');
        finalText.focus?.({ preventScroll: true });
        finalText.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'nearest'
        });
      });
    }

    function start() {
      if (started || disposed) return;
      started = true;
      intro.hidden = true;
      show.hidden = false;
      showSlide(0);
      startSong();
    }

    function replay() {
      if (disposed) return;
      final.hidden = true;
      final.classList.remove('is-visible');
      show.hidden = false;
      if (!ytFailed && ytReady && ytPlayer) {
        try {
          ytPlayer.seekTo(0, true);
          ytPlayer.playVideo();
          audioNote.hidden = true;
        } catch {
          showAudioNote();
        }
      } else if (!ytFailed) {
        startSong();
      }
      showSlide(0);
    }

    startButton.addEventListener('click', start, { signal: controller.signal });
    replayButton.addEventListener('click', replay, { signal: controller.signal });
    setupSong();
  }
};
