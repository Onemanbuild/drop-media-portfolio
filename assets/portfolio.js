/* Inline portfolio video player for Drop Media
   Swaps a tile poster to a native HTML5 <video> with controls on click, pauses any other
   active film on the page so audio never overlaps, and restores hero controls when needed. */
(() => {
  const pauseOthers = (current) => {
    document.querySelectorAll('video').forEach((v) => {
      if (v !== current && !v.paused) v.pause();
    });
  };

  const mountVideo = (box) => {
    if (!box || box.classList.contains('is-playing')) return;
    const src = box.dataset.videoSrc;
    if (!src) return;
    const posterImg = box.querySelector('img');
    const poster = posterImg ? (posterImg.currentSrc || posterImg.src) : '';
    const v = document.createElement('video');
    v.className = 'film-video';
    v.src = src;
    if (poster) v.poster = poster;
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    v.preload = 'metadata';
    v.setAttribute('aria-label', box.dataset.videoTitle || 'Portfolio video');
    v.addEventListener('play', () => pauseOthers(v));
    box.classList.add('is-playing');
    box.innerHTML = '';
    box.appendChild(v);
    pauseOthers(v);
    v.focus();
  };

  document.addEventListener('click', (e) => {
    const playBtn = e.target.closest('.film-play');
    if (playBtn) {
      e.preventDefault();
      mountVideo(playBtn.closest('[data-video-src]'));
      return;
    }
    const mediaBox = e.target.closest('[data-video-src]');
    if (mediaBox && !mediaBox.classList.contains('is-playing')) {
      e.preventDefault();
      mountVideo(mediaBox);
      return;
    }
    const trigger = e.target.closest('[data-play-trigger]');
    if (trigger) {
      const tile = trigger.closest('.tile');
      const box = tile && tile.querySelector('[data-video-src]');
      if (box) {
        e.preventDefault();
        mountVideo(box);
      }
    }
  });

  // Pause tile videos when the hero showreel begins playing
  document.addEventListener('play', (e) => {
    if (e.target && e.target.tagName === 'VIDEO') pauseOthers(e.target);
  }, true);
})();
