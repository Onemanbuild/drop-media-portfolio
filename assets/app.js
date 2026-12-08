(() => {
  const showreel = document.getElementById('showreel');
  const showreelPlay = document.getElementById('showreel-play');
  const showreelBadge = showreel ? showreel.querySelector('.showreel__badge') : null;
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
  const groups = Array.from(document.querySelectorAll('[data-group]'));
  const srVideoSrc = (showreel && showreel.dataset.video) || 'media/videos/drop-media-workflow.mp4';
  const srPosterSrc = (showreel && showreel.dataset.poster) || 'media/posters/workflow-hero.jpg';
  const srLabel = (showreel && showreel.dataset.label) || 'ຂັ້ນຕອນການຜະລິດ Drop Media';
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

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let activeCards = cards;
  let activeIndex = 0;
  let lastTrigger = null;

  /* ---- Smart Single-Active Preview Engine ---- */
  let previewCard = null;
  let previewVideo = null;
  let previewTimer = null;

  let srPreviewVideo = null;
  let srPreviewTimer = null;
  let srProgressFill = null;
  const srDefaultLabel = showreelBadge ? showreelBadge.textContent : '';

  const ensureCardChrome = (card) => {
    const thumb = card.querySelector('.card__thumb');
    if (!thumb) return null;
    if (!thumb.querySelector('.card__live')) {
      const live = document.createElement('span');
      live.className = 'card__live';
      live.setAttribute('aria-hidden', 'true');
      live.innerHTML = '<span class="card__live-dot"></span><span>ກົດເພື່ອເປີດສຽງ</span>';
      thumb.appendChild(live);
    }
    let fill = thumb.querySelector('.card__progress-fill');
    if (!fill) {
      const bar = document.createElement('span');
      bar.className = 'card__progress';
      bar.setAttribute('aria-hidden', 'true');
      fill = document.createElement('span');
      fill.className = 'card__progress-fill';
      bar.appendChild(fill);
      thumb.appendChild(bar);
    }
    return { thumb, fill };
  };

  const stopCardPreview = () => {
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }
    if (previewVideo) {
      previewVideo.pause();
      previewVideo.removeAttribute('src');
      previewVideo.load();
      previewVideo.remove();
      previewVideo = null;
    }
    if (previewCard) {
      previewCard.classList.remove('is-previewing');
      const fill = previewCard.querySelector('.card__progress-fill');
      if (fill) fill.style.width = '0%';
      previewCard = null;
    }
  };

  const startCardPreview = (card) => {
    if (!card || !modal.hidden) return;
    const group = card.closest('[data-group]');
    if (group && group.hidden) return;
    if (previewCard === card && previewVideo) return;

    stopShowreelPreview();
    stopCardPreview();

    const chrome = ensureCardChrome(card);
    if (!chrome) return;

    const v = document.createElement('video');
    v.className = 'card__video';
    v.src = card.dataset.video || '';
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.setAttribute('aria-hidden', 'true');

    v.addEventListener('playing', () => {
      if (previewVideo === v) {
        card.classList.add('is-previewing');
      }
    });

    v.addEventListener('timeupdate', () => {
      if (previewVideo === v && v.duration && Number.isFinite(v.duration)) {
        const pct = Math.min(100, (v.currentTime / v.duration) * 100);
        chrome.fill.style.width = `${pct.toFixed(1)}%`;
      }
    });

    previewCard = card;
    previewVideo = v;
    chrome.thumb.appendChild(v);
    v.play().catch(() => {});
  };

  const stopShowreelPreview = () => {
    if (srPreviewTimer) {
      clearTimeout(srPreviewTimer);
      srPreviewTimer = null;
    }
    if (srPreviewVideo) {
      srPreviewVideo.pause();
      srPreviewVideo.removeAttribute('src');
      srPreviewVideo.load();
      srPreviewVideo.remove();
      srPreviewVideo = null;
    }
    if (showreel) {
      showreel.classList.remove('is-previewing');
    }
    if (srProgressFill) {
      srProgressFill.style.width = '0%';
    }
    if (showreelBadge && srDefaultLabel) {
      showreelBadge.textContent = srDefaultLabel;
    }
  };

  const startShowreelPreview = () => {
    if (!showreel || showreel.classList.contains('is-playing') || !modal.hidden) return;
    if (srPreviewVideo) return;

    stopCardPreview();

    if (!srProgressFill) {
      const bar = document.createElement('span');
      bar.className = 'showreel__progress';
      bar.setAttribute('aria-hidden', 'true');
      srProgressFill = document.createElement('span');
      srProgressFill.className = 'showreel__progress-fill';
      bar.appendChild(srProgressFill);
      showreel.appendChild(bar);
    }

    const v = document.createElement('video');
    v.className = 'showreel__preview';
    v.src = srVideoSrc;
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.setAttribute('aria-hidden', 'true');

    v.addEventListener('playing', () => {
      if (srPreviewVideo === v) {
        showreel.classList.add('is-previewing');
        if (showreelBadge) {
          showreelBadge.textContent = 'ກຳລັງພຣີວິວ · ກົດເພື່ອເປີດສຽງ';
        }
      }
    });

    v.addEventListener('timeupdate', () => {
      if (srPreviewVideo === v && srProgressFill && v.duration && Number.isFinite(v.duration)) {
        const pct = Math.min(100, (v.currentTime / v.duration) * 100);
        srProgressFill.style.width = `${pct.toFixed(1)}%`;
      }
    });

    srPreviewVideo = v;
    showreel.appendChild(v);
    v.play().catch(() => {});
  };

  const pauseShowreel = () => {
    stopShowreelPreview();
    const srVideo = showreel && showreel.querySelector('video.showreel__video');
    if (srVideo && !srVideo.paused) srVideo.pause();
  };

  /* ---- Showreel Click & Hover ---- */
  if (showreel && showreelPlay) {
    if (canHover && !reduceMotion) {
      showreel.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch' || showreel.classList.contains('is-playing')) return;
        srPreviewTimer = setTimeout(startShowreelPreview, 90);
      });
      showreel.addEventListener('pointerleave', stopShowreelPreview);
    }

    showreelPlay.addEventListener('click', () => {
      if (showreel.classList.contains('is-playing')) return;
      stopCardPreview();
      stopShowreelPreview();
      const v = document.createElement('video');
      v.className = 'showreel__video';
      v.src = srVideoSrc;
      v.poster = srPosterSrc;
      v.controls = true;
      v.autoplay = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.setAttribute('aria-label', srLabel);
      showreel.classList.add('is-playing');
      showreel.appendChild(v);
      v.play().catch(() => {});
      v.focus();
    });
  }

  /* ---- Card Hover (Desktop) & Scroll-in-View Preview (Mobile/Touch) ---- */
  if (canHover) {
    cards.forEach((card) => {
      card.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        if (previewTimer) clearTimeout(previewTimer);
        previewTimer = setTimeout(() => startCardPreview(card), 85);
      });
      card.addEventListener('pointerleave', () => {
        if (previewTimer) {
          clearTimeout(previewTimer);
          previewTimer = null;
        }
        if (previewCard === card) stopCardPreview();
      });
      card.addEventListener('focusin', () => {
        if (previewTimer) clearTimeout(previewTimer);
        previewTimer = setTimeout(() => startCardPreview(card), 120);
      });
      card.addEventListener('focusout', () => {
        if (previewCard === card) stopCardPreview();
      });
    });
  } else if (!reduceMotion && 'IntersectionObserver' in window) {
    const inView = new Set();
    let scrollTimer = null;

    const pickCenterCard = () => {
      if (!modal.hidden || document.hidden) return;
      const srFull = showreel && showreel.querySelector('video.showreel__video');
      if (srFull && !srFull.paused) return;

      const targetY = window.innerHeight * 0.45;
      let bestCard = null;
      let bestDist = Infinity;

      inView.forEach((card) => {
        const group = card.closest('[data-group]');
        if (group && group.hidden) return;
        const rect = card.getBoundingClientRect();
        if (rect.bottom < window.innerHeight * 0.2 || rect.top > window.innerHeight * 0.78) return;
        const center = rect.top + rect.height / 2;
        const dist = Math.abs(center - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          bestCard = card;
        }
      });

      if (bestCard) {
        startCardPreview(bestCard);
      } else {
        stopCardPreview();
      }
    };

    const schedulePick = () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(pickCenterCard, 180);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            inView.add(entry.target);
          } else {
            inView.delete(entry.target);
            if (previewCard === entry.target) stopCardPreview();
          }
        });
        schedulePick();
      },
      { threshold: [0.35, 0.65] }
    );

    cards.forEach((card) => io.observe(card));
    window.addEventListener('scroll', schedulePick, { passive: true });
  }

  /* ---- Filter Tabs ---- */
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      stopCardPreview();
      const target = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      groups.forEach((group) => {
        group.hidden = target !== 'all' && group.dataset.group !== target;
      });
    });
  });

  /* ---- Lightbox Video Modal ---- */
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
    stopCardPreview();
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

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopCardPreview();
      stopShowreelPreview();
    }
  });
})();
