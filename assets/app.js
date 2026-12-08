(() => {
  const showreel = document.getElementById('showreel');
  const showreelPlay = document.getElementById('showreel-play');
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
  const groups = {
    vertical: document.querySelector('[data-group="vertical"]'),
    widescreen: document.querySelector('[data-group="widescreen"]'),
  };
  const cards = Array.from(document.querySelectorAll('.card[data-video]'));

  const modal = document.getElementById('video-modal');
  const modalStage = document.getElementById('modal-stage');
  const modalVideo = document.getElementById('modal-video');
  const modalTitle = document.getElementById('modal-title');
  const modalTag = document.getElementById('modal-tag');
  const modalCounter = document.getElementById('modal-counter');
  const modalClose = document.getElementById('modal-close');
  const modalPrev = document.getElementById('modal-prev');
  const modalNext = document.getElementById('modal-next');

  let activeCards = cards;
  let activeIndex = 0;
  let lastTrigger = null;

  const pauseShowreel = () => {
    const srVideo = showreel && showreel.querySelector('video');
    if (srVideo && !srVideo.paused) srVideo.pause();
  };

  if (showreel && showreelPlay) {
    showreelPlay.addEventListener('click', () => {
      if (showreel.classList.contains('is-playing')) return;
      const v = document.createElement('video');
      v.className = 'showreel__video';
      v.src = 'media/videos/showreel_30s.mp4';
      v.poster = 'media/posters/showreel-hero.jpg';
      v.controls = true;
      v.autoplay = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.setAttribute('aria-label', 'Showreel ລວມຜົນງານ Drop Media');
      showreel.classList.add('is-playing');
      showreel.appendChild(v);
      v.play().catch(() => {});
      v.focus();
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (groups.vertical) {
        groups.vertical.hidden = target === 'widescreen';
      }
      if (groups.widescreen) {
        groups.widescreen.hidden = target === 'vertical';
      }
    });
  });

  const getVisibleCards = () =>
    cards.filter((card) => {
      const group = card.closest('[data-group]');
      return !group || !group.hidden;
    });

  const loadModalItem = (index) => {
    if (!activeCards.length) return;
    activeIndex = (index + activeCards.length) % activeCards.length;
    const card = activeCards[activeIndex];

    modalStage.dataset.aspect = card.dataset.aspect || '16:9';
    modalTitle.textContent = card.dataset.title || '';
    modalTag.textContent = card.dataset.tag || '';
    modalCounter.textContent = `${activeIndex + 1} / ${activeCards.length}`;

    modalVideo.pause();
    modalVideo.poster = card.dataset.poster || '';
    modalVideo.src = card.dataset.video || '';
    modalVideo.load();
    modalVideo.play().catch(() => {});
  };

  const openModal = (card) => {
    pauseShowreel();
    lastTrigger = card;
    activeCards = getVisibleCards();
    const idx = activeCards.indexOf(card);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    loadModalItem(idx >= 0 ? idx : 0);
    modalClose.focus();
  };

  const closeModal = () => {
    if (modal.hidden) return;
    modalVideo.pause();
    modalVideo.removeAttribute('src');
    modalVideo.removeAttribute('poster');
    modalVideo.load();
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  };

  cards.forEach((card) => {
    card.addEventListener('click', () => openModal(card));
  });

  modalClose.addEventListener('click', closeModal);
  modalPrev.addEventListener('click', () => loadModalItem(activeIndex - 1));
  modalNext.addEventListener('click', () => loadModalItem(activeIndex + 1));

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      loadModalItem(activeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      loadModalItem(activeIndex + 1);
    }
  });
})();
